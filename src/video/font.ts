import {loadFont} from "@remotion/fonts";
import medium from "@fontsource/poppins/files/poppins-latin-500-normal.woff2";
import semibold from "@fontsource/poppins/files/poppins-latin-600-normal.woff2";
import bold from "@fontsource/poppins/files/poppins-latin-700-normal.woff2";

export const FONT = "Poppins";

for (const [url, weight] of [
  [medium, "500"],
  [semibold, "600"],
  [bold, "700"],
] as const) {
  void loadFont({family: FONT, url, weight, format: "woff2"});
}
