/** Polygon coordinates in metres. Domain validation is independent of the roof solver. */
export const POLYGON_ROOF_EPS = 1e-8;
export const roofNumber = value => typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : NaN;
const E = POLYGON_ROOF_EPS;
export const polygonSignedArea = points => points.reduce((sum, p, i) => { const q = points[(i + 1) % points.length]; return sum + p.x * q.y - q.x * p.y; }, 0) / 2;
export function pointOnRoofSegment(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  return len > E && Math.abs(dx * (p.y - a.y) - dy * (p.x - a.x)) <= E * len && (p.x - a.x) * dx + (p.y - a.y) * dy >= -E * len && (p.x - b.x) * dx + (p.y - b.y) * dy <= E * len;
}
export function pointInRoofPolygon(polygon, x, y) {
  if (!Array.isArray(polygon) || polygon.length < 3 || !Number.isFinite(x) || !Number.isFinite(y)) return false;
  const p = { x, y }; let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[j], b = polygon[i];
    if (pointOnRoofSegment(p, a, b)) return true;
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
export function roofSegmentParameters(polygon, from, to) {
  const dx = to.x - from.x, dy = to.y - from.y, l2 = dx * dx + dy * dy;
  const values = [0, 1];
  if (l2 < E * E) return values;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length], ex = b.x - a.x, ey = b.y - a.y;
    const den = dx * ey - dy * ex, ax = a.x - from.x, ay = a.y - from.y;
    if (Math.abs(den) > E * Math.sqrt(l2)) {
      const t = (ax * ey - ay * ex) / den, u = (ax * dy - ay * dx) / den;
      if (t > E && t < 1 - E && u >= -E && u <= 1 + E) values.push(t);
    } else if (Math.abs(ax * dy - ay * dx) < E * Math.sqrt(l2)) {
      for (const p of [a, b]) { const t = ((p.x - from.x) * dx + (p.y - from.y) * dy) / l2; if (t > E && t < 1 - E) values.push(t); }
    }
  }
  return values.sort((a, b) => a - b).filter((v, i, all) => i === 0 || v - all[i - 1] > E);
}
export function clipRoofSegment(polygon, from, to) {
  const ts = roofSegmentParameters(polygon, from, to), intervals = [];
  for (let i = 1; i < ts.length; i++) {
    const mid = (ts[i - 1] + ts[i]) / 2;
    if (!pointInRoofPolygon(polygon, from.x + (to.x - from.x) * mid, from.y + (to.y - from.y) * mid)) continue;
    const previous = intervals.at(-1);
    if (previous && Math.abs(previous[1] - ts[i - 1]) < E) previous[1] = ts[i]; else intervals.push([ts[i - 1], ts[i]]);
  }
  return intervals;
}
export function roofSegmentInside(polygon, from, to) {
  if (!pointInRoofPolygon(polygon, from.x, from.y) || !pointInRoofPolygon(polygon, to.x, to.y)) return false;
  if (Math.hypot(to.x - from.x, to.y - from.y) < E) return true;
  const intervals = clipRoofSegment(polygon, from, to);
  return intervals.length === 1 && intervals[0][0] < E && intervals[0][1] > 1 - E;
}
export function createRectangularRoofPolygon({ length, width } = {}) {
  return [{ x: 0, y: 0 }, { x: length, y: 0 }, { x: length, y: width }, { x: 0, y: width }];
}
export function createLRoofPolygon({ length, width, notchLength, notchWidth } = {}) {
  return [{ x: 0, y: 0 }, { x: length, y: 0 }, { x: length, y: width - notchWidth }, { x: length - notchLength, y: width - notchWidth }, { x: length - notchLength, y: width }, { x: 0, y: width }];
}
export function validateOrthogonalRoofPolygon(input) {
  const fail = message => ({ valid: false, errors: [message] });
  if (!Array.isArray(input) || input.length < 4 || input.length > 41) return fail('Dachpolygon benötigt 4 bis 40 Ecken (optional mit wiederholtem Startpunkt).');
  let polygon = input.map(p => ({ x: roofNumber(p?.x), y: roofNumber(p?.y) }));
  if (polygon.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y) || Math.abs(p.x) > 1e6 || Math.abs(p.y) > 1e6)) return fail('Polygonkoordinaten müssen endliche Zahlen innerhalb ±1.000.000 m sein.');
  if (Math.hypot(polygon[0].x - polygon.at(-1).x, polygon[0].y - polygon.at(-1).y) < E) polygon.pop();
  if (polygon.length > 40) return fail('Dachpolygon darf höchstens 40 Ecken haben.');
  // Translate before arithmetic to avoid cancellation for survey origins.
  const origin = { x: Math.min(...polygon.map(p => p.x)), y: Math.min(...polygon.map(p => p.y)) };
  polygon = polygon.map(p => ({ x: p.x - origin.x, y: p.y - origin.y }));
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length], dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
    if (Math.hypot(dx, dy) < 0.001 || (dx > E && dy > E)) return fail('Nur orthogonale Dachkanten ab 1 mm Länge werden unterstützt.');
  }
  // Reject any touch/crossing of nonadjacent edges, including overlapping parallel edges.
  for (let i = 0; i < polygon.length; i++) for (let j = i + 1; j < polygon.length; j++) {
    if (j === i + 1 || (i === 0 && j === polygon.length - 1)) continue;
    const a = polygon[i], b = polygon[(i + 1) % polygon.length], c = polygon[j], d = polygon[(j + 1) % polygon.length];
    const cross = (u, v, w) => (v.x - u.x) * (w.y - u.y) - (v.y - u.y) * (w.x - u.x);
    if (pointOnRoofSegment(a, c, d) || pointOnRoofSegment(b, c, d) || pointOnRoofSegment(c, a, b) || pointOnRoofSegment(d, a, b) || (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0)) return fail('Dachpolygon überschneidet oder berührt sich selbst.');
  }
  let changed = true;
  while (changed && polygon.length >= 4) {
    changed = false;
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[(i + polygon.length - 1) % polygon.length], b = polygon[i], c = polygon[(i + 1) % polygon.length];
      if (Math.abs((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)) < E * Math.max(1, Math.hypot(c.x - a.x, c.y - a.y))) {
        if ((b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y) <= 0) return fail('Dachkante läuft auf sich selbst zurück.');
        polygon.splice(i, 1); changed = true; break;
      }
    }
  }
  let areaM2 = polygonSignedArea(polygon);
  if (Math.abs(areaM2) < 0.001 || polygon.length < 4) return fail('Dachpolygon hat keine ausreichende Fläche.');
  if (areaM2 < 0) { polygon.reverse(); areaM2 = -areaM2; }
  const first = polygon.reduce((best, p, i) => p.x < polygon[best].x || (p.x === polygon[best].x && p.y < polygon[best].y) ? i : best, 0);
  polygon = [...polygon.slice(first), ...polygon.slice(0, first)];
  const length = Math.max(...polygon.map(p => p.x)), width = Math.max(...polygon.map(p => p.y));
  if (length < 0.5 || width < 0.5 || length > 100 || width > 100) return fail('Dachabmessungen müssen jeweils zwischen 0,5 und 100 m liegen.');
  const reflexVertices = polygon.filter((b, i) => { const a = polygon[(i + polygon.length - 1) % polygon.length], c = polygon[(i + 1) % polygon.length]; return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) < -E; });
  return { valid: true, errors: [], polygon, origin, bounds: { minX: 0, minY: 0, maxX: length, maxY: width }, length, width, areaM2, reflexVertices, shape: polygon.length === 4 ? 'rectangle' : polygon.length === 6 && reflexVertices.length === 1 ? 'l' : 'unsupported' };
}
