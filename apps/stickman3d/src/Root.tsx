import React from "react";
import { Composition } from "remotion";
import { Avatar } from "./compositions/Avatar";
import { calculateCoverMetadata, Cover } from "./compositions/Cover";
import { StreetStill } from "./compositions/StreetStill";
import { StreetTravel } from "./compositions/StreetTravel";
import { CharacterSheet } from "./compositions/CharacterSheet";
import { StreetCharacter } from "./compositions/StreetCharacter";
import { AccessoriesSheet, CastSheet, ExpressionsSheet, PosesSheet } from "./compositions/LibrarySheets";
import { calculateScenarioMetadata, ScenarioProps, ScenarioVideo } from "./compositions/ScenarioVideo";
import proto from "../scenarios/proto.json";

export const Root: React.FC = () => (
  <>
    <Composition id="StreetStill" component={StreetStill} width={1080} height={1920} fps={30} durationInFrames={30} defaultProps={{ finish: true }} />
    <Composition id="StreetTravel" component={StreetTravel} width={1080} height={1920} fps={30} durationInFrames={90} defaultProps={{ finish: true }} />
    <Composition id="CharacterSheet" component={CharacterSheet} width={1920} height={2000} fps={30} durationInFrames={1} />
    <Composition id="StreetCharacter" component={StreetCharacter} width={1080} height={1920} fps={30} durationInFrames={1} defaultProps={{ finish: true }} />
    <Composition id="PosesSheet" component={PosesSheet} width={1920} height={2060} fps={30} durationInFrames={1} />
    <Composition id="AccessoriesSheet" component={AccessoriesSheet} width={1920} height={1180} fps={30} durationInFrames={1} />
    <Composition id="CastSheet" component={CastSheet} width={1920} height={1260} fps={30} durationInFrames={1} />
    <Composition id="ExpressionsSheet" component={ExpressionsSheet} width={1920} height={1720} fps={30} durationInFrames={1} />
    {/* couverture d'une vidéo (image fixe) : --props={ scene, at, title, part } */}
    <Composition id="Cover" component={Cover} width={1080} height={1920} fps={30} durationInFrames={1} defaultProps={{ scene: proto as unknown as ScenarioProps, at: 1, title: "Et si demain… tu gagnais au loto ?", part: 1 }} calculateMetadata={calculateCoverMetadata} />
    {/* photo de profil : --props={ bg, expression, head, symbol } */}
    <Composition id="Avatar" component={Avatar} width={1080} height={1080} fps={30} durationInFrames={1} defaultProps={{ bg: "#ffd21a", expression: "malice", head: 0 }} />
    {/* rendu d'un scénario : --props=scenarios/<id>.json */}
    <Composition
      id="Scenario"
      component={ScenarioVideo}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={300}
      defaultProps={proto as unknown as ScenarioProps}
      calculateMetadata={calculateScenarioMetadata}
    />
  </>
);
