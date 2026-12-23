import {syncAudio} from "./audio";
import {parseArgs, readEpisode, run, selectEpisodes} from "./episodes";

run(async () => {
  for (const id of selectEpisodes(parseArgs().names)) {
    readEpisode(id);
    const {missing} = await syncAudio(id);
    console.log(
      missing.length
        ? `! ${id}: ${missing.length} dialog belum ada audio:\n${missing.map((m) => `    audio/${m}.mp3`).join("\n")}`
        : `✔ ${id}: semua audio sudah diselaraskan`,
    );
  }
});
