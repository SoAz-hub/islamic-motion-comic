import {existsSync, globSync, mkdirSync, rmSync, statSync} from "node:fs";
import {availableParallelism} from "node:os";
import {join} from "node:path";
import {bundle} from "@remotion/bundler";
import {ensureBrowser, renderMedia, selectComposition} from "@remotion/renderer";
import {parseFile} from "music-metadata";
import {syncAudio} from "./audio";
import {checkEpisode} from "./checks";
import {master} from "./loudness";
import {parseArgs, ROOT, run, selectEpisodes} from "./episodes";
import {buildTimeline} from "../src/utils/timeline";
import {FPS} from "../src/config";

/** Sesi Claude Code Web sudah ada Chrome sendiri. Di tempat lain, Remotion memuat turunnya. */
const findBrowser = () => {
  const chosen =
    process.env.REMOTION_BROWSER ??
    globSync("/opt/pw-browsers/chromium_headless_shell-*/*/chrome-headless-shell")[0];
  if (chosen && !existsSync(chosen)) throw new Error(`REMOTION_BROWSER tidak dijumpai: ${chosen}`);
  return chosen ?? null;
};

run(async () => {
  const {flags, names} = parseArgs();
  const preview = flags.has("--preview");
  const ids = selectEpisodes(names);

  for (const id of ids) {
    await syncAudio(id);
    const {errors, warnings} = await checkEpisode(id);
    warnings.forEach((w) => console.log(`! ${w}`));
    if (errors.length)
      throw new Error(`${id} belum boleh dirender:\n${errors.map((e) => `  - ${e}`).join("\n")}`);
  }

  const browserExecutable = findBrowser();
  if (!browserExecutable) await ensureBrowser();
  console.log("Menyediakan projek...");
  const serveUrl = await bundle({entryPoint: join(ROOT, "src/index.ts"), publicDir: join(ROOT, "public")});
  mkdirSync(join(ROOT, "renders"), {recursive: true});

  for (const id of ids) {
    const composition = await selectComposition({serveUrl, id, browserExecutable});
    const {episode} = await checkEpisode(id);
    const suffix = `${buildTimeline(episode).isDraft ? "-draf" : ""}${preview ? "-preview" : ""}`;
    const outputLocation = join(ROOT, "renders", `${id}${suffix}.mp4`);
    const raw = outputLocation.replace(/\.mp4$/, ".raw.mp4");
    let shown = -1;
    try {
      await renderMedia({
        serveUrl,
        composition,
        browserExecutable,
        outputLocation: raw,
        codec: "h264",
        // Warna standard HD supaya kelihatan sama dalam semua pemain dan media sosial.
        colorSpace: "bt709",
        pixelFormat: "yuv420p",
        concurrency: availableParallelism(),
        crf: preview ? 28 : 18,
        scale: preview ? 0.5 : 1,
        jpegQuality: preview ? 75 : 92,
        audioBitrate: "192k",
        timeoutInMilliseconds: 60_000,
        onProgress: ({progress}) => {
          const step = Math.floor(progress * 10) * 10;
          if (step > shown) console.log(`${id}: ${(shown = step)}%`);
        },
      });
      master(raw, outputLocation);
    } finally {
      rmSync(raw, {force: true});
    }
    // Jangan anggap berjaya sehingga fail boleh dibaca dan tempohnya betul.
    const expected = composition.durationInFrames / FPS;
    const actual = (await parseFile(outputLocation, {duration: true})).format.duration ?? 0;
    if (Math.abs(actual - expected) > 0.5) {
      throw new Error(`Tempoh MP4 tidak betul: ${actual.toFixed(1)}s, sepatutnya ${expected.toFixed(1)}s`);
    }
    const size = (statSync(outputLocation).size / 1e6).toFixed(1);
    console.log(`✔ renders/${id}${suffix}.mp4 (${actual.toFixed(1)}s, ${size} MB)`);
  }
});
