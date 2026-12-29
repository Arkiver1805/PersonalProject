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

function FlipRiskBar({
  members,
}: {
  members: Array<{ name: string; weight: number }>;
}) {
  const total = members.reduce((s, m) => s + m.weight, 0) || 1;
  const segments = members.map((m, i) => {
    const pct = Math.round((m.weight / total) * 100);
    const widthPct = (m.weight / total) * 100;
    const color = PIE_COLORS[i % PIE_COLORS.length];
    return { ...m, pct, widthPct, color };
  });

  return (
    <div className="space-y-1.5 pt-1">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#a7b5a6]">
        Flip Risk Distribution
      </p>
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-black/40 border border-white/10">
        {segments.map((s) => (
          <div
            key={s.name}
            style={{ width: `${s.widthPct}%`, backgroundColor: s.color }}
            title={`${s.name}: ${s.pct}%`}
            className="h-full transition-all"
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px]">
        {segments.map((s) => (
          <div key={s.name} className="flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: s.color }}
            />
            <span className="text-[#c4cfc3]">{s.name.split(" ")[0]}</span>
            <span className="font-mono font-bold text-[#f2efe9]">{s.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function analyzeAlliance(members: CharacterRecord[], stage = "Pre-Merge") {
  if (members.length < 2) {
    return {
      stability: 0,
      longevity: "Select 2+ members",
      likelyFlipper: "â€”",
      flipReason: "",
      threatLevel: "Low" as "Low" | "Medium" | "High",
      votingPower: "0 / 9 votes â€” Minority",
      strongestPair: "â€”",
      weakestPair: "â€”",
      synergyTag: "Select 2+ members",
    };
  }

  let relSum = 0;
  let pairCount = 0;
  let strongestPair = "â€”";
  let weakestPair = "â€”";
  let bestPairScore = -Infinity;
  let worstPairScore = Infinity;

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
      const score = REL_SCORE[status] ?? 0;
      relSum += score;
      pairCount++;
      if (i < j) {
        const pairLabel = `${members[i].name.split(" ")[0]} â†” ${members[j].name.split(" ")[0]}`;
        if (score > bestPairScore) {
          bestPairScore = score;
          strongestPair = pairLabel;
        }
        if (score < worstPairScore) {
          worstPairScore = score;
          weakestPair = pairLabel;
        }
      }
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

  let longevity = "Volatile (1â€“3 Tribals)";
  if (stability >= 75) {
    longevity = "Rock Solid (7+ Tribals / Endgame)";
  } else if (stability >= 50) {
    longevity = "Moderate (4â€“6 Tribals)";
  }

  // Member most likely to turn: highest (strategy - social)
  const sortedFlip = [...members].sort(
    (a, b) => b.strategy - b.social - (a.strategy - a.social)
  );
  const flipper = sortedFlip[0];
  const likelyFlipper = flipper?.name ?? "â€”";
  const flipReason = !flipper
    ? ""
    : flipper.strategy >= 7
      ? "High strategic threat"
      : flipper.social <= 4
        ? "Low loyalty"
        : "Low chemistry with Founder";

  const avgTotalStats =
    members.reduce((acc, m) => acc + m.physical + m.social + m.strategy, 0) /
    members.length;
  const threatLevel: "Low" | "Medium" | "High" =
    avgTotalStats >= 20 ? "High" : avgTotalStats >= 15 ? "Medium" : "Low";

  const refSize = stage === "Merge" ? 12 : stage === "Final" ? 5 : 9;
  const votingPower = `${members.length} / ${refSize} votes â€” ${
    members.length > refSize / 2 ? "Majority" : "Minority"
  }`;

  const masterminds = members.filter((m) => m.strategy >= 7).length;
  const beasts = members.filter((m) => m.physical >= 7).length;
  const socials = members.filter((m) => m.social >= 7).length;
  const synergyTag =
    masterminds >= 2
      ? "Volatile: Multiple Masterminds"
      : beasts >= 2
        ? "Challenge-Dominant Bloc"
        : socials >= 2
          ? "Social Butterfly Pact"
          : "Balanced Bloc";

  return {
    stability,
    longevity,
    likelyFlipper,
    flipReason,
    threatLevel,
    votingPower,
    strongestPair,
    weakestPair,
    synergyTag,
  };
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
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [longevityDrawerAlliance, setLongevityDrawerAlliance] =
    useState<FormedAlliance | null>(null);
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
        <p className="mt-0.5 text-xs sm:text-sm text-[#a7b5a6]">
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
            <div className="h-1.5 rounded-full bg-[#0d170e] overflow-hidden">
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
                  : "â€”"}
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
                    <div className="rounded-lg bg-[#0d170e]/80 border border-white/10 p-1.5">
                      <p className="text-[9px] uppercase text-[#a7b5a6]">PHY Avg</p>
                      <p className="font-mono text-xs font-bold text-[#D49B2A]">{avgPhy}</p>
                    </div>
                    <div className="rounded-lg bg-[#0d170e]/80 border border-white/10 p-1.5">
                      <p className="text-[9px] uppercase text-[#a7b5a6]">SOC Avg</p>
                      <p className="font-mono text-xs font-bold text-emerald-400">{avgSoc}</p>
                    </div>
                    <div className="rounded-lg bg-[#0d170e]/80 border border-white/10 p-1.5">
                      <p className="text-[9px] uppercase text-[#a7b5a6]">STR Avg</p>
                      <p className="font-mono text-xs font-bold text-[#C84B22]">{avgStr}</p>
                    </div>
                  </div>
                  <div className="space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-[#a7b5a6]">Voting Power:</span>
                      <span className="text-[#f2efe9] font-medium">
                        {analyzeAlliance(selectedMembers, stage).votingPower}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#a7b5a6]">Threat Level:</span>
                      {(() => {
                        const tl = analyzeAlliance(selectedMembers, stage).threatLevel;
                        return (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              tl === "High"
                                ? "bg-[#C84B22]/25 text-[#f28b66] border border-[#C84B22]/50"
                                : tl === "Medium"
                                  ? "bg-[#D49B2A]/20 text-[#D49B2A] border border-[#D49B2A]/40"
                                  : "bg-[#4B724D]/25 text-[#8fb891] border border-[#4B724D]/40"
                            }`}
                          >
                            {tl}
                          </span>
                        );
                      })()}
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a7b5a6]">Likely Flip:</span>
                      <span className="text-[#C84B22] font-medium">
                        {insights.likelyFlipper}
                        {insights.flipReason ? (
                          <span className="text-[10px] text-[#a7b5a6] ml-1">
                            ({insights.flipReason})
                          </span>
                        ) : null}
                      </span>
                    </div>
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
            {alliances.map((a) => {
              const isExpanded = Boolean(expandedIds[a.id]);
              return (
              <div
                key={a.id}
                onClick={() =>
                  setExpandedIds((prev) => ({ ...prev, [a.id]: !prev[a.id] }))
                }
                className="rounded-xl border border-[#4B724D]/45 bg-[#142214]/70 p-4 flex items-start justify-between gap-3 cursor-pointer hover:border-[#D49B2A]/45 transition"
              >
                <div className="space-y-2.5 text-xs flex-1 min-w-0">
                  {/* Collapsed Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <p className="text-sm font-bold text-[#f2efe9] truncate">{a.name}</p>
                      <span className="rounded-full border border-[#4B724D]/50 bg-[#223A21] px-2 py-0.5 text-[10px] font-semibold text-[#8fb891]">
                        {a.stage}
                      </span>
                    </div>
                    <span className="text-[10px] text-[#a7b5a6]">
                      {isExpanded ? "â–² Less" : "â–¼ Details"}
                    </span>
                  </div>

                  {/* Collapsed: Avatars + Thin Stability Bar + Use in Season */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center -space-x-1.5">
                      {a.memberNames.map((name) => {
                        const char = characters.find((c) => c.name === name);
                        const isFlipper = name === a.likelyFlipper;
                        return char?.image_url ? (
                          <img
                            key={name}
                            src={char.image_url}
                            alt={name}
                            title={`${name}${isFlipper ? " (Likely Flip)" : " (Loyal)"}`}
                            className={`h-7 w-7 rounded-full object-cover border-2 bg-[#0d170e] ${
                              isFlipper ? "border-[#C84B22]" : "border-[#6f9c72]"
                            }`}
                          />
                        ) : (
                          <span
                            key={name}
                            title={`${name}${isFlipper ? " (Likely Flip)" : " (Loyal)"}`}
                            className={`h-7 w-7 rounded-full border-2 bg-[#0d170e] flex items-center justify-center text-[9px] font-bold text-[#f2efe9] ${
                              isFlipper ? "border-[#C84B22]" : "border-[#6f9c72]"
                            }`}
                          >
                            {name.slice(0, 2).toUpperCase()}
                          </span>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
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
                      className={`rounded-lg border px-2 py-1 text-[10px] font-semibold transition shrink-0 ${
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

                  {/* Thin Stability Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-[#a7b5a6]">Stability</span>
                      <span className="font-semibold text-[#D49B2A]">{a.stability}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/40">
                      <div
                        className="h-full rounded-full bg-[#D49B2A] transition-all"
                        style={{ width: `${a.stability}%` }}
                      />
                    </div>
                  </div>

                  {isExpanded && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="space-y-3 pt-2.5 border-t border-[#4B724D]/25"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#a7b5a6]">
                        <span>
                          Founder: <strong className="text-[#f2efe9]">{a.founderName}</strong>
                        </span>
                        {(() => {
                          const memChars = a.memberNames
                            .map((n) => characters.find((c) => c.name === n))
                            .filter((c): c is CharacterRecord => Boolean(c));
                          const tag = analyzeAlliance(memChars, a.stage).synergyTag;
                          return (
                            <span className="rounded-full border border-[#D49B2A]/35 bg-[#D49B2A]/10 px-2 py-0.5 text-[10px] font-medium text-[#D49B2A]">
                              {tag}
                            </span>
                          );
                        })()}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {a.memberNames.map((name) => {
                          const activeCount = alliances.filter(
                            (al) =>
                              (al.includeInSeason ?? true) &&
                              al.memberNames.includes(name)
                          ).length;
                          const isDoubleAgent =
                            (a.includeInSeason ?? true) && activeCount > 1;
                          return (
                            <span
                              key={name}
                              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-black/30 px-2 py-0.5 text-[11px] text-[#f2efe9]"
                            >
                              {name}
                              {isDoubleAgent && (
                                <span className="rounded bg-[#C84B22]/25 border border-[#C84B22]/50 px-1 py-0 text-[9px] font-bold text-[#f28b66]">
                                  Double Agent
                                </span>
                              )}
                            </span>
                          );
                        })}
                      </div>
                      {(() => {
                        const memChars = a.memberNames
                          .map((n) => characters.find((c) => c.name === n))
                          .filter((c): c is CharacterRecord => Boolean(c));
                        const cardMetrics = analyzeAlliance(memChars, a.stage);
                        return (
                          <div className="grid grid-cols-2 gap-2 text-[11px]">
                            <div className="rounded-lg border border-white/10 bg-black/25 p-2">
                              <p className="text-[9px] uppercase text-[#a7b5a6]">Stability</p>
                              <p className="font-semibold text-[#D49B2A]">
                                {a.stability}% Â· {a.longevity}
                              </p>
                            </div>
                            <div className="rounded-lg border border-white/10 bg-black/25 p-2">
                              <p className="text-[9px] uppercase text-[#a7b5a6]">Likely Flip</p>
                              <p className="font-semibold text-[#C84B22] truncate">
                                {a.likelyFlipper}
                              </p>
                              {cardMetrics.flipReason && (
                                <p className="text-[9px] text-[#a7b5a6] truncate">
                                  {cardMetrics.flipReason}
                                </p>
                              )}
                            </div>
                            <div className="rounded-lg border border-white/10 bg-black/25 p-2">
                              <p className="text-[9px] uppercase text-[#a7b5a6]">Voting Power</p>
                              <p className="font-semibold text-[#f2efe9]">
                                {cardMetrics.votingPower}
                              </p>
                            </div>
                            <div className="rounded-lg border border-white/10 bg-black/25 p-2 flex items-center justify-between">
                              <div>
                                <p className="text-[9px] uppercase text-[#a7b5a6]">Threat Level</p>
                                <span
                                  className={`inline-block mt-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    cardMetrics.threatLevel === "High"
                                      ? "bg-[#C84B22]/25 text-[#f28b66] border border-[#C84B22]/50"
                                      : cardMetrics.threatLevel === "Medium"
                                        ? "bg-[#D49B2A]/20 text-[#D49B2A] border border-[#D49B2A]/40"
                                        : "bg-[#4B724D]/25 text-[#8fb891] border border-[#4B724D]/40"
                                  }`}
                                >
                                  {cardMetrics.threatLevel}
                                </span>
                              </div>
                            </div>
                            <div className="col-span-2 rounded-lg border border-white/10 bg-black/25 p-2 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-3">
                                <span>
                                  <span className="text-[9px] uppercase text-[#a7b5a6] mr-1">Strongest:</span>
                                  <strong className="text-emerald-300">{cardMetrics.strongestPair}</strong>
                                </span>
                                <span>
                                  <span className="text-[9px] uppercase text-[#a7b5a6] mr-1">Weakest:</span>
                                  <strong className="text-[#C84B22]">{cardMetrics.weakestPair}</strong>
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  window.dispatchEvent(
                                    new CustomEvent("simvivor:navigate", {
                                      detail: "relationships",
                                    })
                                  );
                                }}
                                className="text-[10px] font-semibold text-[#D49B2A] hover:underline"
                              >
                                View in Relationships â†’
                              </button>
                            </div>
                          </div>
                        );
                      })()}
                      <FlipRiskBar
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
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setLongevityDrawerAlliance(a)}
                          className="rounded-lg border border-[#D49B2A]/50 bg-[#D49B2A]/15 hover:bg-[#D49B2A]/25 px-3 py-1.5 text-[11px] font-semibold text-[#f2ca68] transition"
                        >
                          Simulate Longevity
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPendingDeleteAlliance({ id: a.id, name: a.name });
                  }}
                  title="Disband Alliance"
                  className="rounded-lg p-1.5 text-[#a7b5a6] hover:text-[#C84B22] transition shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              );
            })}
          </div>
        )}
      </div>
      </div>

      {/* Simulate Longevity Slide-Over Drawer */}
      {longevityDrawerAlliance && (() => {
        const al = longevityDrawerAlliance;
        const base = al.stability;
        const stages = [
          { label: "TC 1", pct: Math.min(99, Math.round(base + (100 - base) * 0.45)) },
          { label: "Swap", pct: Math.max(15, Math.round(base * 0.88)) },
          { label: "Merge", pct: Math.max(10, Math.round(base * 0.72)) },
          { label: "Final 7", pct: Math.max(8, Math.round(base * 0.54)) },
          { label: "Final 3", pct: Math.max(5, Math.round(base * 0.36)) },
        ];
        const breakingStage =
          stages.find((s) => s.pct < 50)?.label ?? "Final 3 (Endgame)";
        const w = 360;
        const h = 150;
        const padX = 28;
        const padY = 20;
        const pts = stages.map((s, idx) => {
          const x = padX + (idx / (stages.length - 1)) * (w - padX * 2);
          const y = h - padY - (s.pct / 100) * (h - padY * 2);
          return { ...s, x, y };
        });
        const polyline = pts.map((p) => `${p.x},${p.y}`).join(" ");
        const areaPath = `M ${pts[0].x},${h - padY} L ${pts.map((p) => `${p.x},${p.y}`).join(" L ")} L ${pts[pts.length - 1].x},${h - padY} Z`;

        return (
          <div
            onClick={() => setLongevityDrawerAlliance(null)}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[90vh] rounded-2xl bg-[#0d170e] border border-[#4B724D]/45 p-6 flex flex-col justify-between overflow-y-auto shadow-2xl"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3 border-b border-[#4B724D]/30 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-[#f2efe9]">
                        {al.name}
                      </h2>
                      <span className="rounded-full border border-[#4B724D]/50 bg-[#223A21] px-2.5 py-0.5 text-[10px] font-semibold text-[#8fb891]">
                        {al.stage}
                      </span>
                    </div>
                    <p className="text-xs text-[#a7b5a6] mt-0.5">
                      Longevity Simulation Â· {al.stability}% Stability
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLongevityDrawerAlliance(null)}
                    className="rounded-lg border border-[#4B724D]/40 bg-[#142214] px-2.5 py-1 text-xs text-[#a7b5a6] hover:text-[#f2efe9]"
                  >
                    Close
                  </button>
                </div>

                {/* Survival Probability Line Chart */}
                <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/70 p-4 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#f2efe9]">
                    Survival Probability (0%â€“100%)
                  </p>
                  <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-40 overflow-visible">
                    {[0, 50, 100].map((v) => {
                      const y = h - padY - (v / 100) * (h - padY * 2);
                      return (
                        <g key={v}>
                          <line
                            x1={padX}
                            y1={y}
                            x2={w - padX}
                            y2={y}
                            stroke="rgba(75,114,77,0.25)"
                            strokeDasharray="3 3"
                          />
                          <text
                            x={4}
                            y={y + 3}
                            fill="#a7b5a6"
                            fontSize="9"
                          >
                            {v}%
                          </text>
                        </g>
                      );
                    })}
                    <path d={areaPath} fill="rgba(200, 75, 34, 0.18)" />
                    <polyline
                      fill="none"
                      stroke="#C84B22"
                      strokeWidth="2.5"
                      points={polyline}
                    />
                    {pts.map((p) => (
                      <g key={p.label}>
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r="4"
                          fill="#D49B2A"
                          stroke="#0d170e"
                          strokeWidth="1.5"
                        />
                        <text
                          x={p.x}
                          y={p.y - 8}
                          textAnchor="middle"
                          fill="#f2efe9"
                          fontSize="9"
                          fontWeight="bold"
                        >
                          {p.pct}%
                        </text>
                        <text
                          x={p.x}
                          y={h - 4}
                          textAnchor="middle"
                          fill="#a7b5a6"
                          fontSize="9"
                        >
                          {p.label}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>

                {/* Scenario Summary */}
                <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/70 p-4 space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#D49B2A]">
                    Scenario Summary
                  </p>
                  <ul className="space-y-2 text-xs text-[#d4dfd3] list-disc pl-4">
                    <li>
                      <strong className="text-[#f2efe9]">Likely Breaking Point:</strong>{" "}
                      {breakingStage} â€” survival odds dip below 50% as cross-tribe dynamics intensify.
                    </li>
                    <li>
                      <strong className="text-[#f2efe9]">First to Flip:</strong>{" "}
                      <span className="text-[#C84B22] font-semibold">{al.likelyFlipper}</span>{" "}
                      is the most likely to defect first if targeted or offered a better deal.
                    </li>
                    <li>
                      <strong className="text-[#f2efe9]">Overall Outlook:</strong>{" "}
                      {al.longevity}.
                    </li>
                  </ul>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setLongevityDrawerAlliance(null)}
                className="w-full rounded-xl bg-[#C84B22] hover:bg-[#d9562b] py-2.5 text-xs font-bold uppercase tracking-wider text-white transition mt-4"
              >
                Done
              </button>
            </div>
          </div>
        );
      })()}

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
                      PHY {c.physical}/10 Â· SOC {c.social}/10 Â· STR{" "}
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
            <p className="text-xs text-[#a7b5a6]">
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
                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#a7b5a6] hover:text-white"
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
            <p className="text-xs text-[#a7b5a6]">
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
                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#a7b5a6] hover:text-white"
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
