import {AbsoluteFill, interpolate, useCurrentFrame} from "remotion";
import {COLORS, HEIGHT, SUBTITLE_TOP} from "../config";
import type {Character} from "../schema";
import {timeSubtitle} from "../utils/subtitles";

export const Subtitle: React.FC<{text: string; character: Character; duration: number}> = ({
  text,
  character,
  duration,
}) => {
  const frame = useCurrentFrame();
  const chunks = timeSubtitle(text, duration);
  const chunk = chunks.find((c) => frame < c.to) ?? chunks.at(-1)!;
  const opacity = interpolate(frame, [0, 5, duration - 4, duration], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{opacity}}>
      <AbsoluteFill
        style={{
          top: "auto",
          height: HEIGHT - SUBTITLE_TOP + 170,
          background: "linear-gradient(transparent, rgba(4,10,22,0.88) 28%, rgba(4,10,22,0.96))",
        }}
      />
      <div style={{position: "absolute", top: SUBTITLE_TOP, left: 80, right: 80, textAlign: "center"}}>
        <div style={{color: character.color, fontSize: 36, fontWeight: 600, letterSpacing: 1}}>
          {character.name}
        </div>
        <div
          style={{
            color: COLORS.white,
            fontSize: 52,
            fontWeight: 500,
            lineHeight: 1.28,
            textWrap: "balance",
            textShadow: "0 2px 10px rgba(0,0,0,0.8)",
          }}
        >
          {chunk.text}
        </div>
      </div>
    </AbsoluteFill>
  );
};
