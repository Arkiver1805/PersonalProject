"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { CharacterRecord } from "./CharactersView";

interface EdgeItem {
  id: string;
  from: CharacterRecord;
  to: CharacterRecord;
  statusFromTo: string;
  statusToFrom: string;
  category: "ally" | "neutral" | "rival";
}

const ALLY_STATUSES = new Set([
  "ride-or-die",
  "secret-alliance",
  "close-ally",
  "voting-bloc",
  "friend",
  "showmance",
  "mentor-protege",
]);

const RIVAL_STATUSES = new Set(["target", "rival", "arch-nemesis"]);

function getCategory(status: string): "ally" | "neutral" | "rival" {
  if (ALLY_STATUSES.has(status)) return "ally";
  if (RIVAL_STATUSES.has(status)) return "rival";
  return "neutral";
}

function formatStatus(status: string): string {
  return status
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export default function RelationshipsView() {
  const [characters, setCharacters] = useState<CharacterRecord[]>([]);
  const [filter, setFilter] = useState<"all" | "ally" | "rival">("all");
  const [searchInput, setSearchInput] = useState("");
  const [confirmedSearch, setConfirmedSearch] = useState("");
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/characters")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.characters)) {
          setCharacters(data.characters);
        }
      })
      .catch(() => {});
  }, []);

  const edges = useMemo<EdgeItem[]>(() => {
    const map = new Map<string, EdgeItem>();
    const byId = new Map(characters.map((c) => [c.id, c]));

    for (const c of characters) {
      let rels: Record<string, string> = {};
      try {
        rels = JSON.parse(c.relationships || "{}");
      } catch {
        rels = {};
      }
      for (const [targetId, status] of Object.entries(rels)) {
        const target = byId.get(targetId);
        if (!target || status === "neutral") continue;
        const pairKey = [c.id, targetId].sort().join("--");
        const existing = map.get(pairKey);
        if (!existing) {
          map.set(pairKey, {
            id: pairKey,
            from: c,
            to: target,
            statusFromTo: status,
            statusToFrom: "neutral",
            category: getCategory(status),
          });
        } else {
          existing.statusToFrom = status;
          if (getCategory(status) === "rival") {
            existing.category = "rival";
          }
        }
      }
    }
    return Array.from(map.values());
  }, [characters]);

  const hasSearch = confirmedSearch.trim().length > 0;

  const visibleEdges = useMemo(() => {
    if (!hasSearch) return [];
    const terms = confirmedSearch
      .toLowerCase()
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return edges.filter((e) => {
      if (filter !== "all" && e.category !== filter) return false;
      return terms.some(
        (q) =>
          e.from.name.toLowerCase().includes(q) ||
          e.to.name.toLowerCase().includes(q)
      );
    });
  }, [edges, filter, confirmedSearch, hasSearch]);

  const selectedEdge =
    visibleEdges.find((e) => e.id === selectedEdgeId) ??
    visibleEdges[0] ??
    null;

  const displayedCharacters = useMemo(() => {
    if (!hasSearch) return [];
    const terms = confirmedSearch
      .toLowerCase()
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const matched = characters.filter((c) =>
      terms.some((t) => c.name.toLowerCase().includes(t))
    );
    const matchedIds = new Set(matched.map((c) => c.id));
    const partnerIds = new Set<string>();
    for (const e of visibleEdges) {
      if (matchedIds.has(e.from.id)) partnerIds.add(e.to.id);
      if (matchedIds.has(e.to.id)) partnerIds.add(e.from.id);
    }
    return characters.filter(
      (c) => matchedIds.has(c.id) || partnerIds.has(c.id)
    );
  }, [characters, hasSearch, confirmedSearch, visibleEdges]);

  // Compute circular node positions with radial spacing
  const W = 760;
  const H = 520;
  const cx = W / 2;
  const cy = H / 2;
  const radius = Math.min(W, H) * 0.4;

  const nodePositions = useMemo(() => {
    const pos = new Map<string, { x: number; y: number; lx: number; ly: number }>();
    const count = displayedCharacters.length;
    displayedCharacters.forEach((c, idx) => {
      const angle = (2 * Math.PI * idx) / Math.max(count, 1) - Math.PI / 2;
      pos.set(c.id, {
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
        lx: cx + (radius + 28) * Math.cos(angle),
        ly: cy + (radius + 28) * Math.sin(angle),
      });
    });
    return pos;
  }, [displayedCharacters, cx, cy, radius]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe9]">
          Relationships
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm text-[#b7c4b6]">
          Visualize castaway bonds, rivalries, and tribe dynamics
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Tribe Relationship Web */}
        <div className="xl:col-span-8 torch-glass rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-bold text-[#f2efe9]">
              Tribe Relationship Web
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`rounded-lg border px-2.5 py-1 transition ${
                  filter === "all"
                    ? "border-[#D49B2A] bg-[#223A21]/80 text-[#f2efe9]"
                    : "border-[#4B724D]/30 bg-[#142214]/50 text-[#a7b5a6]"
                }`}
              >
                All Bonds
              </button>
              <button
                type="button"
                onClick={() => setFilter("ally")}
                className={`rounded-lg border px-2.5 py-1 transition ${
                  filter === "ally"
                    ? "border-[#4B724D] bg-[#223A21]/80 text-[#8fb891]"
                    : "border-[#4B724D]/30 bg-[#142214]/50 text-[#8fb891]/70"
                }`}
              >
                Allies Only
              </button>
              <button
                type="button"
                onClick={() => setFilter("rival")}
                className={`rounded-lg border px-2.5 py-1 transition ${
                  filter === "rival"
                    ? "border-[#C84B22] bg-[#C84B22]/20 text-[#C84B22]"
                    : "border-[#C84B22]/30 bg-[#142214]/50 text-[#C84B22]/70"
                }`}
              >
                Rivals Only
              </button>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setConfirmedSearch(searchInput.trim());
                }}
                className="flex items-center gap-1.5"
              >
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#7c8e7b]" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSearchInput(val);
                      if (!val.trim()) setConfirmedSearch("");
                    }}
                    placeholder="Search castaway (comma for multiple)..."
                    className="torch-input rounded-lg pl-8 pr-2.5 py-1 text-xs text-[#f2efe9] w-56"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg border border-[#D49B2A]/60 bg-[#D49B2A]/20 px-2.5 py-1 text-xs font-medium text-[#D49B2A] hover:bg-[#D49B2A]/30 transition"
                >
                  Search
                </button>
              </form>
            </div>
          </div>

          {characters.length === 0 ? (
            <div className="h-80 rounded-xl border border-dashed border-[#4B724D]/40 bg-[#0d170e]/60 flex items-center justify-center text-xs text-[#a7b5a6]">
              Add castaways and relationships in the Characters tab to visualize
              the web.
            </div>
          ) : !hasSearch ? (
            <div className="h-96 rounded-xl border border-dashed border-[#4B724D]/35 bg-[#0d170e]/60 flex flex-col items-center justify-center gap-2 text-xs text-[#a7b5a6] px-4 text-center">
              <Search className="h-5 w-5 text-[#7c8e7b]" />
              <p>Search for a castaway above to view their relationships.</p>
            </div>
          ) : displayedCharacters.length === 0 ? (
            <div className="h-96 rounded-xl border border-dashed border-[#4B724D]/35 bg-[#0d170e]/60 flex items-center justify-center text-xs text-[#a7b5a6] px-4 text-center">
              No castaways found matching &ldquo;{confirmedSearch.trim()}&rdquo;.
            </div>
          ) : (
            <div className="relative h-96 rounded-xl border border-[#4B724D]/35 bg-[#0d170e]/80 overflow-hidden">
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full">
                <defs>
                  {characters.map((c) => (
                    <clipPath key={`clip-${c.id}`} id={`clip-${c.id}`}>
                      <circle r="22" cx="0" cy="0" />
                    </clipPath>
                  ))}
                </defs>

                {/* Edges */}
                {visibleEdges.map((edge) => {
                  const p1 = nodePositions.get(edge.from.id);
                  const p2 = nodePositions.get(edge.to.id);
                  if (!p1 || !p2) return null;
                  const stroke =
                    edge.category === "ally"
                      ? "#4B724D"
                      : edge.category === "rival"
                        ? "#C84B22"
                        : "#D49B2A";
                  const isSelected = selectedEdge?.id === edge.id;
                  return (
                    <line
                      key={edge.id}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={stroke}
                      strokeWidth={isSelected ? 4 : 2.5}
                      strokeOpacity={isSelected ? 1 : 0.75}
                      className="cursor-pointer transition-all"
                      onClick={() => setSelectedEdgeId(edge.id)}
                    />
                  );
                })}

                {/* Nodes */}
                {displayedCharacters.map((c) => {
                  const p = nodePositions.get(c.id);
                  if (!p) return null;
                  const r = displayedCharacters.length > 14 ? 17 : 22;
                  return (
                    <g
                      key={c.id}
                      transform={`translate(${p.x}, ${p.y})`}
                    >
                      <circle
                        r={r + 2}
                        fill="#142214"
                        stroke="#D49B2A"
                        strokeWidth="2"
                      />
                      {c.image_url ? (
                        <image
                          href={c.image_url}
                          x={-r}
                          y={-r}
                          width={r * 2}
                          height={r * 2}
                          clipPath={`url(#clip-${c.id})`}
                          preserveAspectRatio="xMidYMid slice"
                        />
                      ) : (
                        <text
                          y="4"
                          textAnchor="middle"
                          fill="#f2efe9"
                          fontSize="12"
                          fontWeight="bold"
                        >
                          {c.name[0]?.toUpperCase()}
                        </text>
                      )}
                      <text
                        x={p.lx - p.x}
                        y={p.ly - p.y + 3}
                        textAnchor={
                          Math.abs(p.lx - p.x) < 6
                            ? "middle"
                            : p.lx > p.x
                              ? "start"
                              : "end"
                        }
                        fill="#f2efe9"
                        fontSize="10"
                        fontWeight="600"
                      >
                        {c.name}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="absolute bottom-3 left-3 rounded-xl border border-[#4B724D]/40 bg-[#0a120a]/85 px-3 py-2 text-[10px] space-y-1">
                <p className="flex items-center gap-1.5 text-[#8fb891]">
                  <span className="h-2 w-2 rounded-full bg-[#4B724D]" /> Allies
                </p>
                <p className="flex items-center gap-1.5 text-[#D49B2A]">
                  <span className="h-2 w-2 rounded-full bg-[#D49B2A]" /> Uneasy / Neutral
                </p>
                <p className="flex items-center gap-1.5 text-[#C84B22]">
                  <span className="h-2 w-2 rounded-full bg-[#C84B22]" /> Rivals
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Selected Bond Inspector + Active Bonds */}
        <div className="xl:col-span-4 space-y-5">
          <div className="torch-glass rounded-2xl p-5 space-y-3">
            <p className="text-sm font-bold text-[#f2efe9]">
              Selected Bond Inspector
            </p>
            {selectedEdge ? (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 p-3 text-center">
                  <p className="font-bold text-[#f2efe9]">
                    {selectedEdge.from.name} &harr; {selectedEdge.to.name}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[#a7b5a6]">
                      {selectedEdge.from.name} feels:
                    </span>
                    <span className="font-semibold text-[#D49B2A]">
                      {formatStatus(selectedEdge.statusFromTo)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#a7b5a6]">
                      {selectedEdge.to.name} feels:
                    </span>
                    <span className="font-semibold text-[#D49B2A]">
                      {formatStatus(selectedEdge.statusToFrom)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#a7b5a6]">
                Click a colored line in the web to inspect the bond.
              </p>
            )}
          </div>

          <div className="torch-glass rounded-2xl p-5 space-y-2.5">
            <p className="text-sm font-bold text-[#f2efe9]">
              Active Bonds ({visibleEdges.length})
            </p>
            {visibleEdges.length === 0 ? (
              <p className="text-xs text-[#a7b5a6]">
                No non-neutral relationships set yet.
              </p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1 text-xs">
                {visibleEdges.map((edge) => (
                  <button
                    key={edge.id}
                    type="button"
                    onClick={() => setSelectedEdgeId(edge.id)}
                    className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-left transition ${
                      selectedEdge?.id === edge.id
                        ? "border border-[#D49B2A]/60 bg-[#223A21]/70"
                        : "bg-[#142214]/55 hover:bg-[#142214]"
                    }`}
                  >
                    <span className="font-medium text-[#f2efe9] truncate">
                      {edge.from.name} &harr; {edge.to.name}
                    </span>
                    <span
                      className={`text-[10px] font-semibold shrink-0 ml-2 ${
                        edge.category === "ally"
                          ? "text-[#8fb891]"
                          : edge.category === "rival"
                            ? "text-[#C84B22]"
                            : "text-[#D49B2A]"
                      }`}
                    >
                      {formatStatus(edge.statusFromTo)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
