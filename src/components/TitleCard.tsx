import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from "remotion";
import {COLORS, FPS, HEIGHT, WIDTH} from "../config";

const COVER = "intro/cover.jpeg";
const COVER_TOP = 60;
const COVER_HEIGHT = (WIDTH * 4) / 3;

/**
 * Intro: gambar muka depan komik, dengan nama babak di bawahnya.
 * Jika `background` diberi, muka depan tidak dipaparkan: hanya tajuk di atas gambar itu yang dikaburkan.
 */
export const TitleCard: React.FC<{episode: string; title: string; fadeOutAt: number; background?: string}> = ({
  episode,
  title,
  fadeOutAt,
  background,
}) => {
  const frame = useCurrentFrame();
  const show = (from: number, seconds = 0.8) =>
    interpolate(frame, [from, from + seconds * FPS], [0, 1], {
      easing: Easing.out(Easing.cubic),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const cover = staticFile(COVER);
  // Tepi atas dan bawah muka depan dileburkan ke dalam latar.
  const mask = "linear-gradient(to bottom, transparent 0, black 5%, black 95%, transparent 100%)";
  return (
    <AbsoluteFill style={{backgroundColor: COLORS.navy, overflow: "hidden"}}>
      <Img
        src={background ?? cover}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          filter: background ? "blur(48px) brightness(0.28)" : "blur(36px) brightness(0.4)",
          transform: "scale(1.15)",
        }}
      />
      {background ? null : (
        <Img
          src={cover}
          style={{
            position: "absolute",
            left: 0,
            top: COVER_TOP,
            width: WIDTH,
            height: COVER_HEIGHT,
            maskImage: mask,
            transform: `scale(${1 + frame * 0.0003})`,
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          top: background ? HEIGHT * 0.41 : COVER_TOP + COVER_HEIGHT + 14,
          left: 70,
          right: 70,
          textAlign: "center",
          opacity: 1 - show(fadeOutAt, 0.4),
        }}
      >
        <div style={{color: COLORS.gold, fontSize: 46, fontWeight: 600, letterSpacing: 5, opacity: show(6)}}>
          {episode}
        </div>
        <div style={{height: 3, width: 200 * show(12), background: COLORS.gold, margin: "12px auto 14px"}} />
        <div
          style={{
            color: COLORS.white,
            fontSize: 72,
            textWrap: "balance",
            fontWeight: 700,
            lineHeight: 1.12,
            opacity: show(16),
            transform: `translateY(${(1 - show(16)) * 24}px)`,
          }}
        >
          {title}
        </div>
      </div>
    </AbsoluteFill>
  );
};
