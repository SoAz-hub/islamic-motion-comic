import {AbsoluteFill, random, useCurrentFrame} from "remotion";
import {COLORS, HEIGHT, WIDTH} from "../config";

/** Habuk cahaya halus dan vignette. Sengaja dibuat samar supaya dialog mudah dibaca. */
export const Atmosphere: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: "none"}}>
      {Array.from({length: 22}, (_, i) => {
        const r = (key: string) => random(`${key}-${i}`);
        const travel = HEIGHT + 60;
        const y = travel - ((r("y") * travel + frame * (0.25 + r("s") * 0.5)) % travel) - 30;
        const x = r("x") * WIDTH + Math.sin(frame / 70 + r("p") * 6.28) * 22;
        const size = 2 + r("z") * 4;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              width: size,
              height: size,
              borderRadius: "50%",
              background: COLORS.gold,
              boxShadow: `0 0 ${size * 2}px ${COLORS.gold}`,
              opacity: 0.12 + 0.22 * (0.5 + 0.5 * Math.sin(frame / 40 + r("o") * 6.28)),
              transform: `translate(${x}px, ${y}px)`,
            }}
          />
        );
      })}
      <AbsoluteFill
        style={{background: "radial-gradient(ellipse at center, transparent 62%, rgba(3,8,18,0.5))"}}
      />
    </AbsoluteFill>
  );
};
