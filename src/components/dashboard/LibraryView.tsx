"use client";

import React, { useEffect, useState } from "react";
import { Search, Check } from "lucide-react";

interface LibraryCharacter {
  id: string;
  creator: string;
  name: string;
  short_desc: string;
  physical: number;
  social: number;
  strategy: number;
  tags: string;
  image_url: string;
  copies: number;
}

export default function LibraryView() {
  const [items, setItems] = useState<LibraryCharacter[]>([]);
  const [search, setSearch] = useState("");
  const [importedIds, setImportedIds] = useState<string[]>([]);

  useEffect(() => {
    fetch("/api/library")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.characters)) {
          setItems(data.characters);
        }
      })
      .catch(() => {});
  }, []);

  async function handleImport(id: string) {
    try {
      const res = await fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "import", characterId: id }),
      });
      if (!res.ok) return;
      setImportedIds((prev) => [...prev, id]);
      setItems((prev) =>
        prev.map((c) => (c.id === id ? { ...c, copies: c.copies + 1 } : c))
      );
    } catch {
      // ignore
    }
  }

  const filtered = items.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.creator.toLowerCase().includes(search.toLowerCase()) ||
      (c.tags || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe9]">
          Community Library
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm text-[#a7b5a6]">
          Discover, share, and import custom castaways published by the Simvivor
          community.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 text-xs">
          <span className="rounded-xl border border-[#D49B2A]/40 bg-[#223A21]/70 px-3.5 py-2 font-semibold text-[#f2efe9]">
            Browse Castaways ({items.length})
          </span>
        </div>

        <div className="relative w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#7c8e7b]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search community characters..."
            className="torch-input w-full rounded-xl pl-8 pr-3 py-2 text-xs text-[#f2efe9]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="torch-glass rounded-2xl p-12 text-center space-y-2">
          <p className="text-sm font-semibold text-[#f2efe9]">
            Community Library is empty
          </p>
          <p className="text-xs text-[#a7b5a6]">
            Select a castaway in the Characters tab and click the Globe icon to
            publish them here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((c) => {
            const imported = importedIds.includes(c.id);
            return (
              <div
                key={c.id}
                className="torch-glass rounded-2xl p-4 space-y-3 flex flex-col"
              >
                <div className="relative aspect-square w-full rounded-xl bg-[#142214] border border-[#D49B2A]/40 overflow-hidden flex items-center justify-center text-3xl font-bold text-[#D49B2A]">
                  {c.image_url ? (
                    <img
                      src={c.image_url}
                      alt={c.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    c.name[0]?.toUpperCase()
                  )}
                  {c.tags && (
                    <span className="absolute bottom-2 left-2 rounded-lg bg-[#0d170e]/85 border border-[#D49B2A]/40 px-2 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
                      {c.tags}
                    </span>
                  )}
                </div>

                <div>
                  <p className="text-sm font-bold text-[#f2efe9] truncate">
                    {c.name}
                  </p>
                  <p className="text-[11px] text-[#a7b5a6] truncate">
                    by @{c.creator} Â· {c.copies} copies
                  </p>
                </div>

                <div className="flex justify-between text-[10px] font-mono text-[#c4cfc3]">
                  <span className="text-[#D49B2A]">PHY {c.physical}/10</span>
                  <span className="text-[#8fb891]">SOC {c.social}/10</span>
                  <span className="text-[#C84B22]">STR {c.strategy}/10</span>
                </div>

                <button
                  type="button"
                  disabled={imported}
                  onClick={() => handleImport(c.id)}
                  className="mt-auto w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D49B2A]/40 bg-[#223A21]/60 hover:bg-[#223A21] py-2 text-xs font-semibold text-[#f2efe9] transition disabled:opacity-60"
                >
                  {imported ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#8fb891]" />
                      Added to Roster
                    </>
                  ) : (
                    "+ Add to My Roster"
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
