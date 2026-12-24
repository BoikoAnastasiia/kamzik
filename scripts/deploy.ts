// Builds the public site and puts it on Azure App Service:
//   1. the web app with only the published units; the others stay grey ("скоро"),
//      the old A2–B2 path is left out, MP3s come from Azure Blob, not from the site
//   2. the MP3s of the published lessons → public container "web-audio" (add-only)
//   3. the C# API with the site in wwwroot → .deploy/kamzik.zip
//   4. az webapp deploy (skipped with --build-only)
//
//   npm run deploy                  (everything)
//   npm run deploy -- --build-only  (steps 1 and 3 only, nothing in Azure changes)
//
// Needs in .env (never printed): AZURE_STORAGE_CONNECTION_STRING, and for step 4
// KAMZIK_WEBAPP and KAMZIK_RESOURCE_GROUP; plus `az login` done once.
// Only apps/web/public (content + favicon) is built into the site: data/, .auth/
// and .env never reach it.
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { BlobServiceClient } from "@azure/storage-blob";
import { lessonPhrases, wordListPhrases } from "./lib/lesson-speech";

/** Units open on the public site, with the lesson ids that learners' progress refers to. */
const published = (
  JSON.parse(readFileSync("content/published.json", "utf8")) as {
    units: Record<string, string[]>;
  }
).units;
const PUBLISHED = new Set(Object.keys(published));
const AUDIO_CONTAINER = "web-audio";
const DIST = "apps/web/dist";
const OUT = ".deploy";
const buildOnly = process.argv.includes("--build-only");

if (existsSync(".env")) process.loadEnvFile(".env");
const conn = process.env.AZURE_STORAGE_CONNECTION_STRING ?? "";
const account = /AccountName=([^;]+)/.exec(conn)?.[1];
if (!account) {
  console.error(
    "AZURE_STORAGE_CONNECTION_STRING is missing or not a connection string (see .env.example).",
  );
  process.exit(1);
}
const webapp = process.env.KAMZIK_WEBAPP;
const group = process.env.KAMZIK_RESOURCE_GROUP;
if (!buildOnly && (!webapp || !group)) {
  console.error(
    "Set KAMZIK_WEBAPP and KAMZIK_RESOURCE_GROUP in .env (see .env.example), or run with --build-only.",
  );
  process.exit(1);
}
const run = (cmd: string, args: string[], env: NodeJS.ProcessEnv = {}) =>
  execFileSync(cmd, args, {
    stdio: "inherit",
    env: { ...process.env, ...env },
  });

// 1. Web app
const audioBase = `https://${account}.blob.core.windows.net/${AUDIO_CONTAINER}/`;
console.log("Building the web app…");
run("npm", ["run", "build", "-w", "@sk/web"], { VITE_AUDIO_BASE: audioBase });

type Unit = {
  id: string;
  order: number;
  title: string;
  lessons: { id: string }[];
  planned?: boolean;
};
const coursePath = `${DIST}/content/course.json`;
const course = JSON.parse(readFileSync(coursePath, "utf8")) as {
  sections: { units: Unit[] }[];
  levels: unknown[];
};
const kept = new Set<string>();
for (const s of course.sections)
  s.units = s.units.map((u) => {
    if (PUBLISHED.has(u.id)) {
      u.lessons.forEach((l) => kept.add(l.id));
      return u;
    }
    return {
      id: u.id,
      order: u.order,
      title: u.title,
      lessons: [],
      planned: true,
    };
  });
course.levels = [];
if (kept.size === 0)
  throw new Error(
    `None of ${[...PUBLISHED]} found in course.json: run export-content`,
  );
// Progress is saved by lesson id: a lost id would undo a lesson people have finished.
const ids = Object.values(published).flat();
const lost = ids.filter((id) => !kept.has(id));
const unlisted = [...kept].filter((id) => !ids.includes(id));
if (lost.length || unlisted.length)
  throw new Error(
    `content/published.json and the course differ. Gone from the course: ${lost.join(", ") || "none"}. Not listed: ${unlisted.join(", ") || "none"}.`,
  );
writeFileSync(coursePath, JSON.stringify(course));

for (const f of readdirSync(`${DIST}/content/lessons`))
  if (!kept.has(f.replace(/\.json$/, "")))
    rmSync(`${DIST}/content/lessons/${f}`);
for (const f of readdirSync(`${DIST}/content/words`))
  if (!PUBLISHED.has(f.replace(/\.json$/, "")))
    rmSync(`${DIST}/content/words/${f}`);

// Recordings the kept lessons use: phrase voices (voice.json) and dialog lines ("audio").
const lessonFiles = readdirSync(`${DIST}/content/lessons`).map(
  (f) => `${DIST}/content/lessons/${f}`,
);
const wordFiles = readdirSync(`${DIST}/content/words`).map(
  (f) => `${DIST}/content/words/${f}`,
);
const said = new Set(
  [
    ...lessonFiles.flatMap((f) => lessonPhrases(f)),
    ...wordFiles.flatMap((f) => wordListPhrases(f)),
  ].map((p) => `${p.rate}|${p.text}`),
);
const voicePath = `${DIST}/content/voice.json`;
const voice = JSON.parse(readFileSync(voicePath, "utf8")) as Record<
  string,
  Record<string, string>
>;
const mp3 = new Set<string>();
for (const [rate, texts] of Object.entries(voice))
  for (const [text, file] of Object.entries(texts)) {
    if (said.has(`${rate}|${text}`)) mp3.add(file);
    else delete texts[text];
  }
writeFileSync(voicePath, JSON.stringify(voice));
for (const f of lessonFiles)
  for (const m of readFileSync(f, "utf8").matchAll(
    /"audio":"([0-9a-f]+\.mp3)"/g,
  ))
    mp3.add(m[1]);

rmSync(`${DIST}/audio`, { recursive: true, force: true });
const missing = [...mp3].filter(
  (f) => !existsSync(`apps/web/public/audio/${f}`),
);
if (missing.length)
  throw new Error(
    `${missing.length} MP3s missing in apps/web/public/audio: run export-content`,
  );
console.log(
  `Site: ${kept.size} lessons in ${PUBLISHED.size} units, ${mp3.size} recordings.`,
);

// 2. Recordings → public Blob container (not in --build-only: that one touches nothing in Azure)
if (!buildOnly) await uploadAudio();
async function uploadAudio() {
  const container =
    BlobServiceClient.fromConnectionString(conn).getContainerClient(
      AUDIO_CONTAINER,
    );
  try {
    await container.createIfNotExists({ access: "blob" });
  } catch (e) {
    if ((e as { code?: string }).code === "PublicAccessNotPermitted") {
      console.error(
        `Storage account "${account}" does not allow public containers. In the portal: Storage account → ` +
          'Settings → Configuration → "Allow Blob anonymous access" → Enabled → Save. Then run again.',
      );
      process.exit(1);
    }
    throw e;
  }
  const remote = new Set<string>();
  for await (const b of container.listBlobsFlat()) remote.add(b.name);
  const up = [...mp3].filter((f) => !remote.has(f));
  for (const f of up)
    await container
      .getBlockBlobClient(f)
      .uploadFile(`apps/web/public/audio/${f}`, {
        // Names are content hashes, so a file never changes: cache it for a year.
        blobHTTPHeaders: {
          blobContentType: "audio/mpeg",
          blobCacheControl: "public, max-age=31536000, immutable",
        },
      });
  console.log(
    `Audio: ${up.length} uploaded, ${mp3.size - up.length} already in "${AUDIO_CONTAINER}".`,
  );
}

// 3. API + site → zip
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
console.log("Publishing the API…");
run("dotnet", [
  "publish",
  "apps/api/src/Kamzik.Api",
  "-c",
  "Release",
  "-o",
  `${OUT}/api`,
  "--nologo",
  "-v",
  "q",
]);
cpSync(DIST, join(OUT, "api", "wwwroot"), { recursive: true });
execFileSync("zip", ["-qr", "../kamzik.zip", "."], { cwd: `${OUT}/api` });
console.log(`Package: ${OUT}/kamzik.zip`);

// 4. Upload to App Service
if (buildOnly) process.exit(0);
console.log(`Deploying to ${webapp}…`);
run("az", [
  "webapp",
  "deploy",
  "--resource-group",
  group!,
  "--name",
  webapp!,
  "--src-path",
  `${OUT}/kamzik.zip`,
  "--type",
  "zip",
]);
const host = execFileSync(
  "az",
  [
    "webapp",
    "show",
    "--resource-group",
    group!,
    "--name",
    webapp!,
    "--query",
    "defaultHostName",
    "-o",
    "tsv",
  ],
  { encoding: "utf8" },
).trim();
console.log(`Done: https://${host}`);
