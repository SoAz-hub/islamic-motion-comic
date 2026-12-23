import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from "remotion";
import {COLORS, FPS} from "../config";

export const TitleCard: React.FC<{episode: string; title: string; fadeOutAt: number}> = ({
  episode,
  title,
  fadeOutAt,
}) => {
  const frame = useCurrentFrame();
  const show = (from: number, seconds = 0.8) =>
    interpolate(frame, [from, from + seconds * FPS], [0, 1], {
      easing: Easing.out(Easing.cubic),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 45%, ${COLORS.deepBlue}, ${COLORS.navy} 70%)`,
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
        padding: "0 80px",
      }}
    >
      <div style={{transform: `scale(${1 + frame * 0.0003})`, opacity: 1 - show(fadeOutAt, 0.4)}}>
        <div style={{color: COLORS.gold, fontSize: 50, fontWeight: 600, letterSpacing: 6, opacity: show(4)}}>
          {episode}
        </div>
        <div style={{height: 3, width: 220 * show(10), background: COLORS.gold, margin: "26px auto 30px"}} />
        <div
          style={{
            color: COLORS.white,
            fontSize: 108,
            textWrap: "balance",
            fontWeight: 700,
            lineHeight: 1.12,
            opacity: show(14),
            transform: `translateY(${(1 - show(14)) * 24}px)`,
          }}
        >
          {title}
        </div>
      </div>
    </AbsoluteFill>
  );
};
