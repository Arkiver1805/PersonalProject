"use client";

import React, { useEffect, useState } from "react";
import { Flag, Plus, Trash2, Sparkles, Users } from "lucide-react";
import type { CharacterRecord } from "./CharactersView";

interface TribePreset {
  id: string;
  name: string;
  color: string;
  advantage: string;
  memberIds?: string[];
}

const DEFAULT_ARCHETYPES = [
  { name: "Physical Threat", bias: "High-strength competitor who dominates physical challenges and draws early merge targets.", tag: "PHY 8+" },
  { name: "Social Mastermind", bias: "Controls the social web, gathers information, and steers votes through relationships.", tag: "SOC 8+" },
  { name: "Strategic Threat", bias: "Known for sharp reads, vote splits, and orchestrating blindsides.", tag: "STR 8+" },
  { name: "Challenge Beast", bias: "Wins individual immunity streaks to survive even when on the bottom.", tag: "PHY 8+" },
  { name: "All-Rounder", bias: "Balanced across physical, social, and strategic play with no glaring weaknesses.", tag: "Balanced" },
  { name: "Underdog", bias: "Lays low pre-merge and rallies minority votes post-merge.", tag: "Low Threat" },
  { name: "Villain", bias: "Flips on alliances, hoards advantages, and plays aggressively.", tag: "High Threat" },
  { name: "Hero", bias: "Plays loyally, earns jury respect, and avoids unnecessary betrayals.", tag: "Loyal" },
  { name: "Chaos Agent", bias: "Creates unpredictable votes and forces tiebreakers.", tag: "Wildcard" },
  { name: "Survivalist", bias: "Thrives in harsh camp conditions and outlasts physically draining twists.", tag: "Endurance" },
  { name: "Social Butterfly", bias: "Builds cross-tribe bonds and excels at Final Tribal jury management.", tag: "SOC 8+" },
  { name: "Silent Assassin", bias: "Operates under the radar and strikes decisively at key Tribal Councils.", tag: "UTR" },
  { name: "Loyal Ally", bias: "Sticks with core alliance members and rarely flips without provocation.", tag: "Alliance" },
  { name: "Mastermind", bias: "Prioritizes blindsides, voting blocs, and optimal idol timing.", tag: "STR 9+" },
  { name: "Provider", bias: "Keeps camp morale high and earns early-game protection from tribe mates.", tag: "Camp" },
  { name: "Wildcard", bias: "Swings between voting blocs and keeps every Tribal Council uncertain.", tag: "Unpredictable" },
];

export default function TribesArchetypesView() {
  const [presets, setPresets] = useState<TribePreset[]>([]);
  const [characters, setCharacters] = useState<CharacterRecord[]>([]);
  const [castGroups, setCastGroups] = useState<
    { id: string; name: string; memberIds: string[] }[]
  >([]);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [genderFilter, setGenderFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState<"az" | "za">("az");
  const [showSelectedOnly, setShowSelectedOnly] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#C84B22");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("simvivor_tribe_presets");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setPresets(parsed);
      }
      const grpRaw = localStorage.getItem("simvivor_cast_groups");
      if (grpRaw) {
        const parsed = JSON.parse(grpRaw);
        if (Array.isArray(parsed)) setCastGroups(parsed);
      }
    } catch {
      // ignore
    }

    fetch("/api/characters")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.characters)) setCharacters(data.characters);
      })
      .catch(() => {});
  }, []);

  function savePresets(next: TribePreset[]) {
    setPresets(next);
    try {
      localStorage.setItem("simvivor_tribe_presets", JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    savePresets([
      ...presets,
      {
        id: `tribe-${Date.now()}`,
        name: name.trim(),
        color,
        advantage: "Standard Camp",
        memberIds: selectedMemberIds,
      },
    ]);
    setName("");
    setSelectedMemberIds([]);
    setMemberSearch("");
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f2efe9]">
          Tribes &amp; Archetypes
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm text-[#a7b5a6]">
          Build reusable tribe presets and review character archetypes that drive AI decisions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:h-[620px]">
        <div className="lg:col-span-6 torch-glass rounded-2xl p-5 flex flex-col gap-4 h-full min-h-0">
          <p className="text-xs font-bold uppercase tracking-wider text-[#f2efe9] flex items-center gap-2">
            <Flag className="h-3.5 w-3.5 text-[#D49B2A]" />
            Reusable Tribe Presets
          </p>

          <form onSubmit={handleAdd} className="flex items-center gap-2">
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-8 w-8 rounded-lg border border-[#4B724D]/40 bg-transparent cursor-pointer shrink-0"
              title="Tribe Buff Color"
            />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tribe name (e.g., Tagi)"
              className="torch-input rounded-lg px-3 py-1.5 text-xs text-[#f2efe9] flex-1 min-w-0"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-[#C84B22] hover:bg-[#d9582d] px-3.5 py-1.5 text-xs font-semibold text-white shrink-0 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>

          {characters.length > 0 && (
            <div className="flex flex-col gap-2 flex-1 min-h-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] text-[#a7b5a6] flex items-center gap-1.5">
                    <Users className="h-3 w-3 text-[#D49B2A]" />
                    Cast Members ({selectedMemberIds.length} selected)
                  </p>
                  {selectedMemberIds.length > 0 && (
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setShowSelectedOnly((v) => !v)}
                        className={`rounded-md px-2 py-0.5 font-medium transition ${
                          showSelectedOnly
                            ? "bg-[#D49B2A]/25 text-[#D49B2A] border border-[#D49B2A]/50"
                            : "text-[#a7b5a6] hover:text-[#f2efe9]"
                        }`}
                      >
                        {showSelectedOnly ? "Showing Selected" : "Show Selected"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMemberIds([]);
                          setShowSelectedOnly(false);
                        }}
                        className="text-[#a7b5a6] hover:text-[#C84B22] transition"
                      >
                        Clear all
                      </button>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 w-full">
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Filter cast..."
                    className="torch-input rounded-lg px-2.5 py-1.5 text-xs text-[#f2efe9] w-full"
                  />
                  <select
                    value={groupFilter}
                    onChange={(e) => setGroupFilter(e.target.value)}
                    className="torch-input rounded-lg px-2.5 py-1.5 text-xs text-[#f2efe9] w-full"
                  >
                    <option value="all">All Castaways</option>
                    {castGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({g.memberIds.length})
                      </option>
                    ))}
                  </select>
                  <select
                    value={genderFilter}
                    onChange={(e) => setGenderFilter(e.target.value)}
                    className="torch-input rounded-lg px-2.5 py-1.5 text-xs text-[#f2efe9] w-full"
                  >
                    <option value="all">All Genders</option>
                    {Array.from(
                      new Set(characters.map((c) => c.gender).filter(Boolean))
                    ).map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as "az" | "za")}
                    className="torch-input rounded-lg px-2.5 py-1.5 text-xs text-[#f2efe9] w-full"
                  >
                    <option value="az">Sort: Name (Aâ€“Z)</option>
                    <option value="za">Sort: Name (Zâ€“A)</option>
                  </select>
                </div>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-[#4B724D]/30 bg-[#142214]/50 p-3">
                {characters
                  .filter((c) => {
                    if (
                      memberSearch.trim() &&
                      !c.name.toLowerCase().includes(memberSearch.trim().toLowerCase())
                    ) {
                      return false;
                    }
                    if (groupFilter !== "all") {
                      const grp = castGroups.find((g) => g.id === groupFilter);
                      if (grp && !grp.memberIds.includes(c.id)) {
                        return false;
                      }
                    }
                    if (genderFilter !== "all" && c.gender !== genderFilter) {
                      return false;
                    }
                    if (showSelectedOnly && !selectedMemberIds.includes(c.id)) {
                      return false;
                    }
                    return true;
                  })
                  .sort((a, b) =>
                    sortOrder === "az"
                      ? a.name.localeCompare(b.name)
                      : b.name.localeCompare(a.name)
                  )
                  .map((c) => {
                    const picked = selectedMemberIds.includes(c.id);
                    const img = (c as { image_url?: string; avatar_url?: string }).image_url || c.avatar_url;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          setSelectedMemberIds((prev) =>
                            picked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                          )
                        }
                        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-left transition ${
                          picked
                            ? "bg-[#D49B2A]/20 border border-[#D49B2A]/60 text-[#f2efe9]"
                            : "bg-[#1c261b]/70 border border-[#4B724D]/30 text-[#a7b5a6] hover:text-[#f2efe9]"
                        }`}
                      >
                        <div className="h-10 w-10 rounded-lg bg-[#223A21] overflow-hidden flex items-center justify-center shrink-0 text-sm font-bold text-[#f2efe9]">
                          {img ? (
                            <img src={img} alt={c.name} className="h-full w-full object-cover" />
                          ) : (
                            c.name.slice(0, 1).toUpperCase()
                          )}
                        </div>
                        <span className="truncate">{c.name}</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 torch-glass rounded-2xl p-5 flex flex-col gap-3 h-full min-h-0">
          <p className="text-xs font-bold uppercase tracking-wider text-[#f2efe9] flex items-center gap-2 shrink-0">
            <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
            AI Character Archetypes
          </p>
          <div className="space-y-2.5 flex-1 min-h-0 overflow-y-auto pr-1">
            {DEFAULT_ARCHETYPES.map((a) => (
              <div
                key={a.name}
                className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/70 p-3 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#f2efe9]">{a.name}</p>
                  <span className="rounded-md border border-[#D49B2A]/40 bg-[#1c261b]/80 px-2 py-0.5 text-[10px] font-mono text-[#D49B2A]">
                    {a.tag}
                  </span>
                </div>
                <p className="text-[11px] text-[#a7b5a6]">{a.bias}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="torch-glass rounded-2xl p-5 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[#f2efe9] flex items-center gap-2">
          <Flag className="h-3.5 w-3.5 text-[#D49B2A]" />
          Saved Tribe Presets ({presets.length})
        </p>
        {presets.length === 0 ? (
          <p className="text-xs text-[#a7b5a6]">
            No tribe presets saved yet. Add one above to reuse across seasons.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {presets.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/70 px-3.5 py-2.5 text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-4 w-4 rounded-full border border-white/20 shrink-0"
                      style={{ backgroundColor: p.color }}
                    />
                    <div>
                      <p className="font-bold text-[#f2efe9]">{p.name}</p>
                      <p className="text-[11px] text-[#a7b5a6]">
                        {p.memberIds && p.memberIds.length > 0
                          ? `${p.memberIds.length} castaways`
                          : "No castaways"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => savePresets(presets.filter((x) => x.id !== p.id))}
                    className="text-[#a7b5a6] hover:text-[#C84B22] transition"
                    title="Delete preset"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {p.memberIds && p.memberIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#4B724D]/25">
                    {p.memberIds.map((mid) => {
                      const member = characters.find((c) => c.id === mid);
                      if (!member) return null;
                      const img =
                        (member as { image_url?: string; avatar_url?: string }).image_url ||
                        member.avatar_url;
                      return (
                        <span
                          key={mid}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1c261b]/80 border border-[#4B724D]/35 px-2 py-0.5 text-[11px] text-[#f2efe9]"
                        >
                          {img && (
                            <img
                              src={img}
                              alt={member.name}
                              className="h-4 w-4 rounded object-cover"
                            />
                          )}
                          {member.name}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
