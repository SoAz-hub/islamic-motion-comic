/**
 * Jana suara bagi dialog yang belum ada audio.
 *   npm run tts -- babak-06             tunjuk anggaran kos sahaja
 *   npm run tts -- babak-06 --confirm   jana suara (menggunakan kredit)
 */
import {writeFileSync} from "node:fs";
import {join} from "node:path";
import {findAudio, syncAudio} from "./audio";
import {episodeDir, parseArgs, readEpisode, run, selectEpisodes} from "./episodes";
import {adapters} from "./tts/adapters";

run(async () => {
  const {flags, names} = parseArgs();
  if (names.length !== 1) throw new Error("Nyatakan satu episod, contohnya: npm run tts -- babak-06");
  const [id] = selectEpisodes(names) as [string];
  const episode = readEpisode(id);

  const pending = episode.scenes
    .flatMap((s) => s.dialogue)
    .filter((d) => !findAudio(id, d.id))
    .map((d) => {
      const character = episode.characters.find((c) => c.id === d.character);
      if (!character) throw new Error(`${d.id}: watak "${d.character}" tidak wujud`);
      return {id: d.id, text: d.ttsText ?? d.text, character};
    });
  if (!pending.length) return console.log("✔ Semua dialog sudah ada audio. Tiada kredit digunakan.");

  for (const p of pending) console.log(`  ${p.id} [${p.character.voice.voiceName}] ${p.text}`);
  const providers = [...new Set(pending.map((p) => p.character.voice.provider))];
  for (const provider of providers) {
    const texts = pending.filter((p) => p.character.voice.provider === provider).map((p) => p.text);
    console.log(
      `\n${adapters[provider].name}: ${texts.length} dialog, ${adapters[provider].estimate(texts)}`,
    );
  }
  if (!flags.has("--confirm")) {
    return console.log(`\nIni anggaran sahaja. Untuk menjana: npm run tts -- ${id} --confirm`);
  }

  const missing = providers.map((p) => adapters[p].envKey).filter((k) => !process.env[k]);
  if (missing.length) {
    throw new Error(
      `API key belum ada: ${missing.join(", ")}.\nIsi dalam fail .env, atau letak fail audio sendiri dalam episodes/${id}/audio/`,
    );
  }
  for (const p of pending) {
    const adapter = adapters[p.character.voice.provider];
    const audio = await adapter.synthesize(
      {text: p.text, voice: p.character.voice},
      process.env[adapter.envKey]!,
    );
    // Simpan terus supaya kredit tidak terbuang jika dialog seterusnya gagal.
    writeFileSync(join(episodeDir(id), "audio", `${p.id}.mp3`), audio);
    console.log(`✔ audio/${p.id}.mp3`);
  }
  await syncAudio(id);
});
