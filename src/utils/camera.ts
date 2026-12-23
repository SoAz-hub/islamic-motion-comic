import {Easing, interpolate} from "remotion";
import {FPS, STAGE, WIDTH} from "../config";
import type {Pose, Scene} from "../schema";
import type {TimedScene} from "./timeline";

const basePoses = ({movement, zoom}: Scene["camera"]): [Pose, Pose] => {
  const at = (x: number, y: number, z = zoom): Pose => ({x, y, zoom: z});
  switch (movement) {
    case "static":
      return [at(0.5, 0.5, 1), at(0.5, 0.5, 1)];
    case "zoom-in":
      return [at(0.5, 0.5, 1), at(0.5, 0.5)];
    case "zoom-out":
      return [at(0.5, 0.5), at(0.5, 0.5, 1)];
    case "pan-left":
      return [at(1, 0.5), at(0, 0.5)];
    case "pan-right":
      return [at(0, 0.5), at(1, 0.5)];
    case "pan-up":
      return [at(0.5, 1), at(0.5, 0)];
    case "pan-down":
      return [at(0.5, 0), at(0.5, 1)];
  }
};

export type Box = {left: number; top: number; width: number};
type Key = Box & {frame: number};

const place = (focus: number, size: number, start: number, length: number) => {
  // Muat sepenuhnya: letak di tengah. Lebih besar: jangan dedahkan ruang kosong di tepi.
  if (size <= length) return start + (length - size) / 2;
  const wanted = start + length / 2 - focus * size;
  return Math.min(start, Math.max(start + length - size, wanted));
};

/** Tukar kedudukan kamera kepada kotak panel di skrin (piksel). */
export const panelBox = (pose: Pose, aspect: number): Box => {
  const width = Math.min(STAGE.width, STAGE.height * aspect) * pose.zoom;
  return {
    width,
    left: place(pose.x, width, 0, WIDTH),
    top: place(pose.y, width / aspect, STAGE.top, STAGE.height),
  };
};

/** Kelajuan maksimum supaya penonton tidak pening (piksel sebingkai). */
export const MAX_SPEED = 20;

/** Pergerakan jauh diberi lebih masa, antara 1.4 hingga 2.5 saat. */
const travelFrames = (from: Box, to: Box) => {
  const distance = Math.max(...(["left", "top", "width"] as const).map((k) => Math.abs(to[k] - from[k])));
  // Kelajuan puncak lengkung sinus ialah pi/2 kali kelajuan purata.
  return Math.ceil(Math.min(2.5 * FPS, Math.max(1.4 * FPS, (distance * Math.PI) / 2 / MAX_SPEED)));
};

/**
 * Laluan kamera: gerakan asas panel, singgah pada fokus setiap dialog.
 * Kotak skrin yang dianimasikan, bukan titik fokus, supaya kamera tidak terhenti mengejut di tepi panel.
 */
export const cameraKeys = ({scene, duration, lines, transition}: TimedScene, aspect: number): Key[] => {
  const [from, to] = basePoses(scene.camera).map((pose) => panelBox(pose, aspect)) as [Box, Box];
  const keys: Key[] = [{...from, frame: 0}];
  for (const line of lines) {
    const focus = line.dialogue.focus;
    if (!focus) continue;
    const previous = keys.at(-1)!;
    const target = panelBox(focus, aspect);
    const end = line.start + line.duration;
    // Bergerak sejurus sebelum dialog bermula.
    const leave = Math.max(line.start - Math.round(0.35 * FPS), Math.round(transition / 2), previous.frame);
    if (leave > previous.frame) keys.push({...previous, frame: leave});
    const arrive = leave + travelFrames(previous, target);
    keys.push({...target, frame: arrive});
    // "Push-in" yang sangat perlahan sepanjang dialog.
    if (end - arrive > FPS) keys.push({...panelBox({...focus, zoom: focus.zoom * 1.03}, aspect), frame: end});
  }
  if (keys.length === 1) keys.push({...to, frame: duration});
  return keys;
};

export const boxAt = (keys: Key[], frame: number): Box => {
  const input = keys.map((k) => k.frame);
  const value = (k: keyof Box) =>
    interpolate(
      frame,
      input,
      keys.map((key) => key[k]),
      {
        easing: Easing.inOut(Easing.sin),
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      },
    );
  return {left: value("left"), top: value("top"), width: value("width")};
};
