import { copyFile, mkdir } from 'node:fs/promises';
import { PUBLIC_CALCULATORS } from '../src/lib/public-calculators.mjs';

for (const path of ['/bedarfsrechner', ...PUBLIC_CALCULATORS.map(item => item.path)]) {
  const directory = new URL('../dist' + path + '/', import.meta.url);
  await mkdir(directory, { recursive: true });
  await copyFile(new URL('../dist/index.html', import.meta.url), new URL('index.html', directory));
}
