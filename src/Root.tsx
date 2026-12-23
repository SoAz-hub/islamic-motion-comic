import {Composition} from "remotion";
import {FPS, HEIGHT, WIDTH} from "./config";
import {episodes} from "./utils/assets";
import {buildTimeline} from "./utils/timeline";
import {MotionComic} from "./video/MotionComic";

export const Root: React.FC = () => (
  <>
    {episodes.map((episode) => (
      <Composition
        key={episode.id}
        id={episode.id}
        component={MotionComic}
        defaultProps={{episodeId: episode.id}}
        width={WIDTH}
        height={HEIGHT}
        fps={FPS}
        durationInFrames={buildTimeline(episode).total}
      />
    ))}
  </>
);
