import React from "react";
import { Composition } from "remotion";
import { MillenniumBridge } from "./MillenniumBridge";
import { TOTAL_FRAMES, FPS } from "./scriptData";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MillenniumBridge"
      component={MillenniumBridge}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={1080}
      height={1920}
    />
  );
};
