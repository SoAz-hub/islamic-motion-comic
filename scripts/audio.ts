import {existsSync, readdirSync} from "node:fs";
import {join} from "node:path";
import {parseFile} from "music-metadata";
import {voiceGainDb} from "./loudness";
import {episodeDir, readRaw, writeRaw} from "./episodes";

const EXTENSIONS = ["mp3", "wav", "m4a"];

/** Cari audio/<id dialog>.mp3|wav|m4a */
export const findAudio = (id: string, dialogueId: string): string | null => {
  const dir = join(episodeDir(id), "audio");
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir);
  return EXTENSIONS.map((e) => `${dialogueId}.${e}`).find((f) => files.includes(f)) ?? null;
};

export const measure = async (path: string) => {
  const {format} = await parseFile(path, {duration: true});
  if (!format.duration) throw new Error(`Audio rosak atau tempoh tidak dapat dibaca: ${path}`);
  return Math.round(format.duration * 1000) / 1000;
};

/** Ukur setiap fail audio, kemudian simpan tempoh dan kelantangan dalam episode.json. */
export const syncAudio = async (id: string) => {
  const raw = readRaw(id);
  const missing: string[] = [];
  let changed = false;
  for (const scene of raw.scenes) {
    for (const line of scene.dialogue) {
      const file = findAudio(id, line.id);
      const path = file && join(episodeDir(id), "audio", file);
      const duration = path ? await measure(path) : null;
      const gain = path ? voiceGainDb(path) : 0;
      if (!file) missing.push(line.id);
      if (
        (line.audioFile ?? null) !== file ||
        (line.audioDuration ?? null) !== duration ||
        (line.audioGainDb ?? 0) !== gain
      ) {
        line.audioFile = file;
        line.audioDuration = duration;
        line.audioGainDb = gain;
        changed = true;
      }
    }
  }
  if (changed) writeRaw(id, raw);
  return {missing, changed};
};
