import React from "react";
import {
  AbsoluteFill,
  Audio,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Bridge3DScene } from "./Bridge3DScene";
import { BEATS, FPS, WORD_TIMINGS } from "./scriptData";

const COLORS = {
  green: "#32D74B",
  orange: "#FF9F0A",
  red: "#FF453A",
  yellow: "#FFD60A",
  dark: "#14181F",
  white: "#FFFFFF",
};

const Badge: React.FC<{
  label: string;
  color: string;
  top: number;
  left?: number;
}> = ({ label, color, top, left = 64 }) => (
  <div
    style={{
      position: "absolute",
      top,
      left,
      backgroundColor: color,
      color: COLORS.dark,
      fontFamily: "system-ui, -apple-system, sans-serif",
      fontWeight: 900,
      fontSize: 38,
      padding: "12px 24px",
      borderRadius: 16,
      border: `5px solid ${COLORS.dark}`,
      boxShadow: `0 8px 0 ${COLORS.dark}`,
      letterSpacing: 0.5,
      whiteSpace: "nowrap",
    }}
  >
    {label}
  </div>
);

export const MillenniumBridge: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const sec = frame / FPS;

  const activeIndex = Math.max(
    0,
    BEATS.findIndex((b) => sec >= b.startSec && sec < b.endSec + b.pauseAfterSec)
  );
  const activeBeat = BEATS[activeIndex] ?? BEATS[BEATS.length - 1];

  const currentWord = WORD_TIMINGS.find(
    (w) => frame >= w.startFrame && frame <= w.endFrame
  );
  const windowWords = WORD_TIMINGS.filter(
    (w) => w.startFrame >= frame - 18 && w.startFrame <= frame + 18
  ).slice(0, 4);

  const crowdCount =
    sec >= 67 && sec <= 76
      ? Math.round(
          interpolate(sec, [68, 73.5], [0, 275], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        )
      : 0;

  const swayArrowShift = Math.sin(sec * Math.PI * 2 * 1.0) * 32;

  // Resonance wave path for Beat 7 (~1 Hz matched frequency)
  const wavePoints = Array.from({ length: 24 }, (_, idx) => {
    const x = 660 + idx * 14;
    const y = 210 + Math.sin(idx * 0.45 - sec * 6.0) * 32;
    return `${idx === 0 ? "M" : "L"} ${x} ${y}`;
  }).join(" ");

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.dark, overflow: "hidden" }}>
      {/* Built-in Edge-TTS Narration + Music Bed + Foley SFX */}
      <Audio src={staticFile("audio/mix.wav")} />

      {/* Live 3D Cel-Shaded Three.js Scene */}
      <Bridge3DScene frame={frame} width={width} height={height} />

      {/* Functional Color-Coded Motion Overlays */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {(activeBeat.id === 1 ||
          activeBeat.id === 3 ||
          activeBeat.id === 4 ||
          activeBeat.id === 5) && (
          <g transform={`translate(${swayArrowShift}, 0)`} opacity={0.92}>
            <line
              x1={270}
              y1={860}
              x2={810}
              y2={860}
              stroke={COLORS.orange}
              strokeWidth={14}
              strokeLinecap="round"
            />
            <polygon
              points="225,860 290,822 290,898"
              fill={COLORS.orange}
              stroke={COLORS.dark}
              strokeWidth={4}
            />
            <polygon
              points="855,860 790,822 790,898"
              fill={COLORS.orange}
              stroke={COLORS.dark}
              strokeWidth={4}
            />
          </g>
        )}

        {activeBeat.id === 4 && (
          <g>
            {[0, 1, 2].map((ring) => {
              const r = ((frame * 5 + ring * 55) % 165) + 30;
              return (
                <circle
                  key={ring}
                  cx={540 + swayArrowShift}
                  cy={620}
                  r={r}
                  fill="none"
                  stroke={COLORS.yellow}
                  strokeWidth={7}
                  opacity={Math.max(0, 1 - r / 200)}
                />
              );
            })}
          </g>
        )}

        {activeBeat.id === 7 && (
          <g>
            <path
              d="M 300 560 C 300 360, 780 360, 780 560"
              fill="none"
              stroke={COLORS.red}
              strokeWidth={14}
              strokeDasharray="24 14"
              strokeDashoffset={-frame * 4}
            />
            <path
              d="M 780 720 C 780 920, 300 920, 300 720"
              fill="none"
              stroke={COLORS.yellow}
              strokeWidth={14}
              strokeDasharray="24 14"
              strokeDashoffset={-frame * 4}
            />
            {/* Resonance Frequency Match Mini-Graph */}
            <rect
              x={635}
              y={145}
              width={380}
              height={130}
              rx={18}
              fill="rgba(20,24,31,0.88)"
              stroke={COLORS.orange}
              strokeWidth={5}
            />
            <path
              d={wavePoints}
              fill="none"
              stroke={COLORS.orange}
              strokeWidth={7}
              strokeLinecap="round"
            />
          </g>
        )}

        {(activeBeat.id === 9 || activeBeat.id === 10) && (
          <g>
            {[0, 1].map((idx) => {
              const r = ((frame * 3 + idx * 60) % 130) + 40;
              return (
                <circle
                  key={idx}
                  cx={540}
                  cy={840}
                  r={r}
                  fill="none"
                  stroke={COLORS.green}
                  strokeWidth={8}
                  opacity={Math.max(0, 1 - r / 175)}
                />
              );
            })}
          </g>
        )}
      </svg>

      {/* Callout Badges */}
      {activeBeat.id === 2 && (
        <>
          <Badge label="June 10, 2000" color={COLORS.white} top={140} />
          <Badge label="90,000 / day" color={COLORS.yellow} top={250} />
          <Badge label="2,000 at once" color={COLORS.orange} top={360} />
        </>
      )}
      {activeBeat.id === 5 && (
        <Badge label="~7 cm Sideways Sway ✗" color={COLORS.orange} top={180} />
      )}
      {activeBeat.id === 6 && (
        <>
          <Badge label="CLOSED ✗" color={COLORS.red} top={160} />
          <Badge label="Steel Frame ✓" color={COLORS.green} top={270} />
        </>
      )}
      {activeBeat.id === 7 && (
        <>
          <Badge label="Feedback Loop ✗" color={COLORS.red} top={160} />
          <Badge label="~1 Hz Sync" color={COLORS.orange} top={270} />
        </>
      )}
      {activeBeat.id === 8 && (
        <>
          <Badge
            label={`Test Crowd: ${crowdCount} / 275`}
            color={COLORS.white}
            top={160}
          />
          {crowdCount >= 160 && (
            <Badge
              label="160+ Triggered Wobble ✗"
              color={COLORS.red}
              top={270}
            />
          )}
        </>
      )}
      {activeBeat.id === 9 && (
        <>
          <Badge label="Stiffer Deck ✗" color={COLORS.red} top={160} />
          <Badge label="Viscous Dampers ✓" color={COLORS.green} top={270} />
        </>
      )}
      {activeBeat.id === 10 && (
        <>
          <Badge label="700 Engineers Tested" color={COLORS.yellow} top={160} />
          <Badge label="Feb 2002: Steady ✓" color={COLORS.green} top={270} />
        </>
      )}
      {activeBeat.id === 11 && (
        <>
          <Badge label="1. Crowd" color={COLORS.yellow} top={150} />
          <Badge label="2. Feedback Loop" color={COLORS.red} top={260} />
          <Badge label="3. Dampers ✓" color={COLORS.green} top={370} />
        </>
      )}

      {/* Lower-Third Dynamic Word-by-Word Captions */}
      <div
        style={{
          position: "absolute",
          bottom: 240,
          left: 60,
          right: 60,
          display: "flex",
          justifyContent: "center",
          flexWrap: "wrap",
          gap: 14,
        }}
      >
        {windowWords.map((w, idx) => {
          const isActive = currentWord?.startFrame === w.startFrame;
          return (
            <span
              key={`${w.startFrame}-${idx}`}
              style={{
                fontFamily: "system-ui, -apple-system, sans-serif",
                fontWeight: 900,
                fontSize: isActive ? 66 : 58,
                color: isActive ? COLORS.yellow : COLORS.white,
                WebkitTextStroke: `4px ${COLORS.dark}`,
                textShadow: `0 6px 0 ${COLORS.dark}`,
                transform: isActive ? "scale(1.06)" : "scale(1)",
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
