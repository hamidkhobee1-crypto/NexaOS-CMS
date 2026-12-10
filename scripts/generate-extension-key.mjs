import { createHash, generateKeyPairSync } from 'node:crypto';
import { chmod, mkdir, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, resolve, sep } from 'node:path';

const root = resolve(process.cwd());
const targetArg = process.argv[2];
if (!targetArg || !isAbsolute(targetArg)) {
  process.stderr.write('Usage: npm run generate:extension-key -- /absolute/path/outside/repository/nexaos-extension-private.pem\n');
  process.exit(2);
}
const target = resolve(targetArg);
if (target === root || target.startsWith(`${root}${sep}`)) {
  process.stderr.write('The private signing key must be stored outside the project repository.\n');
  process.exit(2);
}
const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const jwk = publicKey.export({ format: 'jwk' });
if (typeof jwk.x !== 'string') throw new Error('Could not export the raw Ed25519 public key.');
const publicRaw = Buffer.from(jwk.x, 'base64url');
const keyId = createHash('sha256').update(publicRaw).digest('hex').slice(0, 32);
const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' });
await mkdir(dirname(target), { recursive: true });
await writeFile(target, privatePem, { mode: 0o600, flag: 'wx' });
if (process.platform !== 'win32') await chmod(target, 0o600);
process.stdout.write(`Private key saved outside repository: ${target}\n`);
process.stdout.write(`EXTENSION_TRUSTED_PUBLIC_KEY=${publicRaw.toString('base64')}\n`);
process.stdout.write(`EXTENSION_TRUSTED_KEY_ID=${keyId}\n`);
process.stdout.write('Keep the private key offline or in a protected signing environment. Never upload it to GitHub or Cloudflare.\n');
