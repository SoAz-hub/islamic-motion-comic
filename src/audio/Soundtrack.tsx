import {Audio, interpolate, Sequence, staticFile} from "remotion";
import {FPS} from "../config";
import type {Episode} from "../schema";
import {assetUrl} from "../utils/assets";
import type {Timeline} from "../utils/timeline";

const clamp = {extrapolateLeft: "clamp", extrapolateRight: "clamp"} as const;

/** Muzik diperlahankan semasa watak bercakap. */
export const musicVolume = (timeline: Timeline, frame: number, volume: number) => {
  const ramp = 0.4 * FPS;
  let speech = 0;
  for (const {start, lines} of timeline.scenes) {
    for (const line of lines) {
      const from = start + line.start;
      const to = from + line.duration;
      speech = Math.max(speech, interpolate(frame, [from - ramp, from, to, to + ramp], [0, 1, 1, 0], clamp));
    }
  }
  const fadeIn = interpolate(frame, [0, 1.5 * FPS], [0, 1], clamp);
  const fadeOut = interpolate(frame, [timeline.total - 2 * FPS, timeline.total], [1, 0], clamp);
  return volume * (1 - speech * 0.65) * fadeIn * fadeOut;
};

export const Soundtrack: React.FC<{episode: Episode; timeline: Timeline}> = ({episode, timeline}) => {
  const {music, transitionSfx} = episode;
  return (
    <>
      {music ? (
        <Audio
          loop
          src={staticFile(`music/${music.file}`)}
          volume={(f) => musicVolume(timeline, f, music.volume)}
          loopVolumeCurveBehavior="extend"
        />
      ) : null}
      {timeline.scenes.map(({scene, start, transition, lines}) => (
        <Sequence key={scene.id} from={start} name={`Audio ${scene.id}`} layout="none">
          {transitionSfx && transition > 0 ? (
            <Audio src={staticFile(`sfx/${transitionSfx.file}`)} volume={transitionSfx.volume} />
          ) : null}
          {lines.map(({dialogue, start: from, duration}) =>
            dialogue.audioFile ? (
              <Sequence
                key={dialogue.id}
                from={from}
                durationInFrames={duration}
                name={dialogue.id}
                layout="none"
              >
                <Audio
                  src={assetUrl(episode.id, "audio", dialogue.audioFile)}
                  volume={10 ** (dialogue.audioGainDb / 20)}
                />
              </Sequence>
            ) : null,
          )}
        </Sequence>
      ))}
    </>
  );
};
