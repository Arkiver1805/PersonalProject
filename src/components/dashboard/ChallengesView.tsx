"use client";

import React, { useEffect, useState } from "react";
import { Flame, CheckCircle2, Play, Trophy, Sparkles, Plus, X, Shuffle } from "lucide-react";

interface ChallengePrompt {
  id: string;
  title: string;
  badge: string;
  points: number;
  description: string;
  rulesSummary: string;
}

export const CHALLENGE_PROMPTS: ChallengePrompt[] = [
  {
    id: "strategy-showdown",
    title: "Strategy-Only Showdown",
    badge: "Mastermind",
    points: 25,
    description:
      "Run a full season where every castaway has 8+ Strategy. Can an ultra-deceptive cast navigate Tribal Council without any physical threats?",
    rulesSummary: "18 Players Â· Balanced Challenges Â· Idols Enabled",
  },
  {
    id: "physical-gauntlet",
    title: "Physical Gauntlet",
    badge: "Challenge Beast",
    points: 25,
    description:
      "Stack the cast with high-Physical competitors (7+ PHY) and see who survives when immunity streaks collide.",
    rulesSummary: "16 Players Â· Physical Challenges Â· Merge at 10",
  },
  {
    id: "social-butterflies",
    title: "Social Butterflies",
    badge: "Social Architect",
    points: 20,
    description:
      "A season driven by bonds, pre-existing relationships, and jury managementâ€”no hidden immunity idols allowed.",
    rulesSummary: "18 Players Â· Social Challenges Â· Idols Disabled",
  },
  {
    id: "chaos-island",
    title: "Chaos Island",
    badge: "Chaos Agent",
    points: 30,
    description:
      "3 tribes, early merge, idols active, and unpredictable alliances. Expect blindsides at every Tribal Council.",
    rulesSummary: "18 Players Â· 3 Tribes Â· Merge at 12",
  },
  {
    id: "underdog-story",
    title: "Underdog Story",
    badge: "Sole Survivor",
    points: 35,
    description:
      "Start with a small 12-player cast and crown a winner who enters the merge in the minority.",
    rulesSummary: "12 Players Â· 2 Tribes Â· Merge at 7",
  },
];

export default function ChallengesView({
  onLaunchSetup,
}: {
  onLaunchSetup: () => void;
}) {
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [customChallenges, setCustomChallenges] = useState<ChallengePrompt[]>([]);
  const [filter, setFilter] = useState<"all" | "available" | "completed">("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newBadge, setNewBadge] = useState("");
  const [newPoints, setNewPoints] = useState(25);
  const [newRules, setNewRules] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [addError, setAddError] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("simvivor_completed_challenges");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCompletedIds(parsed);
      }
      const rawCustom = localStorage.getItem("simvivor_custom_challenges");
      if (rawCustom) {
        const parsedCustom = JSON.parse(rawCustom);
        if (Array.isArray(parsedCustom)) setCustomChallenges(parsedCustom);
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

  const allChallenges = [...CHALLENGE_PROMPTS, ...customChallenges];

  function handleRandomizeNewChallenge() {
    const pool = [
      {
        title: "One World",
        badge: "Unified",
        points: 25,
        rulesSummary: "18 Players Â· 2 Tribes Â· Shared Camp",
        description:
          "Both tribes live on the same beach from Day 1. Alliances form across tribal lines before the merge even hits.",
      },
      {
        title: "No Idols, No Mercy",
        badge: "Purist",
        points: 30,
        rulesSummary: "16 Players Â· Idols Disabled Â· Final 2",
        description:
          "Strip away all hidden advantages and twists. Only social capital and challenge wins can save you.",
      },
      {
        title: "Triple Threat",
        badge: "Tri-Force",
        points: 30,
        rulesSummary: "18 Players Â· 3 Tribes Â· Tribe Swaps On",
        description:
          "Three small tribes battle for survival with frequent swaps shaking up every majority.",
      },
      {
        title: "Exile's Reckoning",
        badge: "Survivor",
        points: 35,
        rulesSummary: "20 Players Â· Exile Island Â· Shot in the Dark",
        description:
          "Castaways sent to Exile Island return with secrets, idols, and a chip on their shoulder.",
      },
      {
        title: "Jury's Execution",
        badge: "Judge & Jury",
        points: 35,
        rulesSummary: "18 Players Â· Vote to Eliminate Â· Final 4",
        description:
          "The jury doesn't crown the winnerâ€”they vote to eliminate finalists until only one remains.",
      },
      {
        title: "All-Out Chaos",
        badge: "Wildcard",
        points: 40,
        rulesSummary: "24 Players Â· 3 Tribes Â· All Twists On",
        description:
          "Maximum cast size, idols, Shot in the Dark, Exile Island, and tribe swapsâ€”expect total unpredictability.",
      },
    ];

    const available = pool.filter(
      (idea) =>
        !allChallenges.some(
          (c) => c.title.trim().toLowerCase() === idea.title.toLowerCase()
        )
    );
    const source = available.length > 0 ? available : pool;
    const pick = source[Math.floor(Math.random() * source.length)];

    setNewTitle(pick.title);
    setNewBadge(pick.badge);
    setNewPoints(pick.points);
    setNewRules(pick.rulesSummary);
    setNewDesc(pick.description);
    setAddError("");
  }

  function handleAddChallenge(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = newTitle.trim();
    if (!trimmedTitle) {
      setAddError("Please enter a challenge title.");
      return;
    }
    const isDuplicate = allChallenges.some(
      (c) => c.title.trim().toLowerCase() === trimmedTitle.toLowerCase()
    );
    if (isDuplicate) {
      setAddError("A challenge with this title already exists. Please use a unique title.");
      return;
    }

    const created: ChallengePrompt = {
      id: `custom-${Date.now()}`,
      title: trimmedTitle,
      badge: newBadge.trim() || "Custom",
      points: Math.max(5, Number(newPoints) || 25),
      description:
        newDesc.trim() ||
        "Custom season challenge prompt created by you.",
      rulesSummary: newRules.trim() || "Custom Rules",
    };

    const next = [...customChallenges, created];
    setCustomChallenges(next);
    try {
      localStorage.setItem("simvivor_custom_challenges", JSON.stringify(next));
    } catch {
      // ignore
    }

    setNewTitle("");
    setNewBadge("");
    setNewPoints(25);
    setNewRules("");
    setNewDesc("");
    setAddError("");
    setShowAddModal(false);
  }

  const totalPoints = allChallenges.filter((c) =>
    completedIds.includes(c.id)
  ).reduce((sum, c) => sum + c.points, 0);

  const filtered = allChallenges.filter((c) => {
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
          <p className="mt-0.5 text-xs sm:text-sm text-[#a7b5a6]">
            Browse themed season prompts, track completion badges, and launch setups.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#D49B2A]/40 bg-[#142214]/80 px-3.5 py-2 text-xs">
          <Trophy className="h-4 w-4 text-[#D49B2A]" />
          <span className="text-[#a7b5a6]">Earned:</span>
          <span className="font-bold text-[#D49B2A]">{totalPoints} pts</span>
          <span className="text-[#a7b5a6]">
            ({completedIds.length}/{allChallenges.length})
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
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

        <button
          type="button"
          onClick={() => {
            setAddError("");
            setShowAddModal(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-3.5 py-1.5 text-xs font-semibold text-white transition"
        >
          <Plus className="h-3.5 w-3.5" />
          New Challenge
        </button>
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
                    +{c.points} pts Â· {c.badge}
                  </span>
                </div>

                <p className="text-xs text-[#a7b5a6] leading-relaxed">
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

      {showAddModal && (
        <div
          onClick={() => setShowAddModal(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <form
            onSubmit={handleAddChallenge}
            onClick={(e) => e.stopPropagation()}
            className="torch-glass w-full max-w-md rounded-2xl border border-[#4B724D]/45 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#f2efe9]">
                Confirm New Challenge
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-[#a7b5a6] hover:text-[#f2efe9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {addError && (
              <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {addError}
              </p>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                  Challenge Title *
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => {
                    setNewTitle(e.target.value);
                    setAddError("");
                  }}
                  placeholder="e.g., Blood vs. Water"
                  className="torch-input w-full rounded-lg px-3 py-2 text-xs text-[#f2efe9]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                    Badge Name
                  </label>
                  <input
                    type="text"
                    value={newBadge}
                    onChange={(e) => setNewBadge(e.target.value)}
                    placeholder="e.g., Strategist"
                    className="torch-input w-full rounded-lg px-3 py-2 text-xs text-[#f2efe9]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                    Points
                  </label>
                  <input
                    type="number"
                    min={5}
                    step={5}
                    value={newPoints}
                    onChange={(e) => setNewPoints(Number(e.target.value))}
                    className="torch-input w-full rounded-lg px-3 py-2 text-xs text-[#f2efe9]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                  Rules Summary
                </label>
                <input
                  type="text"
                  value={newRules}
                  onChange={(e) => setNewRules(e.target.value)}
                  placeholder="e.g., 18 Players Â· 2 Tribes Â· Idols Enabled"
                  className="torch-input w-full rounded-lg px-3 py-2 text-xs text-[#f2efe9]"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Describe the challenge prompt..."
                  className="torch-input w-full rounded-lg px-3 py-2 text-xs text-[#f2efe9]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#4B724D]/30">
              <button
                type="button"
                onClick={handleRandomizeNewChallenge}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D49B2A]/45 bg-[#D49B2A]/15 hover:bg-[#D49B2A]/25 px-3.5 py-2 text-xs font-semibold text-[#D49B2A] transition"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Randomize
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-[#4B724D]/45 bg-[#142214]/70 px-4 py-2 text-xs font-semibold text-[#a7b5a6] hover:text-[#f2efe9] transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold text-white transition"
                >
                  Confirm &amp; Add
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
