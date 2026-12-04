/**
 * pack-xpi.mjs
 *
 * Zips src/ into dist/copymultipleurls-<version>.xpi, honouring the
 * ignoreFiles list of src/web-ext-config.cjs.
 * Pure Node (zlib), so it needs no `zip` binary and no extra dependency.
 */

import { deflateRawSync } from 'node:zlib';
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync
} from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dirname, '..');
const src = path.join(root, 'src');
const dist = path.join(root, 'dist');

const { version } = JSON.parse(
  readFileSync(path.join(src, 'manifest.json'), 'utf8')
);
const { ignoreFiles } = require(path.join(src, 'web-ext-config.cjs'));

/* glob with `*` only, matched per path segment */
const matches = (name, pattern) => {
  const re = new RegExp(
    `^${pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}$`
  );
  return re.test(name);
};

const ignored = rel => {
  for (const item of ignoreFiles) {
    const pattern = item.replace(/^\.\//, '');
    if (
      matches(rel, pattern) ||
      rel.startsWith(`${pattern}/`) ||
      (pattern.includes('*') &&
        matches(path.basename(rel), path.basename(pattern)) &&
        path.dirname(rel) === path.dirname(pattern))
    ) {
      return true;
    }
  }
  return false;
};

const collect = (dir = '') => {
  const files = [];
  for (const entry of readdirSync(path.join(src, dir)).sort()) {
    const rel = dir ? `${dir}/${entry}` : entry;
    if (ignored(rel)) {
      continue;
    }
    if (statSync(path.join(src, rel)).isDirectory()) {
      files.push(...collect(rel));
    } else {
      files.push(rel);
    }
  }
  return files;
};

/* CRC-32 */
const crcTable = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[i] = c >>> 0;
}
const crc32 = buf => {
  let c = 0xffffffff;
  for (const byte of buf) {
    c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
};

const files = collect();
const locals = [];
const central = [];
let offset = 0;

for (const rel of files) {
  const name = Buffer.from(rel, 'utf8');
  const data = readFileSync(path.join(src, rel));
  const deflated = deflateRawSync(data, { level: 9 });
  const stored = deflated.length >= data.length;
  const body = stored ? data : deflated;
  const method = stored ? 0 : 8;
  const crc = crc32(data);

  const local = Buffer.alloc(30 + name.length);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4); // version needed
  local.writeUInt16LE(0x0800, 6); // utf-8 names
  local.writeUInt16LE(method, 8);
  local.writeUInt32LE(0, 10); // time + date
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(body.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(name.length, 26);
  local.writeUInt16LE(0, 28);
  name.copy(local, 30);
  locals.push(local, body);

  const entry = Buffer.alloc(46 + name.length);
  entry.writeUInt32LE(0x02014b50, 0);
  entry.writeUInt16LE(20, 4); // version made by
  entry.writeUInt16LE(20, 6); // version needed
  entry.writeUInt16LE(0x0800, 8);
  entry.writeUInt16LE(method, 10);
  entry.writeUInt32LE(0, 12);
  entry.writeUInt32LE(crc, 16);
  entry.writeUInt32LE(body.length, 20);
  entry.writeUInt32LE(data.length, 24);
  entry.writeUInt16LE(name.length, 28);
  entry.writeUInt32LE(0, 30); // extra + comment length
  entry.writeUInt32LE(0, 34); // disk number + internal attrs
  entry.writeUInt32LE((0o100644 << 16) >>> 0, 38); // external attrs
  entry.writeUInt32LE(offset, 42);
  name.copy(entry, 46);
  central.push(entry);

  offset += local.length + body.length;
}

const directory = Buffer.concat(central);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(directory.length, 12);
end.writeUInt32LE(offset, 16);

const file = path.join(dist, `copymultipleurls-${version}.xpi`);
mkdirSync(dist, { recursive: true });
writeFileSync(file, Buffer.concat([...locals, directory, end]));
console.log(`${file}\n${files.length} files`);
