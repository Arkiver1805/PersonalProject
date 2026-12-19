"use client";

import React, { useState, useEffect } from "react";
import { Search, Trophy, Trash2 } from "lucide-react";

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
}

export default function SeasonHistoryView({
  onResumeSeason,
}: {
  onResumeSeason?: () => void;
}) {
  const [seasons, setSeasons] = useState<SeasonArchive[]>([]);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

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
        <p className="mt-0.5 text-xs sm:text-sm text-[#b7c4b6]">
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
          },
          {
            num: String(totalCastaways),
            label: "Total Castaways",
            sub: "Across all seasons",
          },
          {
            num: String(seasons.filter((s) => s.winnerName).length),
            label: "Crowned Winners",
            sub: "Finished seasons",
          },
          {
            num: String(totalIdols),
            label: "Hidden Idols Played",
            sub: "Idols played",
          },
        ].map((stat) => (
          <div key={stat.label} className="torch-glass rounded-2xl p-4">
            <p className="text-2xl font-bold text-[#D49B2A]">{stat.num}</p>
            <p className="text-xs font-semibold text-[#f2efe9] mt-1">
              {stat.label}
            </p>
            <p className="text-[11px] text-[#a7b5a6]">{stat.sub}</p>
          </div>
        ))}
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
                        ? `🏆 ${s.winnerName}`
                        : `Day ${s.day} · In Progress`}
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

        <div className="xl:col-span-7 torch-glass rounded-2xl p-5 min-h-[260px]">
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
                  <h2 className="text-base font-bold text-[#f2efe9]">
                    {selected.seasonName}
                  </h2>
                  <p className="text-xs text-[#a7b5a6]">
                    Day {selected.day} · {selected.totalCastaways} Castaways
                  </p>
                </div>
                {onResumeSeason &&
                  Boolean((selected as { snapshot?: unknown }).snapshot) && (
                    <button
                      type="button"
                      onClick={() => {
                        const snap = (selected as { snapshot?: unknown })
                          .snapshot;
                        if (snap) {
                          localStorage.setItem(
                            "simvivor_saved_simulation",
                            JSON.stringify(snap)
                          );
                        }
                        onResumeSeason();
                      }}
                      className="rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-3.5 py-2 text-xs font-bold text-white transition"
                    >
                      {selected.winnerName ? "View Season →" : "Resume Season →"}
                    </button>
                  )}
                {selected.winnerName && (
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#D49B2A] bg-[#D49B2A]/20 px-3 py-1.5 text-xs font-bold text-[#D49B2A]">
                    <Trophy className="h-3.5 w-3.5" />
                    Sole Survivor: {selected.winnerName}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#f2efe9]">
                    Boot Order ({selected.bootOrder.length})
                  </p>
                  {selected.bootOrder.length === 0 ? (
                    <p className="text-xs text-[#a7b5a6]">
                      No castaways voted out yet.
                    </p>
                  ) : (
                    <ul className="space-y-1.5 max-h-64 overflow-y-auto pr-1 text-xs">
                      {selected.bootOrder.map((b, idx) => (
                        <li
                          key={`${b.name}-${idx}`}
                          className="flex items-center justify-between rounded-lg bg-[#142214]/60 px-2.5 py-1.5"
                        >
                          <span className="text-[#f2efe9] font-medium">
                            {selected.bootOrder.length - idx}. {b.name}
                          </span>
                          <span className="text-[11px] text-[#a7b5a6]">
                            Day {b.day} · {b.tribeName}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#f2efe9]">
                    Event Timeline
                  </p>
                  {selected.logs.length === 0 ? (
                    <p className="text-xs text-[#a7b5a6]">No events logged.</p>
                  ) : (
                    <ul className="space-y-1.5 max-h-64 overflow-y-auto pr-1 text-[11px] text-[#c4cfc3]">
                      {selected.logs.map((entry, idx) => (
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
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
