"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search, ArrowRight, Check, Trash2 } from "lucide-react";
import type { CharacterRecord } from "./CharactersView";

interface FormedAlliance {
  id: string;
  name: string;
  type: string;
  founderName: string;
  stage: string;
  memberNames: string[];
  memberIds?: string[];
  includeInSeason?: boolean;
  simResult?: { roundsLasted: number; events: string[] };
  stability: number;
  longevity: string;
  likelyFlipper: string;
}

const REL_SCORE: Record<string, number> = {
  "ride-or-die": 25,
  "secret-alliance": 20,
  "close-ally": 18,
  showmance: 18,
  "voting-bloc": 14,
  "mentor-protege": 14,
  friend: 12,
  neutral: 0,
  uneasy: -15,
  target: -25,
  rival: -30,
  "arch-nemesis": -40,
};

const PIE_COLORS = [
  "#D49B2A",
  "#C84B22",
  "#38BDF8",
  "#34D399",
  "#A78BFA",
  "#F472B6",
];

function FlipRiskPieChart({
  members,
}: {
  members: Array<{ name: string; weight: number }>;
}) {
  const total = members.reduce((s, m) => s + m.weight, 0) || 1;
  let acc = 0;
  const segments = members.map((m, i) => {
    const pct = Math.round((m.weight / total) * 100);
    const start = acc;
    acc += (m.weight / total) * 360;
    const color = PIE_COLORS[i % PIE_COLORS.length];
    return { ...m, pct, start, end: acc, color };
  });
  const gradient = segments
    .map((s) => `${s.color} ${s.start.toFixed(1)}deg ${s.end.toFixed(1)}deg`)
    .join(", ");

  return (
    <div className="flex items-center gap-3 pt-1">
      <div
        className="h-14 w-14 rounded-full shrink-0 border border-white/15 relative"
        style={{ background: `conic-gradient(${gradient})` }}
      >
        <div className="absolute inset-2.5 rounded-full bg-[#142214]" />
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px] min-w-0">
        {segments.map((s) => (
          <div key={s.name} className="flex items-center gap-1.5 truncate">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: s.color }}
            />
            <span className="text-[#c4cfc3] truncate">{s.name.split(" ")[0]}</span>
            <span className="font-mono font-bold text-[#f2efe9]">{s.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function analyzeAlliance(members: CharacterRecord[]) {
  if (members.length < 2) {
    return {
      stability: 0,
      longevity: "Select 2+ members",
      likelyFlipper: "—",
    };
  }

  let relSum = 0;
  let pairCount = 0;
  for (let i = 0; i < members.length; i++) {
    let rels: Record<string, string> = {};
    try {
      rels = JSON.parse(members[i].relationships || "{}");
    } catch {
      rels = {};
    }
    for (let j = 0; j < members.length; j++) {
      if (i === j) continue;
      const status = rels[members[j].id] ?? "neutral";
      relSum += REL_SCORE[status] ?? 0;
      pairCount++;
    }
  }

  const avgRel = pairCount > 0 ? relSum / pairCount : 0;
  const avgSocial =
    members.reduce((acc, m) => acc + m.social, 0) / members.length;
  const avgStrategy =
    members.reduce((acc, m) => acc + m.strategy, 0) / members.length;

  // Higher social + positive bonds = more stable; high strategy = more likely to flip
  const rawStability =
    55 + avgRel + (avgSocial - 5) * 3 - (avgStrategy - 5) * 2.5;
  const stability = Math.max(10, Math.min(98, Math.round(rawStability)));

  let longevity = "Volatile (1–3 Tribals)";
  if (stability >= 75) {
    longevity = "Rock Solid (7+ Tribals / Endgame)";
  } else if (stability >= 50) {
    longevity = "Moderate (4–6 Tribals)";
  }

  // Member most likely to turn: highest (strategy - social)
  const sortedFlip = [...members].sort(
    (a, b) => b.strategy - b.social - (a.strategy - a.social)
  );
  const likelyFlipper = sortedFlip[0]?.name ?? "—";

  return { stability, longevity, likelyFlipper };
}

export default function AlliancesView({ simScope }: { simScope?: string }) {
  const alliancesKey = simScope
    ? `simvivor_alliances_${simScope}`
    : "simvivor_alliances";
  const [characters, setCharacters] = useState<CharacterRecord[]>([]);
  const [castGroups, setCastGroups] = useState<
    Array<{ id: string; name: string; memberIds: string[] }>
  >([]);
  const [selectedCastGroupId, setSelectedCastGroupId] = useState<string>("all");
  const [allianceName, setAllianceName] = useState("");
  const [allianceType, setAllianceType] = useState("Alliance");
  const [founderId, setFounderId] = useState("");
  const [stage, setStage] = useState("Pre-Merge");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [alliances, setAlliances] = useState<FormedAlliance[]>([]);
  const [pendingDeleteAlliance, setPendingDeleteAlliance] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [pendingFormAlliance, setPendingFormAlliance] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(alliancesKey);
      if (saved) setAlliances(JSON.parse(saved));
      const savedGroups = localStorage.getItem("simvivor_cast_groups");
      if (savedGroups) setCastGroups(JSON.parse(savedGroups));
    } catch {
      // ignore
    }

    fetch("/api/characters")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.characters)) {
          setCharacters(data.characters);
          if (data.characters.length > 0) {
            setFounderId(data.characters[0].id);
          }
        }
      })
      .catch(() => {});
  }, []);

  function toggleMember(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 6) return prev;
      return [...prev, id];
    });
  }

  const selectedMembers = useMemo(
    () => characters.filter((c) => selectedIds.includes(c.id)),
    [characters, selectedIds]
  );

  const insights = useMemo(
    () => analyzeAlliance(selectedMembers),
    [selectedMembers]
  );

  function handleFormAlliance() {
    if (selectedMembers.length < 2) return;
    const founder =
      characters.find((c) => c.id === founderId) ?? selectedMembers[0];
    const newAlliance: FormedAlliance = {
      id: crypto.randomUUID(),
      name: allianceName.trim() || `Alliance #${alliances.length + 1}`,
      type: allianceType,
      founderName: founder.name,
      stage,
      memberNames: selectedMembers.map((m) => m.name),
      memberIds: selectedIds,
      includeInSeason: true,
      stability: insights.stability,
      longevity: insights.longevity,
      likelyFlipper: insights.likelyFlipper,
    };

    const next = [newAlliance, ...alliances];
    setAlliances(next);
    try {
      localStorage.setItem(alliancesKey, JSON.stringify(next));
    } catch {
      // ignore
    }
    setAllianceName("");
    setSelectedIds([]);
  }

  function handleDeleteAlliance(id: string) {
    const next = alliances.filter((a) => a.id !== id);
    setAlliances(next);
    try {
      localStorage.setItem(alliancesKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  const activeGroup = castGroups.find((g) => g.id === selectedCastGroupId);
  const filteredChars = characters.filter((c) => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase());
    const matchesGroup =
      !activeGroup || activeGroup.memberIds.includes(c.id);
    return matchesSearch && matchesGroup;
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe9]">
          Alliance Maker
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm text-[#b7c4b6]">
          Search, select, and group contestants to simulate secret alliances,
          voting blocs, and strategic partnerships.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: Config + Live Insights */}
        <div className="xl:col-span-4 torch-glass rounded-2xl p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#c4cfc3] mb-1.5">
              Alliance Name
            </label>
            <input
              type="text"
              value={allianceName}
              onChange={(e) => setAllianceName(e.target.value)}
              placeholder="e.g., Final Three"
              className="torch-input w-full rounded-xl px-3.5 py-2 text-xs text-[#f2efe9]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#c4cfc3] mb-1.5">
              Founder
            </label>
            <select
              value={
                selectedIds.includes(founderId)
                  ? founderId
                  : selectedMembers[0]?.id ?? ""
              }
              disabled={selectedMembers.length === 0}
              onChange={(e) => setFounderId(e.target.value)}
              className="torch-input w-full rounded-xl px-3.5 py-2 text-xs text-[#f2efe9] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {selectedMembers.length === 0 ? (
                <option value="">Select alliance members first...</option>
              ) : (
                selectedMembers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#c4cfc3] mb-1.5">
              Stage of the Game
            </label>
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              className="torch-input w-full rounded-xl px-3.5 py-2 text-xs text-[#f2efe9]"
            >
              <option value="Pre-Merge">Pre-Merge</option>
              <option value="Post-Merge">Post-Merge</option>
            </select>
          </div>

          {/* Live Alliance Insights */}
          <div className="rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 p-4 space-y-2 text-xs">
            <p className="font-bold text-[#f2efe9]">Live Alliance Insights</p>
            <div className="flex justify-between text-[#a7b5a6]">
              <span>Members:</span>
              <span className="text-[#f2efe9] font-semibold">
                {selectedMembers.length} / 6
              </span>
            </div>
            <div className="flex justify-between text-[#a7b5a6]">
              <span>Stability Score:</span>
              <span className="text-[#D49B2A] font-semibold">
                {insights.stability}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#0a120a] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#D49B2A] transition-all"
                style={{ width: `${insights.stability}%` }}
              />
            </div>
            <div className="flex justify-between text-[#a7b5a6] pt-1">
              <span>Expected Longevity:</span>
              <span className="text-[#f2efe9] font-medium text-right">
                {insights.longevity}
              </span>
            </div>
            <div className="flex justify-between text-[#a7b5a6]">
              <span>Most Likely to Flip:</span>
              <span className="text-[#C84B22] font-semibold">
                {insights.likelyFlipper}
              </span>
            </div>
            <div className="flex justify-between text-[#a7b5a6]">
              <span>Alliance Glue:</span>
              <span className="text-emerald-400 font-semibold">
                {selectedMembers.length >= 2
                  ? [...selectedMembers].sort(
                      (a, b) =>
                        b.social - b.strategy * 0.3 - (a.social - a.strategy * 0.3)
                    )[0].name
                  : "—"}
              </span>
            </div>
            {selectedMembers.length >= 2 && (() => {
              const avgPhy = (
                selectedMembers.reduce((s, m) => s + m.physical, 0) /
                selectedMembers.length
              ).toFixed(1);
              const avgSoc = (
                selectedMembers.reduce((s, m) => s + m.social, 0) /
                selectedMembers.length
              ).toFixed(1);
              const avgStr = (
                selectedMembers.reduce((s, m) => s + m.strategy, 0) /
                selectedMembers.length
              ).toFixed(1);
              const topPhy = [...selectedMembers].sort(
                (a, b) => b.physical - a.physical
              )[0];
              const topSoc = [...selectedMembers].sort(
                (a, b) => b.social - a.social
              )[0];
              const topStr = [...selectedMembers].sort(
                (a, b) => b.strategy - a.strategy
              )[0];
              return (
                <div className="pt-2 mt-2 border-t border-[#4B724D]/30 space-y-2">
                  <div className="grid grid-cols-3 gap-1.5 text-center">
                    <div className="rounded-lg bg-[#0a120a]/80 border border-white/10 p-1.5">
                      <p className="text-[9px] uppercase text-[#a7b5a6]">PHY Avg</p>
                      <p className="font-mono text-xs font-bold text-[#D49B2A]">{avgPhy}</p>
                    </div>
                    <div className="rounded-lg bg-[#0a120a]/80 border border-white/10 p-1.5">
                      <p className="text-[9px] uppercase text-[#a7b5a6]">SOC Avg</p>
                      <p className="font-mono text-xs font-bold text-emerald-400">{avgSoc}</p>
                    </div>
                    <div className="rounded-lg bg-[#0a120a]/80 border border-white/10 p-1.5">
                      <p className="text-[9px] uppercase text-[#a7b5a6]">STR Avg</p>
                      <p className="font-mono text-xs font-bold text-[#C84B22]">{avgStr}</p>
                    </div>
                  </div>
                  <div className="space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-[#a7b5a6]">Physical Beast:</span>
                      <span className="text-[#f2efe9] font-medium">
                        {topPhy.name} ({topPhy.physical}/10)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a7b5a6]">Social Butterfly:</span>
                      <span className="text-[#f2efe9] font-medium">
                        {topSoc.name} ({topSoc.social}/10)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a7b5a6]">Mastermind:</span>
                      <span className="text-[#f2efe9] font-medium">
                        {topStr.name} ({topStr.strategy}/10)
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          <button
            type="button"
            disabled={selectedMembers.length < 2}
            onClick={() => {
              if (selectedMembers.length >= 2) setPendingFormAlliance(true);
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-3 text-xs font-bold uppercase tracking-wider text-white transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Form Alliance
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Right: Current Alliances */}
        <div className="xl:col-span-8 w-full h-full min-h-[420px] torch-glass rounded-2xl p-5 space-y-3 flex flex-col">
        <p className="text-sm font-bold text-[#f2efe9]">
          Current Alliances ({alliances.length})
        </p>
        {alliances.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#4B724D]/40 py-14 text-center text-xs text-[#a7b5a6]">
            No alliances formed yet. Select 2+ castaways below and click &ldquo;Form Alliance&rdquo; to simulate one.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {alliances.map((a) => (
              <div
                key={a.id}
                className="rounded-xl border border-[#4B724D]/45 bg-[#142214]/70 p-5 flex items-start justify-between gap-3"
              >
                <div className="space-y-3 text-xs flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#4B724D]/25 pb-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-[#f2efe9]">{a.name}</p>
                      <span className="rounded-full border border-[#4B724D]/50 bg-[#223A21] px-2.5 py-0.5 text-[10px] font-semibold text-[#8fb891]">
                        {a.stage}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#a7b5a6]">
                      Founder: <strong className="text-[#f2efe9]">{a.founderName}</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {a.memberNames.map((name) => (
                      <span
                        key={name}
                        className="rounded-lg border border-white/10 bg-black/30 px-2 py-0.5 text-[11px] text-[#f2efe9]"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-lg border border-white/10 bg-black/25 p-2">
                      <p className="text-[9px] uppercase text-[#a7b5a6]">Stability</p>
                      <p className="font-semibold text-[#D49B2A]">
                        {a.stability}% · {a.longevity}
                      </p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-black/25 p-2">
                      <p className="text-[9px] uppercase text-[#a7b5a6]">Likely Flip</p>
                      <p className="font-semibold text-[#C84B22] truncate">
                        {a.likelyFlipper}
                      </p>
                    </div>
                  </div>
                  <FlipRiskPieChart
                    members={a.memberNames.map((name) => {
                      const char = characters.find((c) => c.name === name);
                      const weight = char
                        ? Math.max(1, char.strategy - char.social + 10)
                        : name === a.likelyFlipper
                          ? 14
                          : 8;
                      return { name, weight };
                    })}
                  />
                  <div className="flex flex-wrap items-center gap-2 pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const events: string[] = [];
                        let intact = true;
                        let round = 0;
                        const flipChanceBase = Math.max(
                          0.08,
                          (100 - a.stability) / 100
                        );
                        while (intact && round < 12) {
                          round++;
                          const roll = Math.random();
                          if (roll < flipChanceBase * (0.6 + round * 0.12)) {
                            intact = false;
                            events.push(
                              `Tribal ${round}: ${a.likelyFlipper} flips — "${a.name}" crumbles!`
                            );
                          } else {
                            const memChars = a.memberNames
                              .map((n) => characters.find((c) => c.name === n))
                              .filter(Boolean);
                            let relNote = "";
                            if (memChars.length >= 2) {
                              const c1 = memChars[round % memChars.length]!;
                              const c2 = memChars[(round + 1) % memChars.length]!;
                              let relObj: Record<string, string> = {};
                              if (typeof c1.relationships === "string") {
                                try {
                                  relObj = JSON.parse(c1.relationships) || {};
                                } catch {
                                  relObj = {};
                                }
                              } else if (c1.relationships && typeof c1.relationships === "object") {
                                relObj = c1.relationships as Record<string, string>;
                              }
                              const rawRel = relObj[c2.id];
                              if (rawRel && rawRel.toLowerCase() !== "neutral") {
                                const fmt = rawRel
                                  .replace(/-/g, " ")
                                  .replace(/\b\w/g, (ch) => ch.toUpperCase());
                                relNote = ` (${c1.name.split(" ")[0]} & ${c2.name.split(" ")[0]}: ${fmt})`;
                              }
                            }
                            events.push(
                              `Tribal ${round}: "${a.name}" holds together${relNote} and votes as a bloc.`
                            );
                          }
                        }
                        if (intact) {
                          events.push(
                            `Endgame: "${a.name}" survived all 12 Tribals intact!`
                          );
                        }
                        setAlliances((prev) => {
                          const next = prev.map((item) =>
                            item.id === a.id
                              ? {
                                  ...item,
                                  simResult: { roundsLasted: round, events },
                                }
                              : item
                          );
                          localStorage.setItem(
                            "simvivor_alliances",
                            JSON.stringify(next)
                          );
                          return next;
                        });
                      }}
                      className="rounded-lg border border-[#D49B2A]/50 bg-[#D49B2A]/15 hover:bg-[#D49B2A]/25 px-2.5 py-1 text-[11px] font-semibold text-[#f2ca68] transition"
                    >
                      Simulate Longevity
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAlliances((prev) => {
                          const next = prev.map((item) =>
                            item.id === a.id
                              ? {
                                  ...item,
                                  includeInSeason: !(
                                    item.includeInSeason ?? true
                                  ),
                                }
                              : item
                          );
                          localStorage.setItem(
                            "simvivor_alliances",
                            JSON.stringify(next)
                          );
                          return next;
                        });
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                        (a.includeInSeason ?? true)
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : "border-white/15 bg-white/5 text-[#a7b5a6]"
                      }`}
                    >
                      {(a.includeInSeason ?? true)
                        ? "Use in Season: ON"
                        : "Use in Season: OFF"}
                    </button>
                  </div>
                  {a.simResult && (
                    <div className="mt-2 rounded-lg border border-[#4B724D]/35 bg-[#0d170e]/70 p-2.5 space-y-1">
                      <p className="text-[11px] font-bold text-[#f2efe9]">
                        Lasted {a.simResult.roundsLasted} Tribal
                        {a.simResult.roundsLasted === 1 ? "" : "s"}
                      </p>
                      <ul className="space-y-0.5 text-[10px] text-[#c4cfc3] max-h-28 overflow-y-auto">
                        {a.simResult.events.map((ev, idx) => (
                          <li key={idx}>{ev}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPendingDeleteAlliance({ id: a.id, name: a.name })
                  }
                  title="Disband Alliance"
                  className="rounded-lg p-1.5 text-[#a7b5a6] hover:text-[#C84B22] transition"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      </div>

        {/* Right: Select Alliance Members */}
        <div className="xl:col-span-8 torch-glass rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-bold text-[#f2efe9]">
              Select Alliance Members ({selectedMembers.length} / 6)
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {castGroups.length > 0 && (
                <select
                  value={selectedCastGroupId}
                  onChange={(e) => setSelectedCastGroupId(e.target.value)}
                  className="torch-input rounded-xl px-3 py-1.5 text-xs text-[#f2efe9]"
                >
                  <option value="all">All Cast Groups</option>
                  {castGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.memberIds.length})
                    </option>
                  ))}
                </select>
              )}
              <div className="relative w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#7c8e7b]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search contestants..."
                className="torch-input w-full rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#f2efe9]"
              />
              </div>
            </div>
          </div>

          {filteredChars.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#4B724D]/40 py-14 text-center text-xs text-[#a7b5a6]">
              No castaways available. Create characters first to form alliances.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {filteredChars.map((c) => {
                const isSelected = selectedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleMember(c.id)}
                    className={`text-left rounded-xl border p-3 space-y-2 transition ${
                      isSelected
                        ? "border-[#D49B2A] bg-[#223A21]/80"
                        : "border-[#4B724D]/40 bg-[#142214]/70 hover:border-[#D49B2A]/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0d170e] border border-[#D49B2A]/40 overflow-hidden text-xs font-bold text-[#D49B2A]">
                          {c.image_url ? (
                            <img
                              src={c.image_url}
                              alt={c.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            c.name[0]?.toUpperCase()
                          )}
                        </div>
                        <span className="text-xs font-bold text-[#f2efe9] truncate">
                          {c.name}
                        </span>
                      </div>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 rounded bg-[#C84B22] px-1.5 py-0.5 text-[9px] font-bold text-white shrink-0">
                          <Check className="h-2.5 w-2.5" /> Selected
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] font-mono text-[#a7b5a6]">
                      PHY {c.physical}/10 · SOC {c.social}/10 · STR{" "}
                      {c.strategy}/10
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      {pendingFormAlliance && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setPendingFormAlliance(false)}
        >
          <div
            className="torch-glass w-full max-w-sm rounded-2xl border border-[#4B724D]/40 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-[#f2efe9]">
              Form Alliance?
            </h3>
            <p className="text-xs text-[#b7c4b6]">
              Create{" "}
              <strong className="text-[#f2efe9]">
                {allianceName.trim() || `Alliance #${alliances.length + 1}`}
              </strong>{" "}
              ({stage}) with {selectedMembers.length} members?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingFormAlliance(false)}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#b7c4b6] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handleFormAlliance();
                  setPendingFormAlliance(false);
                }}
                className="rounded-lg bg-[#C84B22] hover:bg-[#d9562b] px-3 py-1.5 text-xs font-bold text-white"
              >
                Form Alliance
              </button>
            </div>
          </div>
        </div>
      )}
      {pendingDeleteAlliance && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setPendingDeleteAlliance(null)}
        >
          <div
            className="torch-glass w-full max-w-sm rounded-2xl border border-[#4B724D]/40 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-[#f2efe9]">
              Delete Alliance?
            </h3>
            <p className="text-xs text-[#b7c4b6]">
              Are you sure you want to delete{" "}
              <strong className="text-[#f2efe9]">
                {pendingDeleteAlliance.name}
              </strong>
              ? This cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteAlliance(null)}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#b7c4b6] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handleDeleteAlliance(pendingDeleteAlliance.id);
                  setPendingDeleteAlliance(null);
                }}
                className="rounded-lg bg-[#C84B22] hover:bg-[#d9562b] px-3 py-1.5 text-xs font-bold text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
