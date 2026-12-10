export const FPS = 30;
export const TOTAL_FRAMES = 3150; // 105 seconds @ 30fps

export interface Beat {
  id: number;
  startSec: number;
  endSec: number;
  pauseAfterSec: number;
  text: string;
  scene: "exterior" | "footsteps" | "cutaway" | "dampers";
}

export const BEATS: Beat[] = [
  {
    id: 1,
    startSec: 0,
    endSec: 5.0,
    pauseAfterSec: 0.3,
    text: "London's Millennium Bridge started moving on its first day, and the harder people tried to steady themselves, the worse it got.",
    scene: "exterior",
  },
  {
    id: 2,
    startSec: 5.3,
    endSec: 15.0,
    pauseAfterSec: 0.15,
    text: "It was June 10, 2000. The bridge was brand new, thin and sleek, and the designers were proud of it. About 90,000 people crossed that day, with up to 2,000 on it at once.",
    scene: "exterior",
  },
  {
    id: 3,
    startSec: 15.15,
    endSec: 25.8,
    pauseAfterSec: 0.2,
    text: "At first, it felt solid. Then it swayed sideways, only a little. People felt it under their feet and stepped wider to stay balanced.",
    scene: "footsteps",
  },
  {
    id: 4,
    startSec: 26.0,
    endSec: 36.0,
    pauseAfterSec: 0.15,
    text: "A few steps landed in the same rhythm by chance, and those steps pushed the bridge the same way. So the sway grew, and the growing sway pulled more people into the same rhythm.",
    scene: "footsteps",
  },
  {
    id: 5,
    startSec: 36.15,
    endSec: 47.0,
    pauseAfterSec: 0.3,
    text: "Now the whole crowd stepped as one, like skaters on ice, feet wide apart. The bridge moved only about 7 centimeters, yet that was enough to throw everyone off balance. And nobody even noticed they were walking in sync.",
    scene: "exterior",
  },
  {
    id: 6,
    startSec: 47.3,
    endSec: 55.0,
    pauseAfterSec: 0.3,
    text: "Two days later, the bridge closed. The steel was plenty strong, so what actually went wrong?",
    scene: "cutaway",
  },
  {
    id: 7,
    startSec: 55.3,
    endSec: 67.0,
    pauseAfterSec: 0.2,
    text: "Because the bridge was low, wide, and flexible, its natural sideways sway matched the rhythm of people walking, and engineers had never accounted for how a crowd could lock into that motion and feed it through a feedback loop.",
    scene: "cutaway",
  },
  {
    id: 8,
    startSec: 67.2,
    endSec: 76.0,
    pauseAfterSec: 0.2,
    text: "When engineers tested it with crowds of up to 275 people, they found about 160 people could be enough to start the wobble.",
    scene: "cutaway",
  },
  {
    id: 9,
    startSec: 76.2,
    endSec: 88.0,
    pauseAfterSec: 0.2,
    text: "Making the bridge stiffer would have ruined its sleek design, so they added dampers to soak up the sideways energy before it could build.",
    scene: "dampers",
  },
  {
    id: 10,
    startSec: 88.2,
    endSec: 97.0,
    pauseAfterSec: 0.2,
    text: "After almost two years closed, 700 engineers walked the bridge to test the fix. In February 2002, it reopened, and it stayed steady.",
    scene: "exterior",
  },
  {
    id: 11,
    startSec: 97.2,
    endSec: 105.0,
    pauseAfterSec: 0,
    text: "Nobody pushed the bridge on purpose. The crowd was the cause, the feedback loop was what went wrong, and the dampers were the cure.",
    scene: "dampers",
  },
];

export interface WordTiming {
  word: string;
  startFrame: number;
  endFrame: number;
}

export const WORD_TIMINGS: WordTiming[] = BEATS.flatMap((beat) => {
  const words = beat.text.split(/\s+/).filter(Boolean);
  const startF = Math.round(beat.startSec * FPS);
  const endF = Math.round(beat.endSec * FPS);
  const span = Math.max(1, endF - startF);
  return words.map((word, idx) => ({
    word,
    startFrame: startF + Math.floor((idx / words.length) * span),
    endFrame: startF + Math.floor(((idx + 1) / words.length) * span),
  }));
});
