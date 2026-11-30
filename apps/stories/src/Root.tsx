import { Composition, Still } from "remotion";
import { VIDEO } from "./config";
import { RigSheet } from "./scenes/RigSheet";
import { SceneTest } from "./scenes/SceneTest";
import type { StyleId } from "./styles/theme";
import { TestVideo } from "./TestVideo";

const STYLES: StyleId[] = ["stick", "whiteboard", "paper"];

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TestVideo"
        component={TestVideo}
        durationInFrames={5 * VIDEO.fps}
        fps={VIDEO.fps}
        width={VIDEO.width}
        height={VIDEO.height}
      />
      {STYLES.map((style) => (
        <Composition
          key={style}
          id={`Style-${style}`}
          component={SceneTest}
          defaultProps={{ style }}
          durationInFrames={10 * VIDEO.fps}
          fps={VIDEO.fps}
          width={VIDEO.width}
          height={VIDEO.height}
        />
      ))}
      {STYLES.map((style) => (
        <Still key={style} id={`Rig-${style}`} component={RigSheet} defaultProps={{ style }} width={VIDEO.width} height={VIDEO.height} />
      ))}
    </>
  );
};
