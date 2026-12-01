import React from "react";
import { Composition } from "remotion";
import { StreetStill } from "./compositions/StreetStill";
import { StreetTravel } from "./compositions/StreetTravel";
import { CharacterSheet } from "./compositions/CharacterSheet";
import { StreetCharacter } from "./compositions/StreetCharacter";
import { Proto10s } from "./compositions/Proto10s";

export const Root: React.FC = () => (
  <>
    <Composition id="StreetStill" component={StreetStill} width={1080} height={1920} fps={30} durationInFrames={30} defaultProps={{ finish: true }} />
    <Composition id="StreetTravel" component={StreetTravel} width={1080} height={1920} fps={30} durationInFrames={90} defaultProps={{ finish: true }} />
    <Composition id="CharacterSheet" component={CharacterSheet} width={1920} height={2000} fps={30} durationInFrames={1} />
    <Composition id="StreetCharacter" component={StreetCharacter} width={1080} height={1920} fps={30} durationInFrames={1} defaultProps={{ finish: true }} />
    <Composition id="Proto10s" component={Proto10s} width={1080} height={1920} fps={30} durationInFrames={300} defaultProps={{ finish: true }} />
  </>
);
