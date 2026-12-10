import { createHash, createPrivateKey, sign } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { unzipSync, zipSync } from 'fflate';

const inputArg = process.argv[2];
const outputArg = process.argv[3];
const privateKeyFile = process.env.NEXAOS_EXTENSION_SIGNING_KEY_FILE;
const keyId = process.env.NEXAOS_EXTENSION_SIGNING_KEY_ID;
if (!inputArg || !privateKeyFile || !keyId || !/^[a-f0-9]{32}$/.test(keyId)) {
  process.stderr.write('Usage: set NEXAOS_EXTENSION_SIGNING_KEY_FILE and NEXAOS_EXTENSION_SIGNING_KEY_ID, then run npm run package:extension:sign -- input.zip [output.signed.zip]\n');
  process.exit(2);
}
const inputPath = resolve(inputArg);
const outputPath = resolve(outputArg ?? `${dirname(inputPath)}/${basename(inputPath, '.zip')}.signed.zip`);
const input = new Uint8Array(await readFile(inputPath));
if (input.byteLength < 22 || input.byteLength > 2 * 1024 * 1024) throw new Error('Input ZIP must be between 22 bytes and 2 MiB.');
const extracted = unzipSync(input);
if (!extracted['manifest.json']) throw new Error('Package must contain manifest.json.');
delete extracted['signature.json'];
const names = Object.keys(extracted).filter((name) => name.endsWith('.json')).sort();
if (names.length < 1 || names.length > 49) throw new Error('Package must contain between 1 and 49 JSON files.');
const digestSource = [];
let expanded = 0;
for (const name of names) {
  const data = extracted[name];
  if (!(data instanceof Uint8Array) || data.byteLength > 512 * 1024) throw new Error(`Package file is invalid or too large: ${name}`);
  expanded += data.byteLength;
  if (expanded > 4 * 1024 * 1024) throw new Error('Uncompressed package exceeds 4 MiB.');
  digestSource.push(`${name}\0${createHash('sha256').update(data).digest('hex')}\n`);
}
const digest = createHash('sha256').update(digestSource.join(''), 'utf8').digest();
const privateKey = createPrivateKey(await readFile(privateKeyFile, 'utf8'));
if (privateKey.asymmetricKeyType !== 'ed25519') throw new Error('Signing key must be Ed25519.');
const signature = sign(null, digest, privateKey);
extracted['signature.json'] = new TextEncoder().encode(JSON.stringify({
  algorithm: 'Ed25519',
  digestSha256: digest.toString('hex'),
  signatureBase64: signature.toString('base64'),
  keyId,
}, null, 2));
const output = zipSync(extracted, { level: 6 });
if (output.byteLength > 2 * 1024 * 1024) throw new Error('Signed package exceeds 2 MiB.');
await writeFile(outputPath, output, { flag: 'wx' });
process.stdout.write(`Signed extension package: ${outputPath}\nSHA-256: ${createHash('sha256').update(output).digest('hex')}\n`);
