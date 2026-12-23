/** Ambil panel daripada halaman komik penuh. Fail asal dalam source/ tidak diubah. */
import {mkdirSync} from "node:fs";
import {join} from "node:path";
import sharp from "sharp";
import {episodeDir, parseArgs, readEpisode, run, selectEpisodes} from "./episodes";

const SCALE = 3;

run(async () => {
  for (const id of selectEpisodes(parseArgs().names)) {
    const dir = episodeDir(id);
    mkdirSync(join(dir, "panels"), {recursive: true});
    for (const {panel, crop} of readEpisode(id).scenes) {
      if (!crop) continue;
      const {page, ...area} = crop;
      await sharp(join(dir, "source", page))
        .extract(area)
        // Pembesaran biasa (bukan AI) supaya garisan kekal licin apabila kamera mendekat.
        .resize({width: area.width * SCALE, kernel: "lanczos3"})
        .jpeg({quality: 95, chromaSubsampling: "4:4:4"})
        .toFile(join(dir, "panels", panel));
      console.log(`✔ ${id}/panels/${panel}`);
    }
  }
});
