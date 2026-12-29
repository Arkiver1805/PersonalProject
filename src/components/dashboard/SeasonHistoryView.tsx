"use client";

import React, { useState, useEffect } from "react";
import {
  Search,
  Trophy,
  Trash2,
  Flame,
  Users,
  Sparkles,
  Calendar,
  Clock,
  ScrollText,
  Skull,
} from "lucide-react";

interface SnapshotTribeMember {
  id?: string;
  name: string;
  image_url?: string;
  avatar?: string;
  imageUrl?: string;
  image?: string;
}

interface SnapshotTribe {
  name: string;
  color?: string;
  members?: SnapshotTribeMember[];
}

interface SnapshotVoteEntry {
  round?: number;
  day?: number;
  tribeName?: string;
  tribeColor?: string;
  eliminatedName?: string;
  voteSummary?: string;
  votesByVoter?: Record<string, string>;
  isFtc?: boolean;
}

interface SeasonSnapshot {
  setup?: {
    tribes?: SnapshotTribe[];
    mergeTribeName?: string;
    mergeColor?: string;
  };
  tribes?: SnapshotTribe[];
  eliminated?: SnapshotTribeMember[];
  votingHistory?: SnapshotVoteEntry[];
}

interface SeasonArchive {
  id: string;
  seasonName: string;
  winnerName: string | null;
  totalCastaways: number;
  idolsPlayed: number;
  day: number;
  bootOrder: { name: string; day: number; tribeName: string }[];
  logs: string[];
  savedAt: string;
  snapshot?: SeasonSnapshot;
}

export default function SeasonHistoryView({
  onResumeSeason,
}: {
  onResumeSeason?: (snapshot?: unknown) => void;
}) {
  const [seasons, setSeasons] = useState<SeasonArchive[]>([]);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"boot" | "timeline" | "votes">(
    "boot"
  );
  const [characterAvatars, setCharacterAvatars] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    fetch("/api/characters")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.characters)) {
          const map: Record<string, string> = {};
          for (const c of data.characters) {
            if (c?.name && c?.image_url) map[c.name] = c.image_url;
          }
          setCharacterAvatars(map);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("simvivor_season_history");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSeasons(parsed);
          if (parsed.length > 0) setSelectedId(parsed[0].id);
        }
      }
    } catch {
      // Ignore malformed history
    }
  }, []);

  const filtered = seasons.filter((s) =>
    s.seasonName.toLowerCase().includes(search.toLowerCase())
  );
  const selected = seasons.find((s) => s.id === selectedId) ?? null;

  const totalCastaways = seasons.reduce((s, a) => s + a.totalCastaways, 0);
  const totalIdols = seasons.reduce((s, a) => s + a.idolsPlayed, 0);

  const handleDeleteArchive = (id: string) => {
    const next = seasons.filter((s) => s.id !== id);
    setSeasons(next);
    if (selectedId === id) {
      setSelectedId(next[0]?.id ?? null);
    }
    try {
      localStorage.setItem("simvivor_season_history", JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe9]">
          Season History
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm text-[#a7b5a6]">
          Browse through past simulated seasons, boot orders, statistics, and
          crowned Sole Survivors.
        </p>
      </div>

      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            num: String(seasons.length),
            label: "Total Seasons Run",
            sub: "Saved & Completed Archives",
            icon: Flame,
          },
          {
            num: String(totalCastaways),
            label: "Total Castaways",
            sub: "Across all seasons",
            icon: Users,
          },
          {
            num: String(seasons.filter((s) => s.winnerName).length),
            label: "Crowned Winners",
            sub: "Finished seasons",
            icon: Trophy,
          },
          {
            num: String(totalIdols),
            label: "Hidden Idols Played",
            sub: "Idols played",
            icon: Sparkles,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="torch-glass rounded-2xl p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-2xl font-bold text-[#D49B2A]">{stat.num}</p>
                <p className="text-xs font-semibold text-[#f2efe9] mt-1">
                  {stat.label}
                </p>
                <p className="text-[11px] text-[#a7b5a6]">{stat.sub}</p>
              </div>
              <div className="h-9 w-9 rounded-xl border border-[#D49B2A]/30 bg-[#D49B2A]/10 flex items-center justify-center shrink-0">
                <Icon className="h-4 w-4 text-[#D49B2A]" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-5 torch-glass rounded-2xl p-5 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#f2efe9]">
            Saved &amp; Completed Seasons
          </p>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7c8e7b]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search seasons..."
              className="torch-input w-full rounded-xl pl-9 pr-3 py-2 text-xs text-[#f2efe9] placeholder:text-[#7c8e7b]"
            />
          </div>
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#4B724D]/40 py-10 text-center text-xs text-[#a7b5a6]">
              No saved seasons yet. Click &ldquo;Save&rdquo; in an active
              simulation to archive it here.
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {filtered.map((s) => (
                <div
                  key={s.id}
                  onClick={() => setSelectedId(s.id)}
                  className={`cursor-pointer rounded-xl border p-3 flex items-center justify-between gap-2 transition ${
                    selectedId === s.id
                      ? "border-[#D49B2A] bg-[#D49B2A]/15"
                      : "border-[#4B724D]/35 bg-[#142214]/65 hover:border-[#D49B2A]/50"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#f2efe9] truncate">
                      {s.seasonName}
                    </p>
                    <p className="text-[11px] text-[#a7b5a6]">
                      {s.winnerName
                        ? `ðŸ† ${s.winnerName}`
                        : `Day ${s.day} Â· In Progress`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteArchive(s.id);
                    }}
                    className="rounded-lg p-1.5 text-red-300 hover:bg-red-950/50"
                    title="Delete from history"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="xl:col-span-7 min-w-0 overflow-hidden torch-glass rounded-2xl p-5 min-h-[260px]">
          {!selected ? (
            <div className="h-full flex items-center justify-center">
              <p className="text-xs text-[#a7b5a6]">
                Select a saved season to view its boot order and timeline.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#4B724D]/30 pb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-bold text-[#f2efe9]">
                      {selected.seasonName}
                    </h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider border ${
                        selected.winnerName
                          ? "border-[#D49B2A]/40 bg-[#D49B2A]/15 text-[#D49B2A]"
                          : "border-[#4B724D]/40 bg-[#142214]/80 text-[#8fb891]"
                      }`}
                    >
                      {selected.winnerName ? "Completed" : "In Progress"}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#a7b5a6]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#D49B2A]" />
                      Day {selected.day}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-[#8fb891]" />
                      {selected.totalCastaways} Castaways
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
                      {selected.idolsPlayed} Idols Played
                    </span>
                    {selected.savedAt && (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#7c8e7b]" />
                        {new Date(selected.savedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
                {onResumeSeason &&
                  Boolean((selected as { snapshot?: unknown }).snapshot) && (
                    <button
                      type="button"
                      onClick={() => {
                        const snap = (selected as { snapshot?: unknown })
                          .snapshot;
                        onResumeSeason(snap);
                      }}
                      className="rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-3.5 py-2 text-xs font-bold text-white transition"
                    >
                      {selected.winnerName ? "View Season â†’" : "Resume Season â†’"}
                    </button>
                  )}
                {selected.winnerName && (
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#D49B2A] bg-[#D49B2A]/20 px-3 py-1.5 text-xs font-bold text-[#D49B2A]">
                    <Trophy className="h-3.5 w-3.5" />
                    Sole Survivor: {selected.winnerName}
                  </div>
                )}
              </div>

              {/* Section Tabs */}
              <div className="flex flex-wrap items-center gap-2 border-b border-[#4B724D]/30 pb-3">
                {[
                  {
                    id: "boot" as const,
                    label: `Boot Order (${selected.bootOrder.length})`,
                    icon: Skull,
                  },
                  {
                    id: "timeline" as const,
                    label: `Event Timeline (${selected.logs.length})`,
                    icon: ScrollText,
                  },
                  {
                    id: "votes" as const,
                    label: `Voting History (${
                      selected.snapshot?.votingHistory?.length ?? 0
                    })`,
                    icon: Trophy,
                  },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border transition ${
                        isActive
                          ? "border-[#D49B2A] bg-[#D49B2A]/15 text-[#D49B2A]"
                          : "border-[#4B724D]/30 bg-[#142214]/60 text-[#a7b5a6] hover:text-[#f2efe9] hover:border-[#4B724D]/60"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {activeTab === "boot" && (
                <div className="space-y-2">
                  {selected.bootOrder.length === 0 ? (
                    <p className="text-xs text-[#a7b5a6]">
                      No castaways voted out yet.
                    </p>
                  ) : (
                    (() => {
                      const snap = selected.snapshot;
                      const tribeColorMap = new Map<string, string>();
                      for (const t of snap?.setup?.tribes ?? []) {
                        if (t.name && t.color) tribeColorMap.set(t.name.trim().toLowerCase(), t.color);
                      }
                      for (const t of snap?.tribes ?? []) {
                        if (t.name && t.color) tribeColorMap.set(t.name.trim().toLowerCase(), t.color);
                      }
                      if (snap?.setup?.mergeTribeName && snap?.setup?.mergeColor) {
                        tribeColorMap.set(
                          snap.setup.mergeTribeName.trim().toLowerCase(),
                          snap.setup.mergeColor
                        );
                      }
                      if (!tribeColorMap.has("merged tribe")) {
                        tribeColorMap.set("merged tribe", "#D49B2A");
                      }
                      if (!tribeColorMap.has("merge")) {
                        tribeColorMap.set("merge", "#D49B2A");
                      }
                      if (!tribeColorMap.has("jury elimination")) {
                        tribeColorMap.set("jury elimination", "#D49B2A");
                      }

                      const avatarMap = new Map<string, string>(
                        Object.entries(characterAvatars)
                      );
                      for (const t of [
                        ...(snap?.setup?.tribes ?? []),
                        ...(snap?.tribes ?? []),
                      ]) {
                        for (const m of t.members ?? []) {
                          const img =
                            m.image_url || m.avatar || m.imageUrl || m.image;
                          if (m.name && img) avatarMap.set(m.name, img);
                        }
                      }
                      for (const m of (snap?.eliminated ?? []) as Array<Record<string, unknown>>) {
                        const charObj = (m.char as Record<string, unknown> | undefined) ?? m;
                        const name = charObj.name as string | undefined;
                        const img = (charObj.image_url || charObj.avatar || charObj.imageUrl || charObj.image) as string | undefined;
                        if (name && img) avatarMap.set(name, img);
                      }

                      const ordinal = (n: number) => {
                        const s = ["th", "st", "nd", "rd"];
                        const v = n % 100;
                        return n + (s[(v - 20) % 10] || s[v] || s[0]);
                      };

                      const eliminatedNames = new Set(
                        selected.bootOrder.map((b) => b.name)
                      );
                      const remainingCastaways = (snap?.tribes ?? [])
                        .flatMap((t) =>
                          (t.members ?? []).map((m) => ({
                            name: m.name,
                            tribeName: t.name,
                          }))
                        )
                        .filter((m) => !eliminatedNames.has(m.name));

                      const ftcEntry = (snap?.votingHistory ?? []).find(
                        (h) => h.isFtc
                      );
                      const juryVoteCounts = new Map<string, number>();
                      if (ftcEntry?.votesByVoter) {
                        for (const target of Object.values(
                          ftcEntry.votesByVoter
                        )) {
                          juryVoteCounts.set(
                            target,
                            (juryVoteCounts.get(target) ?? 0) + 1
                          );
                        }
                      }

                      const finalists: {
                        name: string;
                        tribeName: string;
                        placeLabel: string;
                        medalColor: string;
                      }[] = [];

                      if (selected.winnerName) {
                        const others = remainingCastaways
                          .filter((m) => m.name !== selected.winnerName)
                          .sort(
                            (a, b) =>
                              (juryVoteCounts.get(b.name) ?? 0) -
                              (juryVoteCounts.get(a.name) ?? 0)
                          );
                        const winnerTribe =
                          remainingCastaways.find(
                            (m) => m.name === selected.winnerName
                          )?.tribeName || "Merged Tribe";

                        finalists.push({
                          name: selected.winnerName,
                          tribeName: winnerTribe,
                          placeLabel: "1st",
                          medalColor: "#D49B2A",
                        });

                        const isTie =
                          others.length >= 2 &&
                          (juryVoteCounts.get(others[0].name) ?? 0) ===
                            (juryVoteCounts.get(others[1].name) ?? 0);

                        others.forEach((f, i) => {
                          const isSecondOrTied = i === 0 || (i === 1 && isTie);
                          finalists.push({
                            name: f.name,
                            tribeName: f.tribeName,
                            placeLabel: isSecondOrTied ? "2nd" : ordinal(i + 2),
                            medalColor: isSecondOrTied ? "#C0C0C0" : "#CD7F32",
                          });
                        });
                      }

                      return (
                        <ul className="space-y-2.5 max-h-96 overflow-y-auto pr-1.5 text-sm">
                          {finalists.map((f) => {
                            const avatar = avatarMap.get(f.name);
                            return (
                              <li
                                key={`finalist-${f.name}`}
                                style={{
                                  borderLeftColor: f.medalColor,
                                  backgroundColor: `${f.medalColor}12`,
                                }}
                                className="flex items-center justify-between gap-3 rounded-xl border border-[#4B724D]/30 border-l-4 px-3.5 py-2.5"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <span
                                    style={{ color: f.medalColor }}
                                    className="text-xs font-extrabold w-8 shrink-0"
                                  >
                                    {f.placeLabel}
                                  </span>
                                  {avatar ? (
                                    <img
                                      src={avatar}
                                      alt={f.name}
                                      style={{ borderColor: f.medalColor }}
                                      className="h-9 w-9 rounded-full object-cover border-2 shrink-0"
                                    />
                                  ) : (
                                    <div
                                      style={{
                                        backgroundColor: `${f.medalColor}28`,
                                        borderColor: f.medalColor,
                                        color: f.medalColor,
                                      }}
                                      className="h-9 w-9 rounded-full border-2 flex items-center justify-center text-xs font-bold shrink-0"
                                    >
                                      {f.name.charAt(0).toUpperCase()}
                                    </div>
                                  )}
                                  <span className="text-[#f2efe9] font-bold truncate">
                                    {f.name}
                                  </span>
                                </div>
                                <span
                                  style={{
                                    backgroundColor: `${f.medalColor}20`,
                                    color: f.medalColor,
                                    borderColor: `${f.medalColor}55`,
                                  }}
                                  className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold shrink-0"
                                >
                                  <Trophy className="h-3 w-3" />
                                  {f.placeLabel === "1st"
                                    ? "Sole Survivor"
                                    : "Finalist"}
                                </span>
                              </li>
                            );
                          })}
                          {selected.bootOrder.map((b, idx) => {
                            const placement =
                              selected.totalCastaways -
                              selected.bootOrder.length +
                              1 +
                              idx;
                            const tribeColor =
                              tribeColorMap.get(b.tribeName?.trim().toLowerCase() || "") || "#4B724D";
                            const avatar = avatarMap.get(b.name);
                            return (
                              <li
                                key={`${b.name}-${idx}`}
                                style={{ borderLeftColor: tribeColor }}
                                className="flex items-center justify-between gap-3 rounded-xl bg-[#142214]/70 border border-[#4B724D]/25 border-l-4 px-3.5 py-2.5"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <span className="text-xs font-bold text-[#a7b5a6] w-8 shrink-0">
                                    {ordinal(placement)}
                                  </span>
                                  {avatar ? (
                                    <img
                                      src={avatar}
                                      alt={b.name}
                                      className="h-9 w-9 rounded-full object-cover border border-white/15 shrink-0"
                                    />
                                  ) : (
                                    <div
                                      style={{
                                        backgroundColor: `${tribeColor}28`,
                                        borderColor: `${tribeColor}66`,
                                        color: tribeColor,
                                      }}
                                      className="h-9 w-9 rounded-full border flex items-center justify-center text-xs font-bold shrink-0"
                                    >
                                      {b.name.charAt(0).toUpperCase()}
                                    </div>
                                  )}
                                  <span className="text-[#f2efe9] font-semibold truncate">
                                    {b.name}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2.5 shrink-0">
                                  <span
                                    style={{
                                      backgroundColor: `${tribeColor}20`,
                                      color: tribeColor,
                                      borderColor: `${tribeColor}45`,
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                                  >
                                    <span
                                      style={{ backgroundColor: tribeColor }}
                                      className="h-1.5 w-1.5 rounded-full"
                                    />
                                    {b.tribeName}
                                  </span>
                                  <span className="text-xs text-[#a7b5a6]">
                                    Day {b.day}
                                  </span>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      );
                    })()
                  )}
                </div>
              )}

              {activeTab === "timeline" && (
                <div className="space-y-2">
                  {selected.logs.length === 0 ? (
                    <p className="text-xs text-[#a7b5a6]">No events logged.</p>
                  ) : (
                    <ul className="space-y-1.5 max-h-96 overflow-y-auto pr-1 text-[11px] text-[#c4cfc3]">
                      {selected.logs
                        .filter(
                          (entry) =>
                            !/lets out a quiet sigh of relief|gives a subtle nod to their alliance|glances nervously across the fire|exchanges a knowing look|smiles faintly/i.test(
                              entry
                            )
                        )
                        .map((entry, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg bg-[#142214]/60 px-2.5 py-1.5 border border-[#4B724D]/25"
                        >
                          {entry}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {activeTab === "votes" && (
                selected.snapshot?.votingHistory &&
                selected.snapshot.votingHistory.length > 0 ? (
                  <div className="space-y-2.5 min-w-0">
                    <div className="w-full h-96 overflow-x-auto overflow-y-auto rounded-xl border border-[#4B724D]/25 bg-[#0d170e]/70">
                      <table className="w-full border-collapse text-[11px]">
                        <thead>
                          <tr className="border-b border-[#4B724D]/25 text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                            <th className="py-2 px-3 text-left sticky left-0 bg-[#0d170e] z-10">
                              Voter
                            </th>
                            {selected.snapshot.votingHistory.map((h, i) => (
                              <th
                                key={i}
                                className="py-2 px-2.5 text-center whitespace-nowrap"
                              >
                                <div className="text-[9px] text-[#7c8e7b]">
                                  {h.isFtc ? "FINALE" : `EP ${i + 1}`}
                                </div>
                                <div
                                  style={
                                    h.tribeColor
                                      ? { color: h.tribeColor }
                                      : undefined
                                  }
                                  className="text-[#f2efe9] font-semibold"
                                >
                                  {h.eliminatedName || "â€”"}
                                </div>
                                {h.voteSummary && (
                                  <div className="text-[9px] text-[#a7b5a6] font-normal">
                                    {h.voteSummary}
                                  </div>
                                )}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {(() => {
                            const snap = selected.snapshot;
                            const nameById = new Map<string, string>();
                            for (const t of [
                              ...(snap?.setup?.tribes ?? []),
                              ...(snap?.tribes ?? []),
                            ]) {
                              for (const m of t.members ?? []) {
                                if (m.id && m.name) nameById.set(m.id, m.name);
                              }
                            }
                            for (const m of snap?.eliminated ?? []) {
                              if (m.id && m.name) nameById.set(m.id, m.name);
                            }

                            const bootIndexByName = new Map<string, number>();
                            selected.bootOrder.forEach((b, idx) => {
                              bootIndexByName.set(b.name, idx);
                            });

                            const voterIds = Array.from(
                              new Set(
                                snap!.votingHistory!.flatMap((h) =>
                                  Object.keys(h.votesByVoter || {})
                                )
                              )
                            ).sort((a, b) => {
                              const nameA = nameById.get(a) || a;
                              const nameB = nameById.get(b) || b;
                              if (selected.winnerName) {
                                if (nameA === selected.winnerName) return -1;
                                if (nameB === selected.winnerName) return 1;
                              }
                              const idxA = bootIndexByName.get(nameA);
                              const idxB = bootIndexByName.get(nameB);
                              if (idxA === undefined && idxB === undefined) return 0;
                              if (idxA === undefined) return -1;
                              if (idxB === undefined) return 1;
                              return idxA - idxB;
                            });
                            return voterIds.map((voterId) => (
                              <tr key={voterId} className="hover:bg-white/[0.02]">
                                <td className="py-1.5 px-3 font-medium text-[#f2efe9] sticky left-0 bg-[#0d170e] whitespace-nowrap">
                                  {nameById.get(voterId) || voterId}
                                </td>
                                {snap!.votingHistory!.map(
                                  (h, i) => {
                                    const target = h.votesByVoter?.[voterId];
                                    return (
                                      <td
                                        key={i}
                                        className="py-1.5 px-2.5 text-center text-[#c4cfc3] whitespace-nowrap"
                                      >
                                        {target || "â€”"}
                                      </td>
                                    );
                                  }
                                )}
                              </tr>
                            ));
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#a7b5a6]">
                    No voting history recorded for this season yet.
                  </p>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
