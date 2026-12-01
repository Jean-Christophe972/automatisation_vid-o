import React from "react";
import { Composition } from "remotion";
import { StreetStill } from "./compositions/StreetStill";

export const Root: React.FC = () => (
  <>
    <Composition id="StreetStill" component={StreetStill} width={1080} height={1920} fps={30} durationInFrames={30} defaultProps={{ finish: true }} />
  </>
);
