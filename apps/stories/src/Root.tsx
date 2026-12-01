import { Composition, Still } from "remotion";
import { VIDEO } from "./config";
import { MascotSheet } from "./scenes/MascotSheet";
import { RigSheet } from "./scenes/RigSheet";
import { SceneTest } from "./scenes/SceneTest";
import { IllustratedPart, type IllustratedPartProps } from "./story/IllustratedPart";
import { ImageReel, type ImageReelProps } from "./story/ImageReel";
import { LevelReel, type LevelReelProps } from "./story/LevelReel";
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
      <Composition
        id="ImageReel"
        component={ImageReel}
        defaultProps={{ images: [], seconds_per_image: 2.5, hook: "Et si demain…", label: "modèle", captions: [] } as ImageReelProps}
        fps={VIDEO.fps}
        width={VIDEO.width}
        height={VIDEO.height}
        durationInFrames={10 * VIDEO.fps}
        calculateMetadata={({ props }: { props: ImageReelProps }) => ({
          durationInFrames: Math.max(1, Math.round(Math.max(1, props.images.length) * props.seconds_per_image * VIDEO.fps)),
        })}
      />
      <Composition
        id="LevelReel"
        component={LevelReel}
        defaultProps={{ shots: [], seconds_per_shot: 2.6, hook: "Et si demain…", label: "niveau", captions: [] } as LevelReelProps}
        fps={VIDEO.fps}
        width={VIDEO.width}
        height={VIDEO.height}
        durationInFrames={10 * VIDEO.fps}
        calculateMetadata={({ props }: { props: LevelReelProps }) => ({
          durationInFrames: Math.max(1, Math.round(Math.max(1, props.shots.length) * props.seconds_per_shot * VIDEO.fps)),
        })}
      />
      <Composition
        id="IllustratedPart"
        component={IllustratedPart}
        defaultProps={{ part: 1, parts_total: 2, title: "", hook: "Et si demain…", audio: "none", duration_s: 5, shots: [], words: [] } as IllustratedPartProps}
        fps={VIDEO.fps}
        width={VIDEO.width}
        height={VIDEO.height}
        durationInFrames={5 * VIDEO.fps}
        calculateMetadata={({ props }: { props: IllustratedPartProps }) => ({
          durationInFrames: Math.max(1, Math.ceil(props.duration_s * VIDEO.fps)),
        })}
      />
      <Still id="MascotSheet" component={MascotSheet} width={1536} height={1024} />
      <Still id="RigSheet" component={RigSheet} width={VIDEO.width} height={VIDEO.height} />
    </>
  );
};
