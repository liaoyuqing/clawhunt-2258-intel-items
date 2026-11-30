/**
 * Verify the screenshots are real PNG files with sane dimensions.
 * No image library: the PNG signature and IHDR header are parsed directly.
 *
 * Usage: `npm run verify:shots` after `npm run shots`.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const SHOT_DIR = path.resolve('docs/checks/shots');
const LOG = path.resolve('docs/checks/verify-shots.log');

const REQUIRED = [
  'tab-pending-check.png',
  'tab-pending-approve.png',
  'tab-approved.png',
  'tab-published.png',
  'tab-expired.png',
  'tab-failed.png',
  'tab-discarded.png',
  'claim-locked.png',
  'discard-reasons.png',
];

function readPngSize(buffer) {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < signature.length; i += 1) {
    if (buffer[i] !== signature[i]) return null;
  }
  if (buffer.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

const lines = [];
let failed = 0;

for (const name of REQUIRED) {
  const file = path.join(SHOT_DIR, name);
  let buffer;
  try {
    buffer = await readFile(file);
  } catch {
    lines.push('MISSING ' + name);
    failed += 1;
    continue;
  }
  const size = readPngSize(buffer);
  if (!size) {
    lines.push('NOT_PNG ' + name);
    failed += 1;
    continue;
  }
  const bigEnough = size.width >= 1200 && size.height >= 600 && buffer.length >= 50_000;
  lines.push(
    (bigEnough ? 'OK ' : 'TOO_SMALL ') +
      name +
      ' ' +
      size.width +
      'x' +
      size.height +
      ' bytes=' +
      buffer.length,
  );
  if (!bigEnough) failed += 1;
}

const present = (await readdir(SHOT_DIR)).filter((name) => name.endsWith('.png')).sort();
lines.push('PNG_COUNT ' + present.length + ' expected=' + REQUIRED.length);
if (present.length !== REQUIRED.length) failed += 1;
lines.push(failed === 0 ? 'RESULT PASS' : 'RESULT FAIL ' + failed);

const text = lines.join('\n') + '\n';
await writeFile(LOG, text, 'utf8');
console.log(text.trimEnd());
process.exitCode = failed === 0 ? 0 : 1;
