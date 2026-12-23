import {FPS, TIMING} from "../config";
import type {Dialogue, Episode, Scene} from "../schema";

export type TimedLine = {dialogue: Dialogue; start: number; duration: number; estimated: boolean};
export type TimedScene = {
  scene: Scene;
  /** Bingkai mula dalam video */
  start: number;
  duration: number;
  transition: number;
  /** Masa dialog dikira dari mula panel */
  lines: TimedLine[];
};
export type Timeline = {
  titleDuration: number;
  scenes: TimedScene[];
  endingStart: number;
  total: number;
  /** Ada dialog yang belum mempunyai audio */
  isDraft: boolean;
};

const frames = (seconds: number) => Math.round(seconds * FPS);

/** Anggaran sahaja, digunakan selagi audio sebenar belum ada. */
export const estimateSeconds = (text: string) => Math.max(1.3, text.length / 14);

export const buildTimeline = (episode: Episode): Timeline => {
  const titleDuration = frames(TIMING.title);
  let isDraft = false;
  let previousEnd = titleDuration;

  const scenes = episode.scenes.map((scene): TimedScene => {
    const transition = scene.transition === "cut" ? 0 : frames(TIMING.transition);
    // Panel baharu bertindih dengan panel sebelumnya sepanjang transisi.
    const start = previousEnd - transition;
    let cursor = transition + frames(TIMING.leadIn);

    const lines = scene.dialogue.map((dialogue): TimedLine => {
      const estimated = dialogue.audioDuration === null;
      isDraft ||= estimated;
      // Dibundarkan ke atas supaya suku kata terakhir tidak terpotong.
      const duration = Math.ceil((dialogue.audioDuration ?? estimateSeconds(dialogue.text)) * FPS);
      const line = {dialogue, start: cursor, duration, estimated};
      cursor += duration + frames(TIMING.betweenLines);
      return line;
    });

    const last = lines.at(-1);
    const contentEnd = last ? last.start + last.duration : 0;
    // Baki "tail" selepas dialog, kemudian ruang untuk transisi panel berikutnya.
    const duration =
      Math.max(contentEnd + frames(TIMING.tail), transition + frames(scene.minDuration)) +
      frames(TIMING.transition);
    previousEnd = start + duration;
    return {scene, start, duration, transition, lines};
  });

  return {
    titleDuration,
    scenes,
    endingStart: previousEnd - frames(TIMING.transition),
    total: previousEnd - frames(TIMING.transition) + frames(TIMING.ending),
    isDraft,
  };
};
