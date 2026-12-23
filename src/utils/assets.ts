import {episodeSchema, type Episode} from "../schema";

// Webpack mencari sendiri fail setiap episod, jadi episod baharu tidak memerlukan perubahan kod.
type Context = {keys(): string[]; (key: string): unknown};
declare const require: {context(dir: string, deep: boolean, filter: RegExp): Context};

const data = require.context("../../episodes", true, /^\.\/[^/]+\/episode\.json$/);
const files = require.context(
  "../../episodes",
  true,
  /\/(panels|audio)\/[^/]+\.(png|jpe?g|webp|mp3|wav|m4a)$/i,
);

export const episodes: Episode[] = data.keys().map((key) => episodeSchema.parse(data(key)));

export const assetUrl = (episode: string, folder: "panels" | "audio", file: string): string => {
  const key = `./${episode}/${folder}/${file}`;
  if (!files.keys().includes(key)) throw new Error(`Fail tidak dijumpai: episodes${key.slice(1)}`);
  const found = files(key) as string | {default: string};
  return typeof found === "string" ? found : found.default;
};
