"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveState, type GameState } from "@/lib/storage";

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
    <main style={{ padding: 20 }}>
      <h1>パット・オリンピック</h1>

      <div style={{ marginBottom: 12 }}>
        <label>
          ホール数：
          <select
            value={holesTotal}
            onChange={(e) => setHolesTotal(Number(e.target.value) as 18 | 9)}
            style={{ marginLeft: 8 }}
          >
            <option value={9}>9</option>
            <option value={18}>18</option>
          </select>
        </label>
      </div>

      {names.map((n, i) => (
        <input
          key={i}
          value={n}
          onChange={(e) => {
            const copy = [...names];
            copy[i] = e.target.value;
            setNames(copy);
          }}
          style={{ display: "block", marginBottom: 10 }}
        />
      ))}

      <button onClick={start}>開始</button>
    </main>
  );
}