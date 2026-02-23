"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { clearState, loadState, type GameState } from "@/lib/storage";

function calcPoints(state: GameState) {
  // 1位4点, 2位3点, 3位2点, 4位1点
  const base = [4, 3, 2, 1];
  const points: Record<string, number> = Object.fromEntries(state.players.map((p) => [p, 0]));

  for (const r of state.results) {
    r.rank.forEach((name, idx) => {
      const add = base[idx] * (r.isDouble ? 2 : 1);
      points[name] += add;
    });
  }
  return points;
}

export default function SummaryPage() {
  const router = useRouter();
  const [state, setState] = useState<GameState | null>(null);

  useEffect(() => {
    const s = loadState();
    if (!s) router.replace("/");
    else setState(s);
  }, [router]);

  const rows = useMemo(() => {
    if (!state) return [];
    const pts = calcPoints(state);
    return state.players
      .map((p) => ({ name: p, points: pts[p] }))
      .sort((a, b) => b.points - a.points);
  }, [state]);

  if (!state) return <p style={{ padding: 20 }}>読み込み中…</p>;

  return (
    <main style={{ padding: 20 }}>
      <h1>途中経過</h1>

      <p>
        入力済み：{state.results.length} / {state.holesTotal} ホール
      </p>

      <ol>
        {rows.map((r) => (
          <li key={r.name}>
            {r.name}：{r.points}点
          </li>
        ))}
      </ol>

<div style={{ display: "flex", gap: 8, marginTop: 12 }}>
  <button onClick={() => router.push("/play")}>戻る</button>
  <button onClick={() => router.push("/settle")}>精算</button>
  <button
    onClick={() => {
      clearState();
      router.push("/");
    }}
  >
    新しいゲーム
  </button>
</div>
    </main>
  );
}