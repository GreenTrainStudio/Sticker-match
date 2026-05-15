import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Pause, Play, Lightbulb, Snowflake, RotateCcw, Star } from "lucide-react";

const ITEM_TYPES = [
  { id: "duck", emoji: "🦆", label: "Duck" },
  { id: "apple", emoji: "🍏", label: "Apple" },
  { id: "donut", emoji: "🍩", label: "Donut" },
  { id: "plane", emoji: "✈️", label: "Plane" },
  { id: "camera", emoji: "📷", label: "Camera" },
  { id: "cat", emoji: "🐱", label: "Cat" },
  { id: "melon", emoji: "🍉", label: "Melon" },
  { id: "ball", emoji: "🏀", label: "Ball" },
  { id: "mug", emoji: "☕", label: "Mug" },
  { id: "cheese", emoji: "🧀", label: "Cheese" },
  { id: "strawberry", emoji: "🍓", label: "Berry" },
  { id: "clock", emoji: "⏰", label: "Clock" },
  { id: "pretzel", emoji: "🥨", label: "Pretzel" },
  { id: "gamepad", emoji: "🎮", label: "Pad" },
  { id: "cactus", emoji: "🌵", label: "Cactus" },
  { id: "icecream", emoji: "🍦", label: "Cream" },
];

const PAIRS = 16;
const START_TIME = 150;
const FREEZE_SECONDS = 7;

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildPile(level = 24) {
  const picked = shuffle(ITEM_TYPES).slice(0, PAIRS);
  const duplicated = picked.flatMap((type, pairIndex) => [0, 1].map((copy) => ({
    uid: `${type.id}-${pairIndex}-${copy}-${Date.now()}-${Math.random()}`,
    typeId: type.id,
    emoji: type.emoji,
    label: type.label,
    x: 7 + Math.random() * 78,
    y: 13 + Math.random() * 57,
    rot: -28 + Math.random() * 56,
    scale: 0.88 + Math.random() * 0.34,
    z: Math.floor(Math.random() * 100),
  })));
  return shuffle(duplicated).map((item, index) => ({ ...item, z: index + 1 + level }));
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export default function Match3DPlayable() {
  const [level, setLevel] = useState(24);
  const [items, setItems] = useState(() => buildPile(24));
  const [tray, setTray] = useState([]);
  const [matched, setMatched] = useState(0);
  const [timeLeft, setTimeLeft] = useState(START_TIME);
  const [paused, setPaused] = useState(false);
  const [gameState, setGameState] = useState("playing");
  const [hints, setHints] = useState(3);
  const [freezes, setFreezes] = useState(3);
  const [hintType, setHintType] = useState(null);
  const [freezeUntil, setFreezeUntil] = useState(0);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [pop, setPop] = useState(null);
  const matchTimeout = useRef(null);

  const isFrozen = Date.now() < freezeUntil;
  const progress = matched / PAIRS;
  const stars = timeLeft > 85 ? 3 : timeLeft > 35 ? 2 : matched > 0 ? 1 : 0;

  useEffect(() => {
    if (paused || gameState !== "playing") return;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (Date.now() < freezeUntil) return t;
        if (t <= 1) {
          setGameState("lost");
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [paused, gameState, freezeUntil]);

  useEffect(() => {
    if (matched === PAIRS && gameState === "playing") setGameState("won");
  }, [matched, gameState]);

  useEffect(() => () => clearTimeout(matchTimeout.current), []);

  const trayCounts = useMemo(() => {
    return tray.reduce((acc, item) => {
      acc[item.typeId] = (acc[item.typeId] || 0) + 1;
      return acc;
    }, {});
  }, [tray]);

  function reset(nextLevel = level) {
    clearTimeout(matchTimeout.current);
    setLevel(nextLevel);
    setItems(buildPile(nextLevel));
    setTray([]);
    setMatched(0);
    setTimeLeft(START_TIME);
    setPaused(false);
    setGameState("playing");
    setHints(3);
    setFreezes(3);
    setHintType(null);
    setFreezeUntil(0);
    setCombo(0);
    setScore(0);
    setPop(null);
  }

  function selectItem(item) {
    if (paused || gameState !== "playing") return;
    if (tray.length >= 6) {
      setPop("Tray full!");
      setTimeout(() => setPop(null), 700);
      return;
    }

    setItems((current) => current.filter((x) => x.uid !== item.uid));
    const nextTray = [...tray, item];
    setTray(nextTray);
    setHintType(null);

    const same = nextTray.filter((x) => x.typeId === item.typeId);
    if (same.length >= 2) {
      const pairIds = same.slice(0, 2).map((x) => x.uid);
      const newCombo = combo + 1;
      setCombo(newCombo);
      setScore((s) => s + 100 + newCombo * 25);
      setPop(`+${100 + newCombo * 25}`);
      matchTimeout.current = setTimeout(() => {
        setTray((current) => current.filter((x) => !pairIds.includes(x.uid)));
        setMatched((m) => m + 1);
        setPop(null);
      }, 300);
    } else {
      setCombo(0);
    }
  }

  function useHint() {
    if (hints <= 0 || paused || gameState !== "playing") return;
    const counts = items.reduce((acc, item) => {
      acc[item.typeId] = (acc[item.typeId] || 0) + 1;
      return acc;
    }, {});
    const target = Object.keys(counts).find((typeId) => counts[typeId] >= 2) || items[0]?.typeId;
    setHintType(target);
    setHints((h) => h - 1);
    setPop("Pair highlighted");
    setTimeout(() => setPop(null), 850);
  }

  function useFreeze() {
    if (freezes <= 0 || paused || gameState !== "playing") return;
    setFreezes((f) => f - 1);
    setFreezeUntil(Date.now() + FREEZE_SECONDS * 1000);
    setPop("Time frozen!");
    setTimeout(() => setPop(null), 900);
  }

  return (
    <div className="min-h-screen w-full bg-slate-950 flex items-center justify-center p-3 text-white select-none">
      <div className="relative w-full max-w-md aspect-[9/16] overflow-hidden rounded-[2rem] bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 shadow-2xl border border-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(59,130,246,.22),transparent_35%),radial-gradient(circle_at_50%_80%,rgba(16,185,129,.16),transparent_30%)]" />

        <div className="relative z-[200] px-4 pt-4 flex items-center justify-between">
          <div className="rounded-2xl bg-white/10 px-4 py-2 shadow-lg border border-white/10">
            <div className="text-xs text-white/60">Level</div>
            <div className="text-xl font-black tracking-wide">{level}</div>
          </div>
          <div className={`rounded-3xl px-5 py-2 text-center shadow-xl border ${isFrozen ? "bg-cyan-400/20 border-cyan-200/40" : "bg-white/10 border-white/10"}`}>
            <div className="text-xs text-white/60">{isFrozen ? "Frozen" : "Timer"}</div>
            <div className="text-4xl font-black tabular-nums drop-shadow">{formatTime(timeLeft)}</div>
          </div>
          <button onClick={() => setPaused((p) => !p)} className="rounded-2xl bg-blue-600 hover:bg-blue-500 active:scale-95 transition p-4 shadow-lg border border-white/10" aria-label="Pause">
            {paused ? <Play size={28} fill="white" /> : <Pause size={28} fill="white" />}
          </button>
        </div>

        <div className="relative z-[200] mx-8 mt-3 h-7 rounded-full bg-slate-800 border border-white/10 shadow-inner overflow-hidden">
          <motion.div className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-yellow-300 to-amber-500" animate={{ width: `${progress * 100}%` }} />
          <div className="absolute inset-0 flex items-center justify-around px-5">
            {[0, 1, 2].map((i) => (
              <Star key={i} size={30} className={i < stars ? "fill-yellow-300 text-yellow-300 drop-shadow" : "fill-slate-500 text-slate-500"} />
            ))}
          </div>
        </div>

        <div className="relative z-10 h-[66%] mx-3 mt-2 rounded-[1.6rem] bg-black/10 border border-white/5 overflow-hidden">
          <AnimatePresence>
            {items.map((item) => {
              const glow = hintType === item.typeId;
              return (
                <motion.button
                  key={item.uid}
                  onClick={() => selectItem(item)}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: item.scale, opacity: 1, rotate: item.rot }}
                  exit={{ scale: 0.2, opacity: 0, y: 260 }}
                  whileTap={{ scale: item.scale * 0.82 }}
                  transition={{ type: "spring", stiffness: 430, damping: 26 }}
                  className={`absolute flex items-center justify-center w-16 h-16 rounded-2xl text-5xl bg-white/8 backdrop-blur-[1px] shadow-[0_12px_25px_rgba(0,0,0,.45)] border ${glow ? "border-yellow-300 ring-4 ring-yellow-300/60" : "border-white/10"}`}
                  style={{ left: `${item.x}%`, top: `${item.y}%`, zIndex: item.z }}
                  title={item.label}
                >
                  <span className="drop-shadow-lg">{item.emoji}</span>
                  {glow && <span className="absolute -inset-1 rounded-2xl animate-ping bg-yellow-300/25" />}
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>

        <div className="absolute z-[250] left-1/2 -translate-x-1/2 bottom-[5.9rem] w-[82%] h-20 rounded-full bg-slate-800/95 border border-white/15 shadow-2xl flex items-center justify-start gap-2 px-4">
          <AnimatePresence>
            {tray.map((item) => (
              <motion.div
                key={item.uid}
                layout
                initial={{ y: -90, scale: 0.5, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                exit={{ scale: 1.45, opacity: 0, filter: "brightness(2)" }}
                className={`relative w-14 h-14 rounded-2xl flex items-center justify-center text-4xl bg-slate-900 border ${trayCounts[item.typeId] >= 2 ? "border-yellow-300 shadow-[0_0_24px_rgba(250,204,21,.65)]" : "border-white/10"}`}
              >
                {item.emoji}
              </motion.div>
            ))}
          </AnimatePresence>
          {Array.from({ length: Math.max(0, 6 - tray.length) }).map((_, i) => (
            <div key={i} className="w-14 h-14 rounded-2xl bg-black/20 border border-white/10 shadow-inner" />
          ))}
        </div>

        <AnimatePresence>
          {pop && (
            <motion.div initial={{ opacity: 0, y: 12, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20 }} className="absolute z-[300] left-1/2 -translate-x-1/2 top-[43%] rounded-full bg-white text-slate-950 px-5 py-2 font-black shadow-xl">
              {pop}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="absolute z-[260] left-0 right-0 bottom-4 px-4 flex items-center justify-between gap-3">
          <button onClick={useHint} className="flex-1 rounded-2xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 active:scale-95 transition px-3 py-3 shadow-lg flex items-center justify-center gap-2 font-black" disabled={hints <= 0 || gameState !== "playing"}>
            <Lightbulb className="fill-yellow-300 text-yellow-300" /> Hint <span className="rounded-full bg-green-500 px-2">{hints}</span>
          </button>
          <button onClick={useFreeze} className="flex-1 rounded-2xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 active:scale-95 transition px-3 py-3 shadow-lg flex items-center justify-center gap-2 font-black" disabled={freezes <= 0 || gameState !== "playing"}>
            <Snowflake className="text-cyan-200" /> Freeze <span className="rounded-full bg-green-500 px-2">{freezes}</span>
          </button>
        </div>

        <div className="absolute z-[220] left-4 bottom-[11.5rem] rounded-2xl bg-black/30 px-3 py-2 text-sm border border-white/10">
          <div className="text-white/60">Score</div>
          <div className="text-xl font-black">{score}</div>
        </div>

        <AnimatePresence>
          {(paused || gameState !== "playing") && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute z-[500] inset-0 bg-slate-950/82 backdrop-blur-sm flex items-center justify-center p-6">
              <motion.div initial={{ scale: 0.86, y: 20 }} animate={{ scale: 1, y: 0 }} className="w-full rounded-[2rem] bg-white text-slate-950 p-6 text-center shadow-2xl">
                <div className="text-4xl font-black mb-2">{gameState === "won" ? "Level Clear!" : gameState === "lost" ? "Time's Up!" : "Paused"}</div>
                <div className="text-slate-600 mb-5">Matched {matched}/{PAIRS} pairs · Score {score}</div>
                <div className="flex items-center justify-center gap-1 mb-6">
                  {[0, 1, 2].map((i) => <Star key={i} size={34} className={i < stars ? "fill-yellow-400 text-yellow-400" : "fill-slate-300 text-slate-300"} />)}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {gameState === "playing" && <button onClick={() => setPaused(false)} className="rounded-2xl bg-blue-600 text-white py-3 font-black active:scale-95 transition">Resume</button>}
                  <button onClick={() => reset(level)} className="rounded-2xl bg-slate-900 text-white py-3 font-black active:scale-95 transition flex items-center justify-center gap-2"><RotateCcw size={20} /> Restart</button>
                  {gameState === "won" && <button onClick={() => reset(level + 1)} className="col-span-2 rounded-2xl bg-green-600 text-white py-3 font-black active:scale-95 transition">Next Level</button>}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
