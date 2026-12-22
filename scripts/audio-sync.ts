// Keeps the shared voice cache (slovak_trainer/.tts_cache) and its cloud copy
// in Azure Blob Storage in step. The cloud copy is the main one: a new laptop
// gets every voice file back with one run, and nothing is voiced twice.
//
// Only adds, never deletes: files missing in the cloud are uploaded, files
// missing on this computer are downloaded. Names are md5("voice|rate|text"),
// so the same name always means the same audio.
//
//   npm run audio-sync            (both directions)
//   npm run audio-sync -- --dry   (only show what would move)
//
// Needs AZURE_STORAGE_CONNECTION_STRING in .env (never printed).
// The trainer runs it too: npm --prefix ~/Documents/slovak-duolingo run audio-sync
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { BlobServiceClient } from '@azure/storage-blob';
import { CACHE } from './lib/audio';

const CONTAINER = 'tts-cache';
const PARALLEL = 8;
const dry = process.argv.includes('--dry');

if (existsSync('.env')) process.loadEnvFile('.env');
const conn = process.env.AZURE_STORAGE_CONNECTION_STRING;
if (!conn) {
  console.error('AZURE_STORAGE_CONNECTION_STRING is missing in .env (see .env.example).');
  process.exit(1);
}
// A bare key (Access keys → Key) instead of the full connection string is an
// easy mistake; say so without printing any of it.
if (!/^DefaultEndpointsProtocol=https;AccountName=[^;]+;AccountKey=/.test(conn)) {
  console.error(
    'AZURE_STORAGE_CONNECTION_STRING is not a connection string. Copy the field "Connection string" ' +
      '(starts with DefaultEndpointsProtocol=https;AccountName=…), not "Key".',
  );
  process.exit(1);
}

const container = BlobServiceClient.fromConnectionString(conn).getContainerClient(CONTAINER);
if (!(await container.exists())) {
  console.error(`Container "${CONTAINER}" not found in this storage account.`);
  process.exit(1);
}

mkdirSync(CACHE, { recursive: true });
const local = new Set(readdirSync(CACHE).filter((f) => f.endsWith('.wav')));
const remote = new Set<string>();
for await (const b of container.listBlobsFlat()) remote.add(b.name);

const up = [...local].filter((f) => !remote.has(f));
const down = [...remote].filter((f) => f.endsWith('.wav') && !local.has(f));
console.log(`Local ${local.size}, cloud ${remote.size}: ${up.length} to upload, ${down.length} to download.`);
if (dry || (!up.length && !down.length)) process.exit(0);

let done = 0;
const total = up.length + down.length;
const tick = () => {
  done++;
  if (done % 100 === 0 || done === total) console.log(`  ${done}/${total}`);
};

async function pool(items: (() => Promise<void>)[]) {
  let i = 0;
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      while (i < items.length) await items[i++]();
    }),
  );
}

await pool([
  ...up.map((f) => async () => {
    await container.getBlockBlobClient(f).uploadFile(join(CACHE, f), { blobHTTPHeaders: { blobContentType: 'audio/wav' } });
    tick();
  }),
  ...down.map((f) => async () => {
    await container.getBlobClient(f).downloadToFile(join(CACHE, f));
    tick();
  }),
]);
console.log(`Done: ${up.length} uploaded, ${down.length} downloaded.`);
