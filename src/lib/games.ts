/** Catalog shown on the game listing page. Add a game here to list it. */
export interface GameInfo {
  id: "bingo" | "duel";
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
    from: "#7c3aed",
    to: "#f97316",
  },
];
