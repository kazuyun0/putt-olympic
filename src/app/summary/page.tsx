"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { clearState, loadState, type GameState } from "@/lib/storage";
import styles from "./page.module.css";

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

  const progressPercent = Math.round((state.results.length / state.holesTotal) * 100);
  const getMedalClass = (idx: number) => {
    if (idx === 0) return styles.medal1;
    if (idx === 1) return styles.medal2;
    if (idx === 2) return styles.medal3;
    return styles.medialOther;
  };

  const getRankingItemClass = (idx: number) => {
    if (idx === 0) return styles.first;
    if (idx === 1) return styles.second;
    if (idx === 2) return styles.third;
    return "";
  };

  return (
    <main className={styles.container}>
      <h1 className={styles.title}>途中経過</h1>

      <div className={styles.progressInfo}>
        <div className={styles.progressLabel}>進行状況</div>
        <div className={styles.progressBar}>
          <div className={styles.progressFill} style={{ width: `${progressPercent}%` }} />
        </div>
        <div className={styles.progressText}>
          {state.results.length} / {state.holesTotal} ホール ({progressPercent}%)
        </div>
      </div>

      <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>現在のランキング</h2>
      <ol className={styles.rankingList}>
        {rows.map((r, idx) => (
          <li
            key={r.name}
            className={`${styles.rankingItem} ${getRankingItemClass(idx)}`}
          >
            <div style={{ display: "flex", alignItems: "center", flex: 1 }}>
              <div className={`${styles.medal} ${getMedalClass(idx)}`}>{idx + 1}</div>
              <div className={styles.playerInfo}>
                <div className={styles.playerName}>{r.name}</div>
                <div className={styles.playerPoints}>スコア</div>
              </div>
            </div>
            <div className={styles.pointsValue}>{r.points}点</div>
          </li>
        ))}
      </ol>

      <div className={styles.buttonGroup}>
        <button className={`${styles.button} ${styles.primary}`} onClick={() => router.push("/play")}>
          入力に戻る
        </button>
        <button className={`${styles.button} ${styles.secondary}`} onClick={() => router.push("/settle")}>
          精算を見る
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