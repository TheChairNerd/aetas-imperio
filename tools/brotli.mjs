// Presses files for the way through the web, a fifth smaller than gzip does. Reads a list of file names (JSON) and answers with where the pressed ones lie; what has
// been pressed before is kept in node_modules/.cache/. Used by publish.py.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import crypto from 'node:crypto'; import { promisify } from 'node:util';
const press = promisify(zlib.brotliCompress), Q = zlib.constants, KEEP = path.resolve('node_modules/.cache/brotli'), files = JSON.parse(fs.readFileSync(0, 'utf8')), out = {}; fs.mkdirSync(KEEP, { recursive: true });
await Promise.all(files.map(async (f) => {
  const b = fs.readFileSync(f), to = path.join(KEEP, crypto.createHash('sha1').update(b).digest('hex')); out[f] = to; if (fs.existsSync(to)) return;
  const z = await press(b, { params: { [Q.BROTLI_PARAM_QUALITY]: 11, [Q.BROTLI_PARAM_LGWIN]: 22, [Q.BROTLI_PARAM_SIZE_HINT]: b.length } }); fs.writeFileSync(to + '.part', z); fs.renameSync(to + '.part', to);
}));
process.stdout.write(JSON.stringify(out));
