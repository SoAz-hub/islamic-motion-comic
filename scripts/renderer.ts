import {existsSync, globSync} from "node:fs";
import {availableParallelism} from "node:os";
import {join} from "node:path";
import {bundle} from "@remotion/bundler";
import {ensureBrowser} from "@remotion/renderer";
import {ROOT} from "./episodes";

/** Sesi Claude Code Web sudah ada Chrome sendiri. Di tempat lain, Remotion memuat turunnya. */
const findBrowser = () => {
  const chosen =
    process.env.REMOTION_BROWSER ??
    globSync("/opt/pw-browsers/chromium_headless_shell-*/*/chrome-headless-shell")[0];
  if (chosen && !existsSync(chosen)) throw new Error(`REMOTION_BROWSER tidak dijumpai: ${chosen}`);
  return chosen ?? null;
};

export const prepareRenderer = async () => {
  const browserExecutable = findBrowser();
  if (!browserExecutable) await ensureBrowser();
  console.log("Menyediakan projek...");
  const serveUrl = await bundle({entryPoint: join(ROOT, "src/index.ts"), publicDir: join(ROOT, "public")});
  return {browserExecutable, serveUrl};
};

/** Dikongsi supaya semua klip boleh dicantum tanpa menukar format. */
export const videoSettings = (preview = false) =>
  ({
    codec: "h264",
    // Warna standard HD supaya kelihatan sama dalam semua pemain dan media sosial.
    colorSpace: "bt709",
    pixelFormat: "yuv420p",
    concurrency: availableParallelism(),
    crf: preview ? 28 : 18,
    scale: preview ? 0.5 : 1,
    jpegQuality: preview ? 75 : 92,
    timeoutInMilliseconds: 60_000,
  }) as const;
