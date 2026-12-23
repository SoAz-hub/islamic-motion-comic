import {existsSync} from "node:fs";
import {join} from "node:path";
import sharp from "sharp";
import {STAGE} from "../src/config";
import {findAudio, measure} from "./audio";
import {episodeDir, readEpisode, ROOT} from "./episodes";

export const checkEpisode = async (id: string) => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const episode = readEpisode(id);
  const dir = episodeDir(id);

  if (episode.id !== id) errors.push(`"id" (${episode.id}) mesti sama dengan nama folder (${id})`);

  const duplicates = (ids: string[]) => [...new Set(ids.filter((v, i) => ids.indexOf(v) !== i))];
  const lines = episode.scenes.flatMap((s) => s.dialogue);
  for (const [label, ids] of [
    ["watak", episode.characters.map((c) => c.id)],
    ["panel", episode.scenes.map((s) => s.id)],
    ["dialog", lines.map((l) => l.id)],
  ] as const) {
    for (const d of duplicates([...ids])) errors.push(`ID ${label} berulang: ${d}`);
  }

  for (const [folder, sound] of [
    ["music", episode.music],
    ["sfx", episode.transitionSfx],
  ] as const) {
    if (sound && !existsSync(join(ROOT, "public", folder, sound.file))) {
      errors.push(`Fail bunyi tiada: public/${folder}/${sound.file}`);
    }
  }

  for (const scene of episode.scenes) {
    const path = join(dir, "panels", scene.panel);
    if (!existsSync(path)) {
      errors.push(
        `Imej panel tiada: panels/${scene.panel}${scene.crop ? ' (jalankan "npm run panels")' : ""}`,
      );
      continue;
    }
    const {width, height} = await sharp(path).metadata();
    // Resolusi sebenar ialah saiz potongan asal, bukan saiz selepas dibesarkan.
    const original = scene.crop ?? {width: width!, height: height!};
    const enlarge = Math.min(STAGE.width / original.width, STAGE.height / original.height);
    if (enlarge > 1.5) {
      warnings.push(
        `${scene.id}: imej asal kecil (${original.width}x${original.height}), dibesarkan ${enlarge.toFixed(1)}x`,
      );
    }
  }

  const people = new Set(episode.characters.map((c) => c.id));
  for (const line of lines) {
    if (!people.has(line.character)) errors.push(`${line.id}: watak "${line.character}" tidak wujud`);
    const file = findAudio(id, line.id);
    if (!file) {
      warnings.push(`${line.id}: audio belum ada`);
    } else {
      const actual = await measure(join(dir, "audio", file));
      if (line.audioFile !== file || line.audioDuration !== actual) {
        errors.push(`${line.id}: tempoh audio tidak sepadan (jalankan "npm run audio:sync")`);
      }
    }
    if (line.audioFile && !file) errors.push(`${line.id}: fail audio hilang (jalankan "npm run audio:sync")`);
  }
  return {errors, warnings, episode};
};
