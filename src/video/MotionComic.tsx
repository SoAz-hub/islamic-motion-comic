import {AbsoluteFill, interpolate, Sequence, useCurrentFrame} from "remotion";
import {Soundtrack} from "../audio/Soundtrack";
import {Atmosphere} from "../components/Atmosphere";
import {Panel} from "../components/Panel";
import {SceneTransition} from "../components/SceneTransition";
import {Subtitle} from "../components/Subtitle";
import {TitleCard} from "../components/TitleCard";
import {COLORS, FPS} from "../config";
import {assetUrl, episodes} from "../utils/assets";
import {buildTimeline} from "../utils/timeline";
import {FONT} from "./font";

export const MotionComic: React.FC<{episodeId: string; showCover?: boolean}> = ({
  episodeId,
  showCover = true,
}) => {
  const frame = useCurrentFrame();
  const episode = episodes.find((e) => e.id === episodeId);
  if (!episode) throw new Error(`Episod tidak dijumpai: ${episodeId}`);
  const timeline = buildTimeline(episode);
  const {total, endingStart} = timeline;
  const black = interpolate(frame, [0, 0.4 * FPS, endingStart, total - 0.3 * FPS], [1, 0, 0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{backgroundColor: COLORS.navy, fontFamily: FONT}}>
      <Sequence durationInFrames={timeline.titleDuration} name="Tajuk">
        <TitleCard
          episode={episode.episode}
          title={episode.title}
          fadeOutAt={timeline.scenes[0]!.start - 6}
          background={showCover ? undefined : assetUrl(episode.id, "panels", episode.scenes[0]!.panel)}
        />
      </Sequence>
      {timeline.scenes.map((timed, i) => {
        const isLast = i === timeline.scenes.length - 1;
        return (
          <Sequence
            key={timed.scene.id}
            from={timed.start}
            durationInFrames={isLast ? total - timed.start : timed.duration}
            name={timed.scene.id}
          >
            <SceneTransition type={timed.scene.transition} duration={timed.transition}>
              <Panel timed={timed} src={assetUrl(episode.id, "panels", timed.scene.panel)} />
            </SceneTransition>
          </Sequence>
        );
      })}
      <Atmosphere />
      {timeline.scenes.flatMap((timed) =>
        timed.lines.map(({dialogue, start, duration}) => (
          <Sequence
            key={dialogue.id}
            from={timed.start + start}
            durationInFrames={duration}
            name={`Subtitle ${dialogue.id}`}
          >
            <Subtitle
              text={dialogue.subtitle ?? dialogue.text}
              character={episode.characters.find((c) => c.id === dialogue.character)!}
              duration={duration}
            />
          </Sequence>
        )),
      )}
      <AbsoluteFill style={{backgroundColor: "#040a16", opacity: black}} />
      {timeline.isDraft ? (
        <div
          style={{
            position: "absolute",
            top: 28,
            right: 32,
            padding: "8px 18px",
            borderRadius: 8,
            background: "rgba(4,10,22,0.85)",
            color: COLORS.gold,
            fontSize: 24,
            fontWeight: 600,
          }}
        >
          Draf: suara belum lengkap
        </div>
      ) : null}
      <Soundtrack episode={episode} timeline={timeline} />
    </AbsoluteFill>
  );
};
