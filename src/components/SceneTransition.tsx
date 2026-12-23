import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from "remotion";
import type {Scene} from "../schema";

export const SceneTransition: React.FC<{
  type: Scene["transition"];
  duration: number;
  children: React.ReactNode;
}> = ({type, duration, children}) => {
  const frame = useCurrentFrame();
  const p =
    duration === 0
      ? 1
      : interpolate(frame, [0, duration], [0, 1], {
          easing: Easing.inOut(Easing.cubic),
          extrapolateRight: "clamp",
        });
  if (p >= 1) return <AbsoluteFill>{children}</AbsoluteFill>;
  const style: React.CSSProperties =
    type === "slide-left"
      ? {transform: `translateX(${(1 - p) * 100}%)`, boxShadow: "0 0 80px rgba(0,0,0,0.7)"}
      : type === "slide-up"
        ? {transform: `translateY(${(1 - p) * 100}%)`, boxShadow: "0 0 80px rgba(0,0,0,0.7)"}
        : type === "zoom-blur"
          ? {opacity: p, transform: `scale(${1.08 - p * 0.08})`, filter: `blur(${(1 - p) * 10}px)`}
          : {opacity: p};
  return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
};
