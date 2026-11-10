import { CalculateMetadataFunction, Composition } from "remotion";
import type { Episode } from "./episode";
import { Reel } from "./Reel";
import { buildTiming, FPS } from "./timing";
import preview from "./preview-episode.json";

type Props = { episode: Episode };

const calc: CalculateMetadataFunction<Props> = ({ props }) => ({
  durationInFrames: Math.max(30, buildTiming(props.episode).total),
});

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Reel"
    component={Reel}
    defaultProps={{ episode: preview as unknown as Episode }}
    calculateMetadata={calc}
    fps={FPS}
    width={1080}
    height={1920}
  />
);
