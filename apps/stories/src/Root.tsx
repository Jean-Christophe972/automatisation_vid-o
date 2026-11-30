import { Composition, Still } from "remotion";
import { VIDEO } from "./config";
import { RigSheet } from "./scenes/RigSheet";
import { SceneTest } from "./scenes/SceneTest";
import { SAMPLE } from "./story/sample";
import { StoryPart } from "./story/StoryPart";
import type { StoryPartProps } from "./story/types";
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
      <Composition
        id="StoryPart"
        component={StoryPart}
        defaultProps={SAMPLE}
        fps={VIDEO.fps}
        width={VIDEO.width}
        height={VIDEO.height}
        durationInFrames={SAMPLE.duration_s * VIDEO.fps}
        calculateMetadata={({ props }: { props: StoryPartProps }) => ({
          durationInFrames: Math.max(1, Math.ceil(props.duration_s * VIDEO.fps)),
        })}
      />
      <Still id="RigSheet" component={RigSheet} width={VIDEO.width} height={VIDEO.height} />
    </>
  );
};
