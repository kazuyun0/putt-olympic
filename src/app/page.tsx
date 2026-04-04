"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveState, type GameState } from "@/lib/storage";
import styles from "./page.home.module.css";

export default function Home() {
  const router = useRouter();
  const [names, setNames] = useState(["A", "B", "C", "D"]);
  const [holesTotal, setHolesTotal] = useState<18 | 9>(18);

  const start = () => {
    const players = names.map((n) => n.trim() || "?");
    const state: GameState = {
      players,
      hole: 1,
      holesTotal,
      results: [],
    };
    saveState(state);
    router.push("/play");
  };

  return (
    <main className={styles.container}>
      <h1 className={styles.title}>⛳ パット・オリンピック</h1>
      <p className={styles.subtitle}>プレイヤー情報を入力してゲームを開始してください</p>

      <div className={styles.card}>
        <div className={styles.section}>
          <label className={styles.label}>ホール数</label>
          <select
            className={styles.select}
            value={holesTotal}
            onChange={(e) => setHolesTotal(Number(e.target.value) as 18 | 9)}
          >
            <option value={9}>9ホール</option>
            <option value={18}>18ホール</option>
          </select>
        </div>

        <div className={styles.playersSection}>
          <label className={styles.label}>プレイヤー名</label>
          {names.map((n, i) => (
            <div key={i} className={styles.playerInputGroup}>
              <div className={styles.playerIndex}>プレイヤー {i + 1}</div>
              <input
                className={styles.playerInput}
                type="text"
                placeholder={`プレイヤー ${i + 1} の名前`}
                value={n}
                onChange={(e) => {
                  const copy = [...names];
                  copy[i] = e.target.value;
                  setNames(copy);
                }}
              />
            </div>
          ))}
        </div>

        <button className={`${styles.button} ${styles.primary}`} onClick={start}>
          🎮 ゲーム開始
        </button>
      </div>
    </main>
  );
}