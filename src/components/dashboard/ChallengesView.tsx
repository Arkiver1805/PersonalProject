"use client";

import React, { useEffect, useState } from "react";
import { Flame, CheckCircle2, Play, Trophy, Sparkles } from "lucide-react";

interface ChallengePrompt {
  id: string;
  title: string;
  badge: string;
  points: number;
  description: string;
  rulesSummary: string;
}

const CHALLENGE_PROMPTS: ChallengePrompt[] = [
  {
    id: "strategy-showdown",
    title: "Strategy-Only Showdown",
    badge: "Mastermind",
    points: 25,
    description:
      "Run a full season where every castaway has 8+ Strategy. Can an ultra-deceptive cast navigate Tribal Council without any physical threats?",
    rulesSummary: "18 Players · Balanced Challenges · Idols Enabled",
  },
  {
    id: "physical-gauntlet",
    title: "Physical Gauntlet",
    badge: "Challenge Beast",
    points: 25,
    description:
      "Stack the cast with high-Physical competitors (7+ PHY) and see who survives when immunity streaks collide.",
    rulesSummary: "16 Players · Physical Challenges · Merge at 10",
  },
  {
    id: "social-butterflies",
    title: "Social Butterflies",
    badge: "Social Architect",
    points: 20,
    description:
      "A season driven by bonds, pre-existing relationships, and jury management—no hidden immunity idols allowed.",
    rulesSummary: "18 Players · Social Challenges · Idols Disabled",
  },
  {
    id: "chaos-island",
    title: "Chaos Island",
    badge: "Chaos Agent",
    points: 30,
    description:
      "3 tribes, early merge, idols active, and unpredictable alliances. Expect blindsides at every Tribal Council.",
    rulesSummary: "18 Players · 3 Tribes · Merge at 12",
  },
  {
    id: "underdog-story",
    title: "Underdog Story",
    badge: "Sole Survivor",
    points: 35,
    description:
      "Start with a small 12-player cast and crown a winner who enters the merge in the minority.",
    rulesSummary: "12 Players · 2 Tribes · Merge at 7",
  },
];

export default function ChallengesView({
  onLaunchSetup,
}: {
  onLaunchSetup: () => void;
}) {
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [filter, setFilter] = useState<"all" | "available" | "completed">("all");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("simvivor_completed_challenges");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCompletedIds(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  function toggleCompleted(id: string) {
    const next = completedIds.includes(id)
      ? completedIds.filter((x) => x !== id)
      : [...completedIds, id];
    setCompletedIds(next);
    try {
      localStorage.setItem("simvivor_completed_challenges", JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  const totalPoints = CHALLENGE_PROMPTS.filter((c) =>
    completedIds.includes(c.id)
  ).reduce((sum, c) => sum + c.points, 0);

  const filtered = CHALLENGE_PROMPTS.filter((c) => {
    const done = completedIds.includes(c.id);
    if (filter === "completed") return done;
    if (filter === "available") return !done;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f2efe9]">
            Challenge ideas
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[#b7c4b6]">
            Browse themed season prompts, track completion badges, and launch setups.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#D49B2A]/40 bg-[#142214]/80 px-3.5 py-2 text-xs">
          <Trophy className="h-4 w-4 text-[#D49B2A]" />
          <span className="text-[#a7b5a6]">Earned:</span>
          <span className="font-bold text-[#D49B2A]">{totalPoints} pts</span>
          <span className="text-[#a7b5a6]">
            ({completedIds.length}/{CHALLENGE_PROMPTS.length})
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {(["all", "available", "completed"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-medium capitalize transition ${filter === tab
              ? "bg-[#C84B22] text-white"
              : "border border-[#4B724D]/40 bg-[#142214]/60 text-[#a7b5a6] hover:text-[#f2efe9]"
              }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((c) => {
          const isDone = completedIds.includes(c.id);
          return (
            <div
              key={c.id}
              className={`torch-glass rounded-2xl p-5 flex flex-col justify-between gap-4 border ${isDone ? "border-[#D49B2A]/50" : "border-[#4B724D]/35"
                }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Flame className="h-4 w-4 text-[#C84B22]" />
                    <h2 className="text-sm font-bold text-[#f2efe9]">
                      {c.title}
                    </h2>
                  </div>
                  <span className="rounded-lg border border-[#D49B2A]/40 bg-[#1c261b]/80 px-2 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
                    +{c.points} pts · {c.badge}
                  </span>
                </div>

                <p className="text-xs text-[#b7c4b6] leading-relaxed">
                  {c.description}
                </p>

                <p className="text-[11px] font-mono text-[#a7b5a6] flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3 text-[#D49B2A]" />
                  {c.rulesSummary}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#4B724D]/25">
                <button
                  type="button"
                  onClick={() => toggleCompleted(c.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${isDone
                    ? "bg-[#4B724D]/30 text-[#D49B2A] border border-[#D49B2A]/40"
                    : "bg-[#142214]/70 text-[#a7b5a6] border border-[#4B724D]/35 hover:text-[#f2efe9]"
                    }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isDone ? "Completed" : "Mark Complete"}
                </button>

                <button
                  type="button"
                  onClick={onLaunchSetup}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#C84B22] hover:bg-[#d9582d] px-3 py-1.5 text-xs font-semibold text-white transition"
                >
                  <Play className="h-3.5 w-3.5" />
                  Launch Setup
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
