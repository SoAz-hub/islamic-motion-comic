/** Bina muzik latar dan bunyi transisi sendiri, jadi tiada isu hak cipta. */
import {execFileSync} from "node:child_process";
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {ROOT, run} from "./episodes";

const RATE = 44100;
const TAU = Math.PI * 2;

const wav = (channels: Float32Array[]) => {
  const n = channels[0]!.length;
  const peak = channels.reduce((m, c) => c.reduce((a, v) => Math.max(a, Math.abs(v)), m), 0);
  const out = Buffer.alloc(44 + n * channels.length * 2);
  out.write("RIFF", 0);
  out.writeUInt32LE(out.length - 8, 4);
  out.write("WAVEfmt ", 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(channels.length, 22);
  out.writeUInt32LE(RATE, 24);
  out.writeUInt32LE(RATE * channels.length * 2, 28);
  out.writeUInt16LE(channels.length * 2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(out.length - 44, 40);
  for (let i = 0; i < n; i++) {
    channels.forEach((c, ch) =>
      out.writeInt16LE(Math.round((c[i]! / peak) * 0.5 * 32767), 44 + (i * channels.length + ch) * 2),
    );
  }
  return out;
};

/** Alunan ambient: kord panjang yang bertindih, 96 saat dan boleh diulang. */
const ambient = () => {
  const bar = 8;
  const chords = [
    [146.83, 220, 293.66, 349.23],
    [116.54, 174.61, 233.08, 349.23],
    [130.81, 196, 261.63, 329.63],
    [110, 220, 261.63, 329.63],
  ];
  const total = bar * chords.length * 3 * RATE;
  const [left, right] = [new Float32Array(total), new Float32Array(total)];
  for (let b = 0; b < chords.length * 3; b++) {
    const length = (bar + 4) * RATE;
    chords[b % chords.length]!.forEach((hz, voice) => {
      for (let i = 0; i < length; i++) {
        const t = i / RATE;
        const envelope = Math.min(1, t / 3) * Math.min(1, (bar + 4 - t) / 4);
        const tone = (f: number) =>
          Math.sin(TAU * f * t) + 0.25 * Math.sin(TAU * 2 * f * t) + 0.08 * Math.sin(TAU * 3 * f * t);
        const gain = (envelope * (1 + 0.15 * Math.sin(TAU * 0.13 * t + voice))) / (1 + voice * 0.45);
        const at = (b * bar * RATE + i) % total;
        left[at]! += tone(hz * 0.9988) * gain;
        right[at]! += tone(hz * 1.0012) * gain;
      }
    });
  }
  return [left, right];
};

const whoosh = () => {
  const n = Math.round(0.9 * RATE);
  const out = new Float32Array(n);
  let seed = 7;
  let low = 0;
  let lower = 0;
  for (let i = 0; i < n; i++) {
    seed = (seed * 16807) % 2147483647;
    const p = i / n;
    const cut = 0.02 + 0.13 * Math.sin(Math.PI * p);
    low += cut * ((seed / 2147483647) * 2 - 1 - low);
    lower += 0.012 * (low - lower);
    out[i] = (low - lower) * Math.sin(Math.PI * p) ** 2;
  }
  return [out];
};

run(async () => {
  const temp = mkdtempSync(join(tmpdir(), "sound-"));
  try {
    for (const [target, sound] of [
      ["music/ambient-tenang.mp3", ambient()],
      ["sfx/whoosh-lembut.mp3", whoosh()],
    ] as const) {
      const source = join(temp, "sound.wav");
      const output = join(ROOT, "public", target);
      mkdirSync(join(output, ".."), {recursive: true});
      writeFileSync(source, wav([...sound]));
      execFileSync(
        "npx",
        ["remotion", "ffmpeg", "-y", "-loglevel", "error", "-i", source, "-b:a", "160k", output],
        {cwd: ROOT, stdio: "inherit"},
      );
      console.log(`✔ public/${target}`);
    }
  } finally {
    rmSync(temp, {recursive: true});
  }
});
