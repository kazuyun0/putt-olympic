"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { loadState, clearState, type GameState } from "@/lib/storage";

function calcPoints(state: GameState) {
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

type Transfer = { from: string; to: string; amount: number };

function settle(points: Record<string, number>, unitYen: number): { transfers: Transfer[]; net: Record<string, number> } {
  const names = Object.keys(points);
  const total = names.reduce((s, n) => s + points[n], 0);
  const avg = total / names.length;

  // net(円): +は受け取り、-は支払い
  const net: Record<string, number> = {};
  for (const n of names) {
    net[n] = Math.round((points[n] - avg) * unitYen);
  }

  // 端数調整（合計0にする）
  let sum = names.reduce((s, n) => s + net[n], 0);
  if (sum !== 0) {
    // sum>0 なら受取側が多すぎ → 最大受取から引く
    // sum<0 なら支払側が多すぎ → 最大支払(最もマイナス)に足す
    if (sum > 0) {
      const maxRecv = names.reduce((a, b) => (net[a] > net[b] ? a : b));
      net[maxRecv] -= sum;
    } else {
      const maxPay = names.reduce((a, b) => (net[a] < net[b] ? a : b));
      net[maxPay] -= sum; // sumがマイナスなので結果的に足す
    }
  }

  const payers = names
    .filter((n) => net[n] < 0)
    .map((n) => ({ name: n, amt: -net[n] }))
    .sort((a, b) => b.amt - a.amt);

  const receivers = names
    .filter((n) => net[n] > 0)
    .map((n) => ({ name: n, amt: net[n] }))
    .sort((a, b) => b.amt - a.amt);

  const transfers: Transfer[] = [];
  let i = 0,
    j = 0;
  while (i < payers.length && j < receivers.length) {
    const p = payers[i];
    const r = receivers[j];
    const x = Math.min(p.amt, r.amt);
    if (x > 0) transfers.push({ from: p.name, to: r.name, amount: x });
    p.amt -= x;
    r.amt -= x;
    if (p.amt === 0) i++;
    if (r.amt === 0) j++;
  }

  return { transfers, net };
}

export default function SettlePage() {
  const router = useRouter();
  const [state, setState] = useState<GameState | null>(null);
  const [unit, setUnit] = useState<number>(100);

  useEffect(() => {
    const s = loadState();
    if (!s) router.replace("/");
    else setState(s);
  }, [router]);

  const points = useMemo(() => (state ? calcPoints(state) : null), [state]);
  const rows = useMemo(() => {
    if (!state || !points) return [];
    return state.players
      .map((p) => ({ name: p, points: points[p] }))
      .sort((a, b) => b.points - a.points);
  }, [state, points]);

  const result = useMemo(() => {
    if (!points) return null;
    return settle(points, unit);
  }, [points, unit]);

  if (!state || !points || !result) return <p style={{ padding: 20 }}>読み込み中…</p>;

  const isFinished = state.results.length >= state.holesTotal;

  return (
    <main style={{ padding: 20 }}>
      <h1>精算</h1>

      <p>
        入力済み：{state.results.length} / {state.holesTotal} ホール（{isFinished ? "完了" : "途中"}）
      </p>

      <div style={{ marginBottom: 12 }}>
        <label>
          単価（1点あたり）
          <input
            type="number"
            value={unit}
            min={1}
            step={1}
            onChange={(e) => setUnit(Number(e.target.value))}
            style={{ marginLeft: 8, width: 120 }}
          />
          円
        </label>
      </div>

      <h2>合計点</h2>
      <ol>
        {rows.map((r) => (
          <li key={r.name}>
            {r.name}：{r.points}点
          </li>
        ))}
      </ol>

      <h2>差額（円）</h2>
      <ul>
        {state.players.map((p) => (
          <li key={p}>
            {p}：{result.net[p] >= 0 ? "+" : ""}
            {result.net[p]}円
          </li>
        ))}
      </ul>

      <h2>支払いリスト</h2>
      {result.transfers.length === 0 ? (
        <p>支払いなし（同点）</p>
      ) : (
        <ul>
          {result.transfers.map((t, idx) => (
            <li key={idx}>
              {t.from} → {t.to}：{t.amount}円
            </li>
          ))}
        </ul>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button onClick={() => router.push("/summary")}>途中経過へ</button>
        <button onClick={() => router.push("/play")}>入力へ</button>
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