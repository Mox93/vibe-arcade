/** Catalog shown on the game listing page. Add a game here to list it. */
export interface GameInfo {
  id: "bingo" | "duel" | "battleship" | "quoridor";
  title: string;
  emoji: string;
  tagline: string;
  players: string;
  duration: string;
  /** Card colors on the listing page. */
  from: string;
  to: string;
}

export const GAMES: GameInfo[] = [
  {
    id: "bingo",
    title: "Candy Bingo",
    emoji: "🍬",
    tagline:
      "Build your own 5×5 board, then take turns calling numbers. First to five lines wins.",
    players: "2 players",
    duration: "~10 min",
    from: "#ff4fa3",
    to: "#14c9b8",
  },
  {
    id: "duel",
    title: "Color Code Duel",
    emoji: "🎨",
    tagline:
      "Hide a secret color code and crack your opponent's first. Beware the equalizer round!",
    players: "2 players",
    duration: "~10 min",
    from: "#9b5de5",
    to: "#ff9f1c",
  },
  {
    id: "battleship",
    title: "Battleship",
    emoji: "🚢",
    tagline:
      "Hide your fleet, then take turns firing at the grid. Sink all five enemy ships to win.",
    players: "2 players",
    duration: "~15 min",
    from: "#4f7cff",
    to: "#14c9b8",
  },
  {
    id: "quoridor",
    title: "Quoridor",
    emoji: "🧱",
    tagline:
      "Race your pawn to the far side, and drop walls to slow your opponent down.",
    players: "2 players",
    duration: "~15 min",
    from: "#ff9f1c",
    to: "#ff4fa3",
  },
];
