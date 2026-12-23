import {spawnSync} from "node:child_process";
import {ROOT} from "./episodes";

/** FFmpeg yang dibekalkan oleh Remotion, jadi tiada pemasangan tambahan. */
export const ffmpeg = (args: string[]) => {
  const result = spawnSync("npx", ["remotion", "ffmpeg", "-hide_banner", "-nostats", ...args], {
    cwd: ROOT,
    encoding: "utf8",
  });
  if (result.status !== 0)
    throw new Error(`FFmpeg gagal:\n${(result.stderr || String(result.error)).slice(-600)}`);
  return `${result.stdout}\n${result.stderr}`;
};

export const MIX = {lufs: -16, peak: -1.5};
const VOICE = {lufs: -20, peak: -1};

const loudnorm = `loudnorm=I=${MIX.lufs}:TP=${MIX.peak}:LRA=11`;

export const measureLoudness = (path: string) => {
  const output = ffmpeg(["-i", path, "-vn", "-af", `${loudnorm}:print_format=json`, "-f", "null", "-"]);
  const json = JSON.parse(output.slice(output.lastIndexOf("{"), output.lastIndexOf("}") + 1));
  return {
    lufs: Number(json.input_i),
    peak: Number(json.input_tp),
    range: Number(json.input_lra),
    threshold: Number(json.input_thresh),
    offset: Number(json.target_offset),
  };
};

/** Samakan kelantangan semua watak tanpa menyebabkan bunyi pecah. */
export const voiceGainDb = (path: string) => {
  const {lufs, peak} = measureLoudness(path);
  if (!Number.isFinite(lufs)) throw new Error(`Audio senyap: ${path}`);
  return Math.round(Math.min(VOICE.lufs - lufs, VOICE.peak - peak) * 10) / 10;
};

/** Laraskan kelantangan akhir video. Gambar disalin tanpa dimampatkan semula. */
export const master = (input: string, output: string) => {
  const m = measureLoudness(input);
  const measured = `measured_I=${m.lufs}:measured_TP=${m.peak}:measured_LRA=${m.range}:measured_thresh=${m.threshold}:offset=${m.offset}`;
  ffmpeg([
    "-y",
    "-loglevel",
    "error",
    "-i",
    input,
    "-c:v",
    "copy",
    "-af",
    `${loudnorm}:${measured}`,
    "-ar",
    "48000",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    output,
  ]);
};
