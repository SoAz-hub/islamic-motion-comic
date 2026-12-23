import {buildTimeline} from "../src/utils/timeline";
import {FPS} from "../src/config";
import {checkEpisode} from "./checks";
import {parseArgs, run, selectEpisodes} from "./episodes";

run(async () => {
  let failed = false;
  for (const id of selectEpisodes(parseArgs().names)) {
    const {errors, warnings, episode} = await checkEpisode(id);
    const {total, isDraft} = buildTimeline(episode);
    console.log(
      `\n${id}: ${episode.scenes.length} panel, ${(total / FPS).toFixed(1)} saat${isDraft ? " (draf)" : ""}`,
    );
    warnings.forEach((w) => console.log(`  ! ${w}`));
    errors.forEach((e) => console.log(`  ✖ ${e}`));
    if (errors.length) failed = true;
    else console.log("  ✔ Sedia untuk render");
  }
  if (failed) throw new Error("Betulkan perkara bertanda ✖ di atas.");
});
