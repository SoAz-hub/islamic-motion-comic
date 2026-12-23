/**
 * Gabungkan video babak yang sudah dirender menjadi satu video penuh.
 *   npm run combine                        semua babak
 *   npm run combine -- babak-01 babak-02   babak pilihan sahaja
 */
import {execFileSync} from "node:child_process";
import {existsSync, mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join, resolve} from "node:path";
import {parseArgs, run, selectEpisodes} from "./episodes";

const probe = (file: string, stream: string, entry: string) =>
  execFileSync(
    "ffprobe",
    ["-v", "error", "-select_streams", stream, "-show_entries", `stream=${entry}`, "-of", "csv=p=0", file],
    {encoding: "utf8"},
  ).trim();

run(async () => {
  const {names} = parseArgs();
  const files = selectEpisodes(names).map((id) => resolve("renders", `${id}.mp4`));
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
    writeFileSync(
      list,
      files.map((f, i) => `file '${f.replaceAll("'", "'\\''")}'\nduration ${lengths[i]}`).join("\n"),
    );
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
