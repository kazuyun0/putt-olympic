import { Player } from "./types";

export function calcPoints(ranks: Player[]) {
  const base = [4, 3, 2, 1];
  const result: Record<string, number> = {};
  ranks.forEach((p, i) => {
    result[p.id] = base[i];
  });
  return result;
}