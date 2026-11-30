import { Composition, Still } from "remotion";
import { VIDEO } from "./config";
import { RigSheet } from "./scenes/RigSheet";
import { SceneTest } from "./scenes/SceneTest";
import { TestVideo } from "./TestVideo";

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
      <Composition
        id="SceneTest"
        component={SceneTest}
        durationInFrames={10 * VIDEO.fps}
        fps={VIDEO.fps}
        width={VIDEO.width}
        height={VIDEO.height}
      />
      <Still id="RigSheet" component={RigSheet} width={VIDEO.width} height={VIDEO.height} />
    </>
  );
};
