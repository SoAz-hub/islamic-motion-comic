import {AbsoluteFill, interpolate, useCurrentFrame} from "remotion";
import {COLORS} from "../config";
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
    <AbsoluteFill style={{justifyContent: "flex-end", alignItems: "center", opacity}}>
      <AbsoluteFill
        style={{
          top: "auto",
          height: 330,
          background: "linear-gradient(transparent, rgba(4,10,22,0.82) 48%, rgba(4,10,22,0.96))",
        }}
      />
      <div style={{position: "relative", textAlign: "center", width: 1500, height: 172}}>
        <div style={{color: character.color, fontSize: 28, fontWeight: 600, letterSpacing: 1}}>
          {character.name}
        </div>
        <div
          style={{
            color: COLORS.white,
            fontSize: 42,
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
