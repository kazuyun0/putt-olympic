"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { loadState, saveState, type GameState } from "@/lib/storage";
import styles from "./page.module.css";

export default function PlayPage() {
  const router = useRouter();
  const [state, setState] = useState<GameState | null>(null);

  const players = useMemo(() => state?.players ?? [], [state]);

  const [rank, setRank] = useState<(string | "")[]>(["", "", "", ""]);
  const [isDouble, setIsDouble] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const s = loadState();
    if (!s) {
      router.replace("/");
      return;
    }
    setState(s);
    setRank(["", "", "", ""]);
    setIsDouble(false);
  }, [router]);

  if (!state) return <p style={{ padding: 20 }}>読み込み中…</p>;

  const currentHole = state.hole;

  const setRankAt = (idx: number, v: string) => {
    setError(null);
    const next = [...rank];
    next[idx] = v;
    setRank(next);
  };

  const confirm = () => {
    setError(null);

    // 入力チェック
    if (rank.some((v) => !v)) {
      setError("1位〜4位まで選んでください。");
      return;
    }
    const r = rank as string[];
    const uniq = new Set(r);
    if (uniq.size !== 4) {
      setError("同じ人が複数順位に入っています。");
      return;
    }

    const nextState: GameState = {
      ...state,
      results: [...state.results, { hole: currentHole, rank: r, isDouble }],
      hole: state.hole + 1,
    };

    saveState(nextState);
    setState(nextState);
    setRank(["", "", "", ""]);
    setIsDouble(false);

    // 最終ホール終了なら summaryへ
    if (currentHole >= state.holesTotal) {
      router.push("/summary");
    }
  };

  const canConfirm =
    rank.every((v) => v) &&
    new Set(rank.filter(Boolean)).size === 4;

  const renderHoleProgress = () => {
    const dots = [];
    for (let i = 1; i <= state.holesTotal; i++) {
      const isCompleted = i < currentHole;
      const isCurrent = i === currentHole;
      dots.push(
        <div
          key={i}
          className={`${styles.progressDot} ${isCompleted ? styles.completed : ""} ${
            isCurrent ? styles.current : ""
          }`}
        >
          {i}
        </div>
      );
    }
    return dots;
  };

  return (
    <main className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Hole {currentHole} / {state.holesTotal}</h1>
      </div>

      <div className={styles.holeProgress}>{renderHoleProgress()}</div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>順位（入った順に選択）</h2>

        <div className={styles.rankingGrid}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={styles.rankSection}>
              <div className={styles.rankLabel}>{i + 1}位</div>
              {players
                .filter((p) => {
                  const pickedByOthers = rank.some((v, idx) => idx !== i && v === p);
                  const isMine = rank[i] === p;
                  return isMine || !pickedByOthers;
                })
                .map((p) => (
                  <button
                    key={p}
                    className={`${styles.playerButton} ${rank[i] === p ? styles.selected : ""}`}
                    onClick={() => setRankAt(i, p)}
                  >
                    {p}
                  </button>
                ))}
            </div>
          ))}
        </div>

        <div className={styles.doubleCheckbox}>
          <input
            id="double"
            type="checkbox"
            checked={isDouble}
            onChange={(e) => setIsDouble(e.target.checked)}
          />
          <label htmlFor="double">このホール 2倍をゲット！</label>
        </div>

        {error && <div className={styles.errorMessage}>{error}</div>}

        <div className={styles.buttonGroup}>
          <button className={`${styles.button} ${styles.secondary}`} onClick={() => router.push("/")}>
            戻る
          </button>
          <button
            className={`${styles.button} ${styles.secondary}`}
            onClick={() => router.push("/summary")}
          >
            途中経過
          </button>
          <button
            className={`${styles.button} ${styles.primary}`}
            onClick={confirm}
            disabled={!canConfirm}
          >
            確定
          </button>
        </div>
      </div>
    </main>
  );
}