"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { loadState, clearState, type GameState } from "@/lib/storage";
import styles from "./page.module.css";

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

  const getMedalClass = (idx: number) => {
    if (idx === 0) return styles.medal1;
    if (idx === 1) return styles.medal2;
    if (idx === 2) return styles.medal3;
    return styles.medalOther;
  };

  return (
    <main className={styles.container}>
      <h1 className={styles.title}>精算</h1>

      <p className={styles.subtitle}>
        入力済み：{state.results.length} / {state.holesTotal} ホール
        <span style={{ marginLeft: 12 }}>
          ({isFinished ? "🎉 完了" : "進行中"})
        </span>
      </p>

      <div className={styles.settleCard}>
        <h2 className={styles.settleTitle}>単価設定</h2>
        <div className={styles.unitInputGroup}>
          <label htmlFor="unitInput" style={{ fontWeight: 500 }}>
            1点あたり
          </label>
          <input
            id="unitInput"
            className={styles.unitInput}
            type="number"
            value={unit}
            min={1}
            step={1}
            onChange={(e) => setUnit(Number(e.target.value))}
          />
          <span style={{ fontWeight: 600 }}>円</span>
        </div>
      </div>

      <h2 className={styles.title}>ランキング</h2>
      <div style={{ marginBottom: 24 }}>
        {rows.map((r, idx) => (
          <div key={r.name} className={styles.rankingRow}>
            <div style={{ display: "flex", alignItems: "center" }}>
              <div className={`${styles.medal} ${getMedalClass(idx)}`}>{idx + 1}</div>
              <div className={styles.playerName}>{r.name}</div>
            </div>
            <div className={styles.playerPoints}>{r.points}点</div>
          </div>
        ))}
      </div>

      <h2 className={styles.title}>金銭差額</h2>
      <div
        style={{
          marginBottom: 24,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 12,
        }}
      >
        {state.players.map((p) => {
          const amt = result.net[p];
          const isPositive = amt > 0;
          return (
            <div
              key={p}
              style={{
                padding: 12,
                backgroundColor: isPositive ? "#e8f5e9" : "#ffebee",
                borderRadius: 8,
                borderLeft: `4px solid ${isPositive ? "#4caf50" : "#f44336"}`,
              }}
            >
              <div style={{ fontWeight: 500, marginBottom: 4 }}>{p}</div>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: isPositive ? "#2e7d32" : "#c62828",
                }}
              >
                {isPositive ? "+" : ""}
                {amt}円
              </div>
            </div>
          );
        })}
      </div>

      <h2 className={styles.title}>支払いリスト</h2>
      {result.transfers.length === 0 ? (
        <div
          style={{
            padding: 16,
            backgroundColor: "#f5f5f5",
            borderRadius: 8,
            textAlign: "center",
            marginBottom: 24,
            color: "#666",
          }}
        >
          支払いなし（同点）
        </div>
      ) : (
        <ul className={styles.transferList}>
          {result.transfers.map((t, idx) => (
            <li key={idx} className={styles.transferItem}>
              <span className={styles.transferFrom}>{t.from}</span>
              <span className={styles.transferArrow}>→</span>
              <span className={styles.transferTo}>{t.to}</span>
              <span className={styles.transferAmount}>{t.amount}円</span>
            </li>
          ))}
        </ul>
      )}

      <div className={styles.buttonGroup}>
        <button className={`${styles.button} ${styles.secondary}`} onClick={() => router.push("/summary")}>
          途中経過へ
        </button>
        <button className={`${styles.button} ${styles.secondary}`} onClick={() => router.push("/play")}>
          入力へ
        </button>
        <button
          className={`${styles.button} ${styles.danger}`}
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