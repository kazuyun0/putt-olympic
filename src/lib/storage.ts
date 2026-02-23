export type GameState = {
  players: string[];          // ["山内","佐藤","…"]
  hole: number;               // 1..18
  holesTotal: number;         // 18
  results: {                  // 各ホールの順位
    hole: number;
    rank: string[];           // ["A","B","C","D"] 1位→4位
    isDouble: boolean;
  }[];
};

const KEY = "putt_olympic_state";

export function saveState(state: GameState) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function loadState(): GameState | null {
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as GameState;
  } catch {
    return null;
  }
}

export function clearState() {
  localStorage.removeItem(KEY);
}