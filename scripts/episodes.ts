import {existsSync, readdirSync, readFileSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {episodeSchema, type Episode} from "../src/schema";

export const ROOT = join(import.meta.dirname, "..");
export const EPISODES = join(ROOT, "episodes");
export const episodeDir = (id: string) => join(EPISODES, id);

/** Baca argumen: nama episod (jika ada) dan bendera seperti --confirm. */
export const parseArgs = () => {
  const args = process.argv.slice(2);
  return {
    flags: new Set(args.filter((a) => a.startsWith("--"))),
    names: args.filter((a) => !a.startsWith("--")),
  };
};

export const listEpisodes = () =>
  readdirSync(EPISODES, {withFileTypes: true})
    .filter((d) => d.isDirectory() && existsSync(join(EPISODES, d.name, "episode.json")))
    .map((d) => d.name)
    .sort();

/** Episod yang diminta, atau semua episod jika tiada nama diberi. */
export const selectEpisodes = (names: string[]) => {
  const all = listEpisodes();
  const unknown = names.filter((n) => !all.includes(n));
  if (unknown.length) {
    throw new Error(`Episod tidak dijumpai: ${unknown.join(", ")}. Yang ada: ${all.join(", ") || "tiada"}`);
  }
  return names.length ? names : all;
};

export const readRaw = (id: string): any =>
  JSON.parse(readFileSync(join(episodeDir(id), "episode.json"), "utf8"));

export const readEpisode = (id: string): Episode => {
  const result = episodeSchema.safeParse(readRaw(id));
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
    throw new Error(`episode.json bagi ${id} ada kesilapan:\n${issues.join("\n")}`);
  }
  return result.data;
};

export const writeRaw = (id: string, data: unknown) =>
  writeFileSync(join(episodeDir(id), "episode.json"), `${JSON.stringify(data, null, 2)}\n`);

export const run = (main: () => Promise<void>) =>
  main().catch((error: unknown) => {
    console.error(`\n✖ ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
