import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const outDir = join(root, "out");
const publicDir = join(root, "public");
const EXCLUDED = new Set(["sw.js", "precache-manifest.js", "_headers"]);

async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(fullPath)));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

const files = (await listFiles(outDir))
  .map((fullPath) => relative(outDir, fullPath).split(sep).join("/"))
  .filter((file) => !EXCLUDED.has(file) && !file.startsWith("."))
  .sort();

if (files.length === 0) {
  throw new Error("No static export files found in out/.");
}

const hash = createHash("sha256");
for (const file of files) {
  hash.update(file);
  hash.update("\0");
  hash.update(await readFile(join(outDir, file)));
}
const version = hash.digest("hex").slice(0, 12);
const cacheName = `scheduler-precache-${version}`;
const urls = files.map((file) => `/${file}`);

const manifest = `self.__SCHEDULER_PRECACHE__ = ${JSON.stringify({ cacheName, urls }, null, 2)};\n`;
await writeFile(join(outDir, "precache-manifest.js"), manifest);

// The service worker script itself must change bytes on every build so the
// browser detects an update even when only precached assets changed.
const swSource = await readFile(join(publicDir, "sw.js"), "utf8");
await writeFile(join(outDir, "sw.js"), `${swSource.trimEnd()}\n// build:${version}\n`);

console.log(`PWA precache: ${urls.length} files, ${cacheName}`);
