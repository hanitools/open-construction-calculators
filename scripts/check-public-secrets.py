#!/usr/bin/env python3
"""Offline, redacted credential scan for the public calculator repository.

Checks tracked source, compiled bundles, and ZIP members. The optional history
mode scans distinct blobs from HEAD and tags. No credentials are tested online
or printed, and the rule set is not a guarantee of absence of every secret.
"""
import argparse
import collections
import io
import re
import subprocess
import sys
import zipfile
from pathlib import Path

MAX_FILE = 24 * 1024 * 1024
MAX_ARCHIVE = 80 * 1024 * 1024
MAX_MEMBERS = 3000
ROOT = Path(__file__).resolve().parents[1]
RULES = {
    "private key": rb"-----BEGIN (?:[A-Z0-9 ]*PRIVATE KEY|PGP PRIVATE KEY BLOCK)-----",
    "GitHub token": rb"(?<![\w-])(?:gh[pousr]_[A-Za-z0-9]{30,255}|github_pat_[A-Za-z0-9_]{40,255})(?![\w-])",
    "AWS access key": rb"(?<![A-Z0-9])(?:AKIA|ASIA)[A-Z0-9]{16}(?![A-Z0-9])",
    "API secret": rb"(?<![\w-])(?:sk-(?:proj-|svcacct-|ant-)?[A-Za-z0-9_-]{24,}|[sr]k_live_[A-Za-z0-9]{20,})(?![\w-])",
    "Google API key": rb"(?<![\w-])AIza[A-Za-z0-9_-]{35}(?![\w-])",
    "Slack token": rb"xox[baprs]-[A-Za-z0-9-]{12,}",
    "JWT": rb"(?<![\w-])eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}",
    "URL with credentials": rb"(?:https?|postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqps?|ftp|sftp)://[^\s/:<>\"\x27@]{1,150}:[^\s/<>\"\x27@]{1,150}@[^\s/<>\"\x27]+",
    "database connection URL": rb"(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqps?)://[^\s<>\"\x27]+",
    "Bearer token": rb"(?i)Bearer\s+[A-Za-z0-9_.+/=-]{20,}",
    "SendGrid key": rb"SG\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{35,}",
    "GitLab token": rb"glpat-[A-Za-z0-9_-]{20,}",
    "npm token": rb"npm_[A-Za-z0-9]{36}",
    "Azure storage key": rb"(?i)AccountKey=[A-Za-z0-9+/]{40,}={0,2}",
    "private network URL": rb"(?i)https?://(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b",
    "literal credential": rb"""(?i)(?:["']?)(?:password|passwd|client[_-]?secret|access[_-]?token|refresh[_-]?token|api[_-]?key|auth[_-]?token|database[_-]?url|private[_-]?key|smtp[_-]?password)(?:["']?)\s*[:=]\s*["'][^"'\r\n]{8,250}["']""",
}
SENSITIVE_NAME = re.compile(r"(?:^|/)(?:\.env(?:\..*)?|id_(?:rsa|ed25519)|credentials(?:\..*)?|secrets(?:\..*)?|.*\.(?:pem|p12|pfx|jks|key|sqlite|db|sql))$", re.I)
COMPILED = {name: re.compile(pattern) for name, pattern in RULES.items()}


def git(*args):
    return subprocess.check_output(["git", "-C", str(ROOT), *args])


def clean_path(path):
    raw = path.encode("utf-8", errors="replace")
    return "[redacted path]" if any(rx.search(raw) for rx in COMPILED.values()) else path


def scan(path, data, found, stats, depth=0):
    stats["objects"] += 1
    if SENSITIVE_NAME.search(path):
        found.append(("sensitive filename", clean_path(path), 0))
    if len(data) > MAX_FILE:
        found.append(("file exceeds inspection limit", clean_path(path), 0))
        return
    if data.startswith(b"PK\x03\x04"):
        stats["archives"] += 1
        if depth >= 2:
            found.append(("nested archive exceeds inspection limit", clean_path(path), 0))
            return
        try:
            with zipfile.ZipFile(io.BytesIO(data)) as archive:
                members = [i for i in archive.infolist() if not i.is_dir()]
                if len(members) > MAX_MEMBERS or sum(i.file_size for i in members) > MAX_ARCHIVE:
                    found.append(("archive exceeds inspection limit", clean_path(path), 0))
                    return
                for member in members:
                    if member.file_size > MAX_FILE:
                        found.append(("archive member exceeds inspection limit", clean_path(path), 0))
                    else:
                        scan(path + "!" + member.filename, archive.read(member), found, stats, depth + 1)
        except (zipfile.BadZipFile, RuntimeError, OSError, NotImplementedError):
            found.append(("archive could not be inspected", clean_path(path), 0))
        return
    if b"\x00" in data[:8192]:
        found.append(("uninspected binary", clean_path(path), 0))
        return
    for name, rx in COMPILED.items():
        match = rx.search(data)
        if match:
            found.append((name, clean_path(path), data[:match.start()].count(b"\n") + 1))


def history_files():
    blobs = {}
    commits = git("rev-list", "HEAD", "--tags").decode().splitlines()
    for commit in commits:
        for row in git("ls-tree", "-r", "-z", commit).split(b"\0"):
            if not row:
                continue
            meta, raw_path = row.split(b"\t", 1)
            _, kind, sha = meta.decode().split()
            if kind == "blob":
                path = raw_path.decode("utf-8", errors="replace")
                blobs.setdefault(sha, set()).add(path)
    for sha, paths in blobs.items():
        # Inspect all distinct names for sensitive paths and one copy of each blob.
        path = sorted(paths, key=lambda p: (not SENSITIVE_NAME.search(p), p))[0]
        size = int(git("cat-file", "-s", sha))
        if size > MAX_FILE:
            yield path + " [" + sha[:9] + "]", None
        else:
            yield path, git("cat-file", "blob", sha)


def working_files():
    for raw in git("ls-files", "-z", "--cached", "--others", "--exclude-standard").split(b"\0"):
        if raw:
            path = raw.decode("utf-8", errors="replace")
            file = ROOT / path
            if file.is_symlink() or not file.is_file():
                yield path, None
            else:
                yield path, file.read_bytes() if file.stat().st_size <= MAX_FILE else None


def self_test():
    sample = b"gh" + b"p_" + b"X" * 36
    found, stats = [], collections.Counter()
    scan("sample.txt", sample, found, stats)
    assert found and found[0][0] == "GitHub token"
    archive = io.BytesIO()
    with zipfile.ZipFile(archive, "w") as z:
        z.writestr("config.txt", sample)
    found, stats = [], collections.Counter()
    scan("archive.zip", archive.getvalue(), found, stats)
    assert found and found[0][1] == "archive.zip!config.txt"
    found, stats = [], collections.Counter()
    scan("example.txt", b"Ordinary material calculator documentation.", found, stats)
    assert not found


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--history", action="store_true")
    ns = args.parse_args()
    self_test()
    found, stats = [], collections.Counter()
    for path, data in history_files() if ns.history else working_files():
        if data is None:
            found.append(("file could not be inspected", clean_path(path), 0))
        else:
            scan(path, data, found, stats)
    for rule, path, line in found:
        print(f"REVIEW {rule}: {path}:{line}" if line else f"REVIEW {rule}: {path}")
    print(f"Secret scan: {stats['objects']} objects, {stats['archives']} archives, {len(found)} findings. Values are never printed.")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
