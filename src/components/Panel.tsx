import {useState} from "react";
import {AbsoluteFill, Img, useCurrentFrame, useDelayRender} from "remotion";
import {COLORS, WIDTH} from "../config";
import {boxAt, cameraKeys} from "../utils/camera";
import type {TimedScene} from "../utils/timeline";

export const Panel: React.FC<{timed: TimedScene; src: string}> = ({timed, src}) => {
  const frame = useCurrentFrame();
  const {delayRender, continueRender} = useDelayRender();
  const [handle] = useState(() => delayRender("Memuatkan panel"));
  const [aspect, setAspect] = useState<number | null>(null);
  const ratio = aspect ?? 1;
  const box = boxAt(cameraKeys(timed, ratio), frame);
  const offset = box.left + box.width / 2 - WIDTH / 2;

  return (
    <AbsoluteFill style={{backgroundColor: COLORS.navy, overflow: "hidden"}}>
      {/* Latar kabur bergerak lebih perlahan daripada panel untuk kesan kedalaman. */}
      <Img
        src={src}
        style={{
          position: "absolute",
          width: 270,
          height: 480,
          left: 405,
          top: 720,
          objectFit: "cover",
          filter: "blur(9px) brightness(0.5) saturate(0.85)",
          transform: `translateX(${offset * 0.12}px) scale(${4.5 + box.width / 6000})`,
        }}
      />
      <AbsoluteFill style={{background: COLORS.navy, opacity: 0.45}} />
      <Img
        src={src}
        onLoad={(e) => {
          setAspect(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight);
          continueRender(handle);
        }}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: box.width,
          height: box.width / ratio,
          maxWidth: "none",
          // translate, bukan left/top, supaya gerakan perlahan kekal licin.
          transform: `translate(${box.left}px, ${box.top}px)`,
          willChange: "transform",
          boxShadow: `0 0 0 3px ${COLORS.gold}, 0 30px 90px rgba(0,0,0,0.65)`,
        }}
      />
    </AbsoluteFill>
  );
};
