/**
 * Gabungkan video babak yang sudah dirender menjadi satu video penuh.
 *   npm run combine                        semua babak
 *   npm run combine -- babak-01 babak-02   babak pilihan sahaja
 *
 * Muka depan hanya muncul sekali di awal. Bagi babak lain, beberapa saat pertama
 * dirender semula dengan kad tajuk ringkas, kemudian dicantum dengan video asal.
 */
import {execFileSync} from "node:child_process";
import {existsSync, mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join, resolve} from "node:path";
import {renderMedia, selectComposition} from "@remotion/renderer";
import {FPS} from "../src/config";
import {buildTimeline} from "../src/utils/timeline";
import {parseArgs, readEpisode, run, selectEpisodes} from "./episodes";
import {prepareRenderer, videoSettings} from "./renderer";

const probe = (file: string, stream: string, entry: string) =>
  execFileSync(
    "ffprobe",
    ["-v", "error", "-select_streams", stream, "-show_entries", `stream=${entry}`, "-of", "csv=p=0", file],
    {encoding: "utf8"},
  ).trim();

/** Keyframe pertama selepas kad tajuk hilang sepenuhnya: tempat selamat untuk mencantum. */
const joinPoint = (file: string, after: number) => {
  const times = execFileSync(
    "ffprobe",
    ["-v", "error", "-select_streams", "v:0", "-show_entries", "packet=pts_time,flags", "-of", "csv=p=0", file],
    {encoding: "utf8", maxBuffer: 1e8},
  )
    .split("\n")
    .filter((line) => line.includes(",K"))
    .map((line) => Number(line.split(",")[0]));
  const found = times.find((t) => t >= after);
  if (found === undefined) throw new Error(`Tiada tempat cantuman dalam ${file}`);
  return found;
};

run(async () => {
  const {names} = parseArgs();
  const ids = selectEpisodes(names);
  const files = ids.map((id) => resolve("renders", `${id}.mp4`));
  const missing = files.filter((f) => !existsSync(f));
  if (missing.length) throw new Error(`Belum dirender:\n  - ${missing.join("\n  - ")}`);

  const formats = new Set(files.map((f) => probe(f, "v:0", "codec_name,width,height,pix_fmt,r_frame_rate")));
  if (formats.size > 1) throw new Error("Format video tidak sama. Render semula semua babak dahulu.");

  const output = resolve("renders", "hisbah-buddies-penuh.mp4");
  const dir = mkdtempSync(join(tmpdir(), "combine-"));
  try {
    const list = join(dir, "list.txt");
    // Gambar disalin terus. Audio setiap babak dipadankan tepat dengan panjang
    // gambarnya supaya suara tidak semakin lari dalam babak terkemudian.
    const lengths = files.map((f) => probe(f, "v:0", "duration"));
    const quote = (f: string) => `file '${f.replaceAll("'", "'\\''")}'`;
    const entries = [`${quote(files[0]!)}\nduration ${lengths[0]}`];
    if (ids.length > 1) {
      const {browserExecutable, serveUrl} = await prepareRenderer();
      for (const [i, id] of ids.entries()) {
        if (i === 0) continue;
        const timeline = buildTimeline(readEpisode(id));
        const cut = joinPoint(files[i]!, timeline.titleDuration / FPS);
        const opener = join(dir, `${id}.mp4`);
        const inputProps = {episodeId: id, showCover: false};
        await renderMedia({
          serveUrl,
          browserExecutable,
          inputProps,
          composition: await selectComposition({serveUrl, id, inputProps, browserExecutable}),
          outputLocation: opener,
          frameRange: [0, Math.round(cut * FPS) - 1],
          muted: true,
          ...videoSettings(),
        });
        entries.push(`${quote(opener)}\nduration ${cut}`);
        entries.push(`${quote(files[i]!)}\ninpoint ${cut}\nduration ${Number(lengths[i]) - cut}`);
        console.log(`✔ Pembuka ${id}`);
      }
    }
    writeFileSync(list, entries.join("\n"));
    const parts = lengths.map((s, i) => `[${i + 1}:a]apad,atrim=0:${s},asetpts=PTS-STARTPTS[a${i}]`);
    const inputs = files.map((_, i) => `[a${i}]`).join("");
    execFileSync("ffmpeg", [
      "-v", "error", "-y",
      "-f", "concat", "-safe", "0", "-i", list,
      ...files.flatMap((f) => ["-i", f]),
      "-filter_complex", `${parts.join(";")};${inputs}concat=n=${files.length}:v=0:a=1[a]`,
      "-map", "0:v", "-map", "[a]",
      "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
      "-movflags", "+faststart", output,
    ], {stdio: "inherit"});
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
  console.log(`✔ ${output} (${Number(probe(output, "v:0", "duration")).toFixed(1)}s, ${files.length} babak)`);
});
