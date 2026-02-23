"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { loadState, saveState, type GameState } from "@/lib/storage";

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
  return (
    <main style={{ padding: 20 }}>
      <h1>
        Hole {Math.min(currentHole, state.holesTotal)} / {state.holesTotal}
      </h1>

      <div style={{ border: "1px solid #ddd", borderRadius: 12, padding: 12, maxWidth: 360 }}>
        <h2 style={{ marginTop: 0 }}>順位（入った順）</h2>

        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
            <div style={{ width: 40 }}>{i + 1}位</div>
<select
  value={rank[i]}
  onChange={(e) => setRankAt(i, e.target.value)}
  style={{ flex: 1 }}
>
  <option value="">選択…</option>
  {players
    .filter((p) => {
      // 他の順位ですでに選ばれている人は除外
      const pickedByOthers = rank.some((v, idx) => idx !== i && v === p);
      // ただし自分自身で選んでいる値は表示してOK
      const isMine = rank[i] === p;
      return isMine || !pickedByOthers;
    })
    .map((p) => (
      <option key={p} value={p}>
        {p}
      </option>
    ))}
</select>
          </div>
        ))}

        <label style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8 }}>
          <input type="checkbox" checked={isDouble} onChange={(e) => setIsDouble(e.target.checked)} />
          宣言（このホール2倍）
        </label>

        {error && <p style={{ color: "crimson" }}>{error}</p>}

        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button onClick={() => router.push("/")}>戻る</button>
          <button onClick={() => router.push("/summary")}>途中経過</button>
          <button onClick={confirm} disabled={!canConfirm}>
  確定
</button>
        </div>
      </div>
    </main>
  );
}