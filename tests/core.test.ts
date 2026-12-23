import assert from "node:assert/strict";
import {afterEach, test} from "node:test";
import sharp from "sharp";
import {adapters} from "../scripts/tts/adapters";
import {readEpisode} from "../scripts/episodes";
import {FPS, STAGE, WIDTH} from "../src/config";
import {episodeSchema} from "../src/schema";
import {boxAt, cameraKeys, MAX_SPEED, panelBox} from "../src/utils/camera";
import {MAX_CHARS, splitSubtitle, timeSubtitle} from "../src/utils/subtitles";
import {buildTimeline} from "../src/utils/timeline";

const episode = readEpisode("babak-06");
const timeline = buildTimeline(episode);
const aspects = new Map(
  await Promise.all(
    episode.scenes.map(async ({panel}) => {
      const {width, height} = await sharp(`episodes/babak-06/panels/${panel}`).metadata();
      return [panel, width! / height!] as const;
    }),
  ),
);

test("dialog tidak pernah bertindih dan mempunyai ruang penuh untuk audio", () => {
  const lines = timeline.scenes.flatMap((s) => s.lines.map((l) => ({...l, at: s.start + l.start})));
  lines.forEach((line, i) => {
    const next = lines[i + 1];
    if (next) assert.ok(line.at + line.duration < next.at, `${line.dialogue.id} bertindih`);
    if (line.dialogue.audioDuration) assert.ok(line.duration / FPS >= line.dialogue.audioDuration);
  });
  assert.ok(lines.at(-1)!.at + lines.at(-1)!.duration < timeline.endingStart);
});

test("dialog tamat sebelum panel berikutnya masuk", () => {
  timeline.scenes.forEach((s, i) => {
    const next = timeline.scenes[i + 1];
    const last = s.lines.at(-1);
    if (next && last) assert.ok(s.start + last.start + last.duration <= next.start);
  });
});

test("tempoh video berubah mengikut audio sebenar", () => {
  const longer = structuredClone(episode);
  const line = longer.scenes[0]!.dialogue[0]!;
  const before = timeline.scenes[0]!.lines[0]!.duration;
  line.audioDuration = 20;
  assert.equal(buildTimeline(longer).total - timeline.total, 20 * FPS - before);
});

test("kamera bergerak perlahan dan tidak berhenti mengejut", () => {
  for (const scene of timeline.scenes) {
    const keys = cameraKeys(scene, aspects.get(scene.scene.panel)!);
    for (const k of ["left", "top", "width"] as const) {
      const at = Array.from({length: scene.duration}, (_, f) => boxAt(keys, f)[k]);
      const speed = at.slice(1).map((v, i) => v - at[i]!);
      speed.forEach((v, f) => {
        assert.ok(
          Math.abs(v) <= MAX_SPEED + 0.5,
          `${scene.scene.id} terlalu laju pada bingkai ${f} (${k}: ${v})`,
        );
        assert.ok(
          Math.abs(v - (speed[f - 1] ?? v)) < 2,
          `${scene.scene.id} tersentak pada bingkai ${f} (${k})`,
        );
      });
    }
  }
});

test("kamera sempat sampai sebelum dialog tamat", () => {
  for (const scene of timeline.scenes) {
    const frames = cameraKeys(scene, aspects.get(scene.scene.panel)!).map((k) => k.frame);
    frames
      .slice(1)
      .forEach((f, i) => assert.ok(f > frames[i]!, `${scene.scene.id}: masa kamera tidak menaik`));
    assert.ok(frames.at(-1)! <= scene.duration);
  }
});

test("panel lebar memenuhi skrin apabila di-zoom, panel kecil kekal di tengah", () => {
  const wide = panelBox({x: 0, y: 0.5, zoom: 1.4}, 3);
  assert.equal(wide.left, 0);
  assert.ok(wide.left + wide.width >= WIDTH);
  const small = panelBox({x: 0, y: 0.5, zoom: 1}, 0.5);
  assert.equal(small.left, (WIDTH - small.width) / 2);
  assert.equal(small.top, STAGE.top);
});

test("subtitle tidak kehilangan perkataan", () => {
  for (const {text} of episode.scenes.flatMap((s) => s.dialogue)) {
    const parts = splitSubtitle(text);
    assert.equal(parts.join(" "), text);
    parts.forEach((p) => assert.ok(p.length <= MAX_CHARS));
    const timed = timeSubtitle(text, 100);
    assert.equal(timed[0]!.from, 0);
    assert.equal(timed.at(-1)!.to, 100);
  }
});

test("episode.json yang salah ditolak", () => {
  const bad = structuredClone(episode) as any;
  bad.scenes[0].camera.zoom = 9;
  assert.equal(episodeSchema.safeParse(bad).success, false);
});

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});
const voice = {provider: "elevenlabs" as const, voiceId: "v1", voiceName: "x", model: "m1"};

test("ElevenLabs: key dihantar dalam header, bukan URL", async () => {
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    assert.match(url, /text-to-speech\/v1\?/);
    assert.ok(!url.includes("rahsia"));
    assert.equal((init.headers as Record<string, string>)["xi-api-key"], "rahsia");
    assert.deepEqual(JSON.parse(init.body as string), {text: "Salam", model_id: "m1"});
    return new Response("mp3");
  }) as typeof fetch;
  assert.equal((await adapters.elevenlabs.synthesize({text: "Salam", voice}, "rahsia")).toString(), "mp3");
});

test("Fish Audio: muat turun audio daripada audio_url", async () => {
  globalThis.fetch = (async (url: string) =>
    url.endsWith("/fish/tts")
      ? Response.json({audio_url: "https://cdn.test/a.mp3"})
      : new Response("bunyi")) as typeof fetch;
  assert.equal((await adapters.fish.synthesize({text: "Salam", voice}, "k")).toString(), "bunyi");
});

test("kuota habis memberi mesej yang jelas", async () => {
  globalThis.fetch = (async () => new Response("quota", {status: 429})) as typeof fetch;
  await assert.rejects(adapters.elevenlabs.synthesize({text: "Salam", voice}, "k"), /Kuota habis/);
});
