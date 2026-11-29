// Fingerprint of the UI sources, written into the build as build.json. tests/test_ui.py
// computes the same in Python, so a commit with sources changed but not rebuilt fails the
// tests. Keep SOURCES and the hashing in step with that test.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

export const SOURCES = ["index.html", "package.json", "package-lock.json", "tsconfig.json",
  "vite.config.ts", "fingerprint.ts", "src", "public"];

function files(root: string, entry: string): string[] {
  const path = join(root, entry);
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path).filter((name) => !name.startsWith("."))
    .flatMap((name) => files(root, join(entry, name)));
}

// sha256 over "relative/path\0<bytes>\0" for every file, sorted by path.
export function fingerprint(root: string): string {
  const hash = createHash("sha256");
  const all = SOURCES.flatMap((entry) => files(root, entry))
    .map((path) => relative(root, path).split(sep).join("/")).sort();
  for (const rel of all) {
    hash.update(rel + "\0");
    hash.update(readFileSync(join(root, rel)));
    hash.update("\0");
  }
  return hash.digest("hex");
}
