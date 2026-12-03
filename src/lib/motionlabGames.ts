/** The Motion Lab game list (safe to load in the browser). */
export interface MotionGame {
  id: string;
  title: string;
  concept: string;
  players: string;
  ready: boolean;
}

export const MOTION_GAMES: MotionGame[] = [
  { id: "bubble-bay", title: "Bubble Bay", concept: "Sorting and matching", players: "1 to 4", ready: true },
  { id: "if-the-light", title: "If the Light", concept: "If this, then that", players: "1 to 4", ready: false },
  { id: "robot-path", title: "Robot Path", concept: "Steps in order", players: "1 to 4", ready: false },
];
