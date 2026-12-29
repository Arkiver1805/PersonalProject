"use client";

import React, { useEffect, useState } from "react";
import {
  Shuffle,
  Trash2,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  ImagePlus,
  Sliders,
} from "lucide-react";
import type { CharacterRecord } from "./CharactersView";
import { LOCATIONS } from "./locations";

interface TribeConfig {
  id: number;
  name: string;
  color: string;
  logoUrl: string;
  members: CharacterRecord[];
}

const TRIBE_PALETTE = [
  { name: "Crimson Coral", hex: "#E11D48" },
  { name: "Terracotta", hex: "#C84B22" },
  { name: "Ochre Gold", hex: "#D49B2A" },
  { name: "Moss Olive", hex: "#4B724D" },
  { name: "Ocean Teal", hex: "#2D8B8B" },
  { name: "Royal Violet", hex: "#8B5CF6" },
];

export interface SimLocation {
  id: string;
  name: string;
  tags: string[];
  description: string;
  image: string; // Place your downloaded photos in public/images/locations/
  overlayColor: string; // Matches each biome's mood while keeping text readable
  modifiers: {
    shelter: "Easy" | "Moderate" | "Hard";
    foraging: "Low" | "Moderate" | "High";
    waterAccess: "Abundant" | "Limited" | "Scarce";
    weatherRisk: string;
  };
}

export const SIM_LOCATIONS: SimLocation[] = [
  {
    id: "tropical-island",
    name: "Tropical Island",
    tags: ["HUMID", "COASTAL", "MONSOON"],
    description:
      "White-sand beaches, turquoise lagoons, and sudden tropical squalls. Castaways must balance shelter-building against ocean foraging while navigating hidden coves.",
    image: "/images/locations/tropical-island.jpg",
    overlayColor: "rgba(16, 42, 34, 0.88)",
    modifiers: {
      shelter: "Moderate",
      foraging: "High",
      waterAccess: "Limited",
      weatherRisk: "Monsoon Squalls",
    },
  },
  {
    id: "dense-jungle",
    name: "Dense Jungle",
    tags: ["STEAMY", "CANOPY", "WILDLIFE"],
    description:
      "Thick emerald canopy, winding riverbeds, and relentless humidity. Secret trails make idol hunts treacherous and camp paranoia run high.",
    image: "/images/locations/dense-jungle.jpg",
    overlayColor: "rgba(18, 46, 22, 0.88)",
    modifiers: {
      shelter: "Moderate",
      foraging: "Moderate",
      waterAccess: "Abundant",
      weatherRisk: "Heavy Rain & Dampness",
    },
  },
  {
    id: "scorching-outback",
    name: "Scorching Outback",
    tags: ["ARID", "DUSTY", "EXTREME HEAT"],
    description:
      "Red-earth canyons, sparse waterholes, and blistering midday sun. Physical endurance is tested to the limit before tribal council.",
    image: "/images/locations/scorching-outback.jpg",
    overlayColor: "rgba(58, 28, 18, 0.88)",
    modifiers: {
      shelter: "Hard",
      foraging: "Low",
      waterAccess: "Scarce",
      weatherRisk: "Heatwaves",
    },
  },
  {
    id: "arid-desert",
    name: "Arid Desert",
    tags: ["DRY", "WINDSWEPT", "FREEZING NIGHTS"],
    description:
      "Endless golden dunes where temperatures plummet after sundown. Only the most resourceful strategists survive the elements.",
    image: "/images/locations/arid-desert.jpg",
    overlayColor: "rgba(52, 38, 14, 0.88)",
    modifiers: {
      shelter: "Hard",
      foraging: "Low",
      waterAccess: "Scarce",
      weatherRisk: "Sandstorms & Cold Nights",
    },
  },
  {
    id: "pine-coastline",
    name: "Pine Coastline",
    tags: ["TEMPERATE", "TIMBER", "TIDAL"],
    description:
      "Pebble beaches backed by evergreen forests. Plenty of firewood and shellfish keep tribes going, though cold rain and heavy fog test camp morale.",
    image: "/images/locations/pine-coastline.jpg",
    overlayColor: "rgba(18, 32, 34, 0.88)",
    modifiers: {
      shelter: "Easy",
      foraging: "Moderate",
      waterAccess: "Abundant",
      weatherRisk: "Cold Rain & Fog",
    },
  },
  {
    id: "limestone-coves",
    name: "Limestone Coves",
    tags: ["COASTAL", "SHELTERED", "CLEAR WATER"],
    description:
      "Karst sea cliffs surrounding calm turquoise bays and hidden beaches. Natural rock overhangs make strong shelters, while reef fishing keeps tribes fed.",
    image: "/images/locations/limestone-coves.jpg",
    overlayColor: "rgba(14, 38, 42, 0.88)",
    modifiers: {
      shelter: "Easy",
      foraging: "High",
      waterAccess: "Limited",
      weatherRisk: "High Tides",
    },
  },
  {
    id: "bamboo-riverbank",
    name: "Bamboo Riverbank",
    tags: ["TROPICAL", "FRESHWATER", "RESOURCE-RICH"],
    description:
      "Wide riverbanks lined with towering bamboo groves. Fast-growing timber makes shelter construction easy, while rising water levels force smart camp placement.",
    image: "/images/locations/bamboo-riverbank.jpg",
    overlayColor: "rgba(22, 42, 24, 0.88)",
    modifiers: {
      shelter: "Easy",
      foraging: "High",
      waterAccess: "Abundant",
      weatherRisk: "Flash Flooding",
    },
  },
  {
    id: "savanna-riverbed",
    name: "Savanna Riverbed",
    tags: ["DRY", "SEASONAL", "WILDLIFE"],
    description:
      "Sun-baked scrubland clustered around a permanent watering hole. Scarce shade and open sightlines make camp life tense, with no easy place for quiet talks.",
    image: "/images/locations/savanna-riverbed.jpg",
    overlayColor: "rgba(48, 34, 18, 0.88)",
    modifiers: {
      shelter: "Moderate",
      foraging: "Moderate",
      waterAccess: "Limited",
      weatherRisk: "Dry Winds & Dust",
    },
  },
];

const DEFAULT_TRIBES: TribeConfig[] = [
  { id: 1, name: "Tribe 1", color: "#4B724D", logoUrl: "", members: [] },
  { id: 2, name: "Tribe 2", color: "#D49B2A", logoUrl: "", members: [] },
  { id: 3, name: "Tribe 3", color: "#C84B22", logoUrl: "", members: [] },
];

export interface PhaseWeights {
  physical: number;
  social: number;
  strategic: number;
  chaos: number;
}

export interface FormulaWeights {
  preMerge: PhaseWeights;
  merge: PhaseWeights;
  ftc: PhaseWeights;
}

export interface SimulationSetup {
  seasonName: string;
  seasonLogoUrl?: string;
  seasonFormat: "newbie" | "returnee" | "mixed";
  tribes: TribeConfig[];
  mergeAt: number;
  mergeColor?: string;
  mergeName?: string;
  challengeStyle: string;
  idolsEnabled: boolean;
  preExistingRelationships?: boolean;
  predictedWinnerId: string;
  hostName?: string;
  locationTheme?: string;
  juryMode?: "vote_winner" | "vote_eliminate";
  finalFormat?: "final2" | "final3" | "final4" | "random";
  shotInTheDark?: boolean;
  exileIsland?: boolean;
  tribeSwaps?: boolean;
  formulaWeights?: FormulaWeights;
}

export default function SimulationsView({
  autoRandomize = false,
  onStartRoundByRound,
}: {
  autoRandomize?: boolean;
  onStartRoundByRound?: (setup: SimulationSetup) => void;
}) {
  const [setupStep, setSetupStep] = useState<"cast" | "settings" | "location">("cast");
  const [tribeCount, setTribeCount] = useState<1 | 2 | 3>(2);
  const [seasonLogoUrl, setSeasonLogoUrl] = useState("");
  const [locationTheme, setLocationTheme] = useState("tropical-island");
  const [juryMode, setJuryMode] = useState<"vote_winner" | "vote_eliminate">("vote_winner");
  const [finalFormat, setFinalFormat] = useState<"final2" | "final3" | "final4" | "random">("final3");
  const [shotInTheDark, setShotInTheDark] = useState(false);
  const [exileIsland, setExileIsland] = useState(false);
  const [tribeSwaps, setTribeSwaps] = useState(true);
  const [castSize, setCastSize] = useState<number>(18);
  const [castSizeInput, setCastSizeInput] = useState<string>("18");
  const [formulaTab, setFormulaTab] = useState<"preMerge" | "merge" | "ftc">(
    "preMerge"
  );
  const [formulaWeights, setFormulaWeights] = useState<FormulaWeights>({
    preMerge: { physical: 45, social: 35, strategic: 20, chaos: 15 },
    merge: { physical: 40, social: 35, strategic: 25, chaos: 15 },
    ftc: { physical: 20, social: 45, strategic: 35, chaos: 10 },
  });
  const [seasonName, setSeasonName] = useState("");
  const [hostId, setHostId] = useState("default");
  const [hostSearch, setHostSearch] = useState("");
  const [seasonFormat, setSeasonFormat] = useState<"newbie" | "returnee" | "mixed">(
    "newbie"
  );
  const [mergeAt, setMergeAt] = useState(10);
  const [mergeColor, setMergeColor] = useState("#D49B2A");
  const [mergeName, setMergeName] = useState("Merged Tribe");
  const [challengeStyle, setChallengeStyle] = useState("Balanced");
  const [idolsEnabled, setIdolsEnabled] = useState(true);
  const [preExistingRelationships, setPreExistingRelationships] = useState(true);
  const [predictedWinnerId, setPredictedWinnerId] = useState("");
  const [universeName, setUniverseName] = useState("");
  const [tribes, setTribes] = useState<TribeConfig[]>(DEFAULT_TRIBES);
  const [allCharacters, setAllCharacters] = useState<CharacterRecord[]>([]);
  const [poolSearch, setPoolSearch] = useState("");
  const [poolGender, setPoolGender] = useState("all");
  const [poolSort, setPoolSort] = useState("az");
  const [castGroupFilter, setCastGroupFilter] = useState("all");
  const [castGroups, setCastGroups] = useState<
    { id: string; name: string; memberIds: string[] }[]
  >([]);
  const [tribePresets, setTribePresets] = useState<
    { id: string; name: string; color: string; memberIds?: string[] }[]
  >([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("simvivor_cast_groups");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCastGroups(parsed);
      }
      const presetRaw = localStorage.getItem("simvivor_tribe_presets");
      if (presetRaw) {
        const parsed = JSON.parse(presetRaw);
        if (Array.isArray(parsed)) setTribePresets(parsed);
      }
    } catch {
      // ignore
    }
  }, []);
  const [previewChar, setPreviewChar] = useState<CharacterRecord | null>(null);
  const [draggedChar, setDraggedChar] = useState<CharacterRecord | null>(null);

  useEffect(() => {
    if (setupStep !== "location") return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") {
        setLocationTheme((prev) => {
          const idx = LOCATIONS.findIndex((l) => l.id === prev);
          const cur = idx >= 0 ? idx : 0;
          return LOCATIONS[(cur - 1 + LOCATIONS.length) % LOCATIONS.length].id;
        });
      } else if (e.key === "ArrowRight") {
        setLocationTheme((prev) => {
          const idx = LOCATIONS.findIndex((l) => l.id === prev);
          const cur = idx >= 0 ? idx : 0;
          return LOCATIONS[(cur + 1) % LOCATIONS.length].id;
        });
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setupStep]);

  useEffect(() => {
    fetch("/api/characters")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.characters)) {
          setAllCharacters(data.characters);
          if (autoRandomize && data.characters.length > 0) {
            assignRandomly(data.characters, tribeCount);
          }
        }
      })
      .catch(() => { });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRandomize]);

  const assignedIds = new Set(
    tribes.slice(0, tribeCount).flatMap((t) => t.members.map((m) => m.id))
  );
  const filteredCharacters = allCharacters.filter((c) => {
    if (hostId !== "default" && c.id === hostId) return false;
    if (
      poolSearch.trim() &&
      !c.name.toLowerCase().includes(poolSearch.toLowerCase())
    ) {
      return false;
    }
    if (castGroupFilter !== "all") {
      const group = castGroups.find((g) => g.id === castGroupFilter);
      if (group && !group.memberIds.includes(c.id)) return false;
    }
    if (poolGender !== "all" && (c.gender || "") !== poolGender) {
      return false;
    }
    return true;
  });
  const pool = filteredCharacters
    .filter((c) => !assignedIds.has(c.id))
    .sort((a, b) => {
      if (poolSort === "az") return a.name.localeCompare(b.name);
      if (poolSort === "za") return b.name.localeCompare(a.name);
      if (poolSort === "age-asc") return (a.age ?? 999) - (b.age ?? 999);
      if (poolSort === "age-desc") return (b.age ?? 0) - (a.age ?? 0);
      if (poolSort === "phy") return b.physical - a.physical;
      if (poolSort === "soc") return b.social - a.social;
      if (poolSort === "str") return b.strategy - a.strategy;
      return 0;
    });
  const allAssigned = tribes
    .slice(0, tribeCount)
    .flatMap((t) => t.members);

  function assignRandomly(
    chars: CharacterRecord[],
    count: 1 | 2 | 3,
    limit: number = castSize
  ) {
    const shuffled = [...chars]
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.max(2, limit));
    setTribes((prev) =>
      prev.map((t, idx) => {
        if (idx >= count) return { ...t, members: [] };
        return {
          ...t,
          members: shuffled.filter((_, cIdx) => cIdx % count === idx),
        };
      })
    );
  }

  function handleClearAll() {
    setTribes((prev) => prev.map((t) => ({ ...t, members: [] })));
  }

  function handleDropOnTribe(tribeId: number) {
    if (!draggedChar) return;
    setTribes((prev) =>
      prev.map((t) => {
        const without = t.members.filter((m) => m.id !== draggedChar.id);
        if (t.id === tribeId) {
          return { ...t, members: [...without, draggedChar] };
        }
        return { ...t, members: without };
      })
    );
    setDraggedChar(null);
  }

  function handleDropOnPool() {
    if (!draggedChar) return;
    setTribes((prev) =>
      prev.map((t) => ({
        ...t,
        members: t.members.filter((m) => m.id !== draggedChar.id),
      }))
    );
    setDraggedChar(null);
  }

  function updateTribe(
    tribeId: number,
    patch: Partial<Pick<TribeConfig, "name" | "color" | "logoUrl">>
  ) {
    setTribes((prev) => {
      if (patch.color) {
        const chosen = patch.color.toLowerCase();
        const takenByOther = prev
          .slice(0, tribeCount)
          .some((t) => t.id !== tribeId && t.color.toLowerCase() === chosen);
        if (takenByOther) return prev;
      }
      return prev.map((t) => (t.id === tribeId ? { ...t, ...patch } : t));
    });
  }

  function handleTribeLogo(
    tribeId: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateTribe(tribeId, { logoUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  const activeTribes = tribes.slice(0, tribeCount);
  const hasEmptyTribe = activeTribes.some((t) => t.members.length === 0);
  const canProceedToSettings = allAssigned.length >= 2 && !hasEmptyTribe;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe9]">
            New Simulation
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[#a7b5a6]">
            {setupStep === "cast"
              ? "Step 1: Pick your cast, customize tribes, and assign contestants."
              : setupStep === "settings"
                ? "Step 2: Configure season rules, twists, and predict the winner."
                : "Step 3: Choose the season location and start the simulation."}
          </p>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setSetupStep("cast")}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-semibold transition ${setupStep === "cast"
              ? "border-[#D49B2A] bg-[#D49B2A]/20 text-[#D49B2A]"
              : "border-[#4B724D]/45 bg-[#142214]/70 text-[#a7b5a6] hover:border-[#D49B2A]/50"
              }`}
          >
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#142214] text-[10px]">
              {setupStep !== "cast" ? <Check className="h-2.5 w-2.5 text-[#D49B2A]" /> : "1"}
            </span>
            Pick a Cast
          </button>
          <span className="text-[#4B724D]">/</span>
          <button
            type="button"
            disabled={!canProceedToSettings}
            onClick={() => setSetupStep("settings")}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-semibold transition disabled:opacity-45 disabled:cursor-not-allowed ${setupStep === "settings"
              ? "border-[#D49B2A] bg-[#D49B2A]/20 text-[#D49B2A]"
              : "border-[#4B724D]/45 bg-[#142214]/70 text-[#a7b5a6] hover:border-[#D49B2A]/50"
              }`}
          >
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#142214] text-[10px]">
              {setupStep === "location" ? <Check className="h-2.5 w-2.5 text-[#D49B2A]" /> : "2"}
            </span>
            Season Settings
          </button>
          <span className="text-[#4B724D]">/</span>
          <button
            type="button"
            disabled={!canProceedToSettings}
            onClick={() => setSetupStep("location")}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-semibold transition disabled:opacity-45 disabled:cursor-not-allowed ${setupStep === "location"
              ? "border-[#D49B2A] bg-[#D49B2A]/20 text-[#D49B2A]"
              : "border-[#4B724D]/45 bg-[#142214]/70 text-[#a7b5a6] hover:border-[#D49B2A]/50"
              }`}
          >
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#142214] text-[10px]">
              3
            </span>
            Location
          </button>
        </div>
      </div>

      {setupStep === "settings" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#4B724D]/35 bg-[#142214]/60 px-3.5 py-2 text-xs">
            <div className="flex items-center gap-2 text-[#a7b5a6]">
              <span className="font-semibold text-[#f2efe9]">Cast Finalized:</span>
              <span>
                {allAssigned.length} Castaway{allAssigned.length === 1 ? "" : "s"} across{" "}
                {tribeCount} Tribes
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSetupStep("cast")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#4B724D]/45 bg-[#142214]/80 hover:border-[#D49B2A]/60 px-2.5 py-1 text-xs font-semibold text-[#f2efe9] transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Cast
            </button>
          </div>

          {/* Config Bar */}
          <div className="torch-glass rounded-2xl p-4 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                  Season Name &amp; Logo
                </p>
                <div className="flex items-center gap-1.5">
                  <label
                    title="Upload Season Logo"
                    className="relative h-8 w-8 shrink-0 rounded-lg border border-[#4B724D]/45 bg-[#142214]/70 hover:border-[#D49B2A]/60 flex items-center justify-center cursor-pointer overflow-hidden transition"
                  >
                    {seasonLogoUrl ? (
                      <img
                        src={seasonLogoUrl}
                        alt="Season Logo"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-[10px] font-bold text-[#a7b5a6]">+</span>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === "string") {
                            setSeasonLogoUrl(reader.result);
                          }
                        };
                        reader.readAsDataURL(file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={seasonName}
                    onChange={(e) => setSeasonName(e.target.value)}
                    placeholder="e.g., Island of Strife"
                    className="torch-input rounded-lg px-3 py-1.5 text-xs text-[#f2efe9] w-full"
                  />
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                  Season Host
                </p>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={hostSearch}
                    onChange={(e) => setHostSearch(e.target.value)}
                    placeholder="Search..."
                    className="torch-input rounded-lg px-2.5 py-1.5 text-xs text-[#f2efe9] w-24 shrink-0"
                  />
                  <select
                    value={hostId}
                    onChange={(e) => setHostId(e.target.value)}
                    className="torch-input rounded-lg px-2.5 py-1.5 text-xs text-[#f2efe9] flex-1 min-w-0"
                  >
                    <option value="default">Jeff Probst (Default)</option>
                    {allCharacters
                      .filter(
                        (c) =>
                          !assignedIds.has(c.id) &&
                          (!hostSearch.trim() ||
                            c.name
                              .toLowerCase()
                              .includes(hostSearch.toLowerCase()))
                      )
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                  Season Format
                </p>
                <select
                  value={seasonFormat}
                  onChange={(e) =>
                    setSeasonFormat(e.target.value as "newbie" | "returnee" | "mixed")
                  }
                  className="torch-input rounded-lg px-3 py-1.5 text-xs text-[#f2efe9] w-full"
                >
                  <option value="newbie">Newbie Season</option>
                  <option value="returnee">Returnee Season</option>
                  <option value="mixed">Mixed Season</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                  Merge / Jury At (Players Left)
                </p>
                <input
                  type="number"
                  min={2}
                  max={24}
                  value={mergeAt}
                  onChange={(e) =>
                    setMergeAt(Math.max(2, Math.min(24, Number(e.target.value) || 2)))
                  }
                  className="torch-input w-full rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                />
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                  Merge Tribe &amp; Color
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={mergeName}
                    onChange={(e) => setMergeName(e.target.value)}
                    placeholder="Merged Tribe"
                    className="torch-input flex-1 min-w-0 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                  />
                  <input
                    type="color"
                    value={mergeColor}
                    onChange={(e) => setMergeColor(e.target.value)}
                    className="h-8 w-10 shrink-0 cursor-pointer rounded-lg border border-[#4B724D]/40 bg-[#142214] p-0.5"
                    title="Pick Merged Tribe color"
                  />
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                  Challenge Style
                </p>
                <select
                  value={challengeStyle}
                  onChange={(e) => setChallengeStyle(e.target.value)}
                  className="torch-input rounded-lg px-3 py-1.5 text-xs text-[#f2efe9] w-full"
                >
                  <option value="Balanced">Balanced</option>
                  <option value="Physical Heavy">Physical Heavy</option>
                  <option value="Puzzle Heavy">Puzzle Heavy</option>
                  <option value="Endurance / Balance">Endurance / Balance</option>
                  <option value="Social / Memory">Social / Memory</option>
                  <option value="Obstacle Course">Obstacle Course</option>
                  <option value="Water / Swimming">Water / Swimming</option>
                  <option value="Random Each Round">Random Each Round</option>
                </select>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                  Predict Winner
                </p>
                <select
                  value={predictedWinnerId}
                  onChange={(e) => setPredictedWinnerId(e.target.value)}
                  className="torch-input rounded-lg px-3 py-1.5 text-xs text-[#f2efe9] w-full"
                >
                  {allAssigned.length === 0 ? (
                    <option>Assign castaways first...</option>
                  ) : (
                    allAssigned.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-3 border-t border-[#4B724D]/25">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 flex-1">
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#4B724D]/30 bg-[#142214]/45 px-3 py-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                    Hidden Immunity Idol
                  </span>
                  <button
                    type="button"
                    onClick={() => setIdolsEnabled((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${idolsEnabled
                      ? "border-[#D49B2A]/50 bg-[#D49B2A]/15 text-[#D49B2A]"
                      : "border-[#4B724D]/40 bg-[#142214]/60 text-[#a7b5a6]"
                      }`}
                  >
                    {idolsEnabled ? "Enabled" : "Disabled"}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#4B724D]/30 bg-[#142214]/45 px-3 py-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                    Pre-Existing Relationships
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreExistingRelationships((prev) => !prev)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${preExistingRelationships
                      ? "border-[#D49B2A] bg-[#D49B2A]/20 text-[#D49B2A]"
                      : "border-[#4B724D]/40 bg-[#142214]/70 text-[#a7b5a6]"
                      }`}
                  >
                    {preExistingRelationships ? "Enabled" : "Disabled"}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#4B724D]/30 bg-[#142214]/45 px-3 py-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                    Jury
                  </span>
                  <select
                    value={juryMode}
                    onChange={(e) => {
                      const nextMode = e.target.value as "vote_winner" | "vote_eliminate";
                      setJuryMode(nextMode);
                      if (nextMode === "vote_winner" && finalFormat === "final4") {
                        setFinalFormat("final3");
                      } else if (nextMode === "vote_eliminate" && finalFormat === "final2") {
                        setFinalFormat("final3");
                      }
                    }}
                    className="torch-input rounded-lg px-2.5 py-1 text-xs text-[#f2efe9]"
                  >
                    <option value="vote_winner">Vote for Winner</option>
                    <option value="vote_eliminate">Vote to Eliminate</option>
                  </select>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#4B724D]/30 bg-[#142214]/45 px-3 py-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                    Final
                  </span>
                  <select
                    value={finalFormat}
                    onChange={(e) =>
                      setFinalFormat(
                        e.target.value as "final2" | "final3" | "final4" | "random"
                      )
                    }
                    className="torch-input rounded-lg px-2.5 py-1 text-xs text-[#f2efe9]"
                  >
                    {juryMode === "vote_winner" ? (
                      <>
                        <option value="final3">Final 3</option>
                        <option value="final2">Final 2</option>
                        <option value="random">Randomized</option>
                      </>
                    ) : (
                      <>
                        <option value="final4">Final 4</option>
                        <option value="final3">Final 3</option>
                        <option value="random">Randomized</option>
                      </>
                    )}
                  </select>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#4B724D]/30 bg-[#142214]/45 px-3 py-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                    Shot in the Dark
                  </span>
                  <button
                    type="button"
                    onClick={() => setShotInTheDark((v) => !v)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${shotInTheDark
                      ? "border-[#D49B2A] bg-[#D49B2A]/20 text-[#D49B2A]"
                      : "border-[#4B724D]/40 bg-[#142214]/70 text-[#a7b5a6]"
                      }`}
                  >
                    {shotInTheDark ? "On" : "Off"}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#4B724D]/30 bg-[#142214]/45 px-3 py-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                    Exile Island
                  </span>
                  <button
                    type="button"
                    onClick={() => setExileIsland((v) => !v)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${exileIsland
                      ? "border-[#D49B2A] bg-[#D49B2A]/20 text-[#D49B2A]"
                      : "border-[#4B724D]/40 bg-[#142214]/70 text-[#a7b5a6]"
                      }`}
                  >
                    {exileIsland ? "On" : "Off"}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#4B724D]/30 bg-[#142214]/45 px-3 py-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                    Tribe Swaps
                  </span>
                  <button
                    type="button"
                    onClick={() => setTribeSwaps((v) => !v)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${tribeSwaps
                      ? "border-[#D49B2A] bg-[#D49B2A]/20 text-[#D49B2A]"
                      : "border-[#4B724D]/40 bg-[#142214]/70 text-[#a7b5a6]"
                      }`}
                  >
                    {tribeSwaps ? "On" : "Off"}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 self-end lg:self-auto">
                <button
                  type="button"
                  onClick={() => setSetupStep("location")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition"
                >
                  Next: Location
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Finalized Cast Preview */}
          <div className={`grid grid-cols-1 gap-4 ${tribeCount === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}>
            {activeTribes.map((tribe) => (
              <div
                key={tribe.id}
                className="rounded-2xl border p-4 space-y-3 transition"
                style={{
                  borderColor: `${tribe.color}88`,
                  background: `linear-gradient(160deg, ${tribe.color}24 0%, rgba(12, 18, 13, 0.9) 100%)`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {tribe.logoUrl ? (
                      <img
                        src={tribe.logoUrl}
                        alt={tribe.name}
                        className="h-6 w-6 rounded-md object-cover border shrink-0"
                        style={{ borderColor: tribe.color }}
                      />
                    ) : (
                      <span
                        className="h-3.5 w-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: tribe.color }}
                      />
                    )}
                    <h3
                      className="text-sm font-bold truncate"
                      style={{ color: tribe.color }}
                    >
                      {tribe.name}
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-[#a7b5a6] shrink-0">
                    {tribe.members.length} Castaway{tribe.members.length === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 gap-2">
                  {tribe.members.map((member) => {
                    const isPredicted = predictedWinnerId === member.id;
                    return (
                      <div
                        key={member.id}
                        className={`rounded-xl border p-1.5 flex flex-col items-center text-center gap-1 transition ${isPredicted ? "border-[#D49B2A] bg-[#D49B2A]/15" : ""
                          }`}
                        style={
                          isPredicted
                            ? undefined
                            : {
                              borderColor: `${tribe.color}44`,
                              backgroundColor: `${tribe.color}12`,
                            }
                        }
                      >
                        {member.image_url ? (
                          <img
                            src={member.image_url}
                            alt={member.name}
                            className="h-12 w-12 rounded-lg object-cover border border-[#4B724D]/30"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-lg border border-[#4B724D]/30 bg-[#142214] flex items-center justify-center text-xs font-bold text-[#a7b5a6]">
                            {member.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <p className="text-[10px] font-medium text-[#f2efe9] leading-tight line-clamp-2 w-full">
                          {member.name}
                        </p>
                        {isPredicted && (
                          <span className="rounded-full bg-[#D49B2A]/25 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-[#D49B2A]">
                            Winner Pick
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Simulation Formula Weights (Pre-Merge, Merge, FTC) */}
          <div className="torch-glass rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-[#D49B2A]" />
                <div>
                  <h2 className="text-sm font-bold text-[#f2efe9]">
                    Simulation Formula Weights
                  </h2>
                  <p className="text-[11px] text-[#a7b5a6]">
                    Customize what castaways value or target in each phase of the
                    game.
                  </p>
                </div>
              </div>

              <div className="inline-flex rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 p-1 text-xs">
                {(
                  [
                    { id: "preMerge", label: "Pre-Merge" },
                    { id: "merge", label: "Merge" },
                    { id: "ftc", label: "FTC" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFormulaTab(tab.id)}
                    className={`rounded-lg px-3 py-1 font-medium transition ${formulaTab === tab.id
                      ? "bg-[#C84B22] text-white"
                      : "text-[#a7b5a6] hover:text-[#f2efe9]"
                      }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const active = formulaWeights[formulaTab];
              const updateWeight = (key: keyof PhaseWeights, val: number) =>
                setFormulaWeights((prev) => ({
                  ...prev,
                  [formulaTab]: { ...prev[formulaTab], [key]: val },
                }));
              return (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
                  <div className="space-y-2.5 text-xs">
                    {[
                      {
                        key: "physical" as const,
                        label:
                          formulaTab === "preMerge"
                            ? "Physical Weight (Tribe Strength / Keep)"
                            : formulaTab === "merge"
                              ? "Physical Weight (Immunity Threat)"
                              : "Physical Weight (Challenge Wins)",
                        val: active.physical,
                      },
                      {
                        key: "social" as const,
                        label:
                          formulaTab === "ftc"
                            ? "Social Weight (Jury Relationships)"
                            : "Social Weight (Camp Bonds)",
                        val: active.social,
                      },
                      {
                        key: "strategic" as const,
                        label: "Strategic Weight (Blindsides & Idols)",
                        val: active.strategic,
                      },
                      {
                        key: "chaos" as const,
                        label: "Chaos / RNG Factor (Unpredictability)",
                        val: active.chaos,
                      },
                    ].map((w) => (
                      <div key={w.key} className="space-y-1">
                        <div className="flex justify-between">
                          <span className="text-[#c4cfc3]">{w.label}</span>
                          <span className="font-mono font-bold text-[#D49B2A]">
                            {w.val}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={w.val}
                          onChange={(e) =>
                            updateWeight(w.key, Number(e.target.value))
                          }
                          className="w-full accent-[#C84B22]"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 p-4 space-y-2 text-[11px]">
                    <p className="font-bold text-[#f2efe9]">
                      {formulaTab === "preMerge"
                        ? "Pre-Merge Elimination Risk Formula"
                        : formulaTab === "merge"
                          ? "Merge Elimination Risk Formula"
                          : "Final Tribal Council Jury Score Formula"}
                    </p>
                    {formulaTab === "preMerge" && (
                      <>
                        <p className="font-mono text-[#c4cfc3]">
                          (10 - PHY)&times;{active.physical}% + (10 - SOC)&times;
                          {active.social}% - STR&times;{active.strategic}% + Rivals
                          - Allies &plusmn; {active.chaos}% Chaos
                        </p>
                        <p className="text-[#8fb891]">
                          Team-based phase: tribe challenges and early camp dynamics
                          shape who is kept or targeted.
                        </p>
                      </>
                    )}
                    {formulaTab === "merge" && (
                      <>
                        <p className="font-mono text-[#c4cfc3]">
                          (PHY&times;{active.physical}% + STR&times;
                          {active.strategic}% + Resume) - SOC&times;{active.social}% -
                          Allies &plusmn; {active.chaos}% Chaos
                        </p>
                        <p className="text-[#D49B2A]">
                          Individual phase: immunity threats, strategic players, and
                          social bonds drive the vote.
                        </p>
                      </>
                    )}
                    {formulaTab === "ftc" && (
                      <>
                        <p className="font-mono text-[#c4cfc3]">
                          PHY&times;{active.physical}% + SOC&times;{active.social}%
                          + STR&times;{active.strategic}% + Jury Allies &plusmn;{" "}
                          {active.chaos}% Chaos
                        </p>
                        <p className="text-[#f2ca68]">
                          Final vote: the jury weighs each finalist&apos;s physical,
                          social, and strategic game.
                        </p>
                      </>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Returnee Universe Panel */}
          {(seasonFormat === "returnee" || seasonFormat === "mixed") && (
            <div className="torch-glass rounded-2xl p-4 space-y-2.5 border-[#D49B2A]/35">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#D49B2A]">
                    Returnee Universe &amp; Prior Seasons
                  </p>
                  <p className="text-[11px] text-[#a7b5a6]">
                    Group this season into a shared universe so prior castaway
                    interactions carry over.
                  </p>
                </div>
                <input
                  type="text"
                  value={universeName}
                  onChange={(e) => setUniverseName(e.target.value)}
                  placeholder="Universe name (e.g., Prime Timeline)"
                  className="torch-input rounded-lg px-3 py-1.5 text-xs text-[#f2efe9] w-64"
                />
              </div>
              <p className="text-[11px] text-[#a7b5a6]">
                No archived prior seasons in this universe yet. Completed seasons
                will appear here to link.
              </p>
            </div>
          )}

        </>
      )}

      {setupStep === "location" && (() => {
        const currentIdx = Math.max(
          0,
          LOCATIONS.findIndex((l) => l.id === locationTheme)
        );
        const currentLoc = LOCATIONS[currentIdx];
        const prevLoc = () =>
          setLocationTheme(
            LOCATIONS[
              (currentIdx - 1 + LOCATIONS.length) % LOCATIONS.length
            ].id
          );
        const nextLoc = () =>
          setLocationTheme(
            LOCATIONS[(currentIdx + 1) % LOCATIONS.length].id
          );

        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#4B724D]/35 bg-[#142214]/60 px-3.5 py-2 text-xs">
              <div className="flex items-center gap-2 text-[#a7b5a6]">
                <span className="font-semibold text-[#f2efe9]">Selected Location:</span>
                <span>{currentLoc.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setSetupStep("settings")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#4B724D]/45 bg-[#142214]/80 hover:border-[#D49B2A]/60 px-2.5 py-1 text-xs font-semibold text-[#f2efe9] transition"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Settings
              </button>
            </div>

            <div className="torch-glass rounded-2xl p-5 space-y-5">
              <div className="relative min-h-[400px] rounded-2xl border border-[#4B724D]/45 overflow-hidden flex items-center bg-[#0e1611]">
                {/* Right 55% Full-Bleed Photography */}
                {LOCATIONS.map((loc) => (
                  <div
                    key={loc.id}
                    className={`absolute inset-y-0 right-0 w-full lg:w-[58%] bg-cover bg-center transition-opacity duration-300 ${loc.id === locationTheme ? "opacity-100" : "opacity-0 pointer-events-none"
                      }`}
                    style={{ backgroundImage: `url(${loc.image})` }}
                  />
                ))}

                {/* Left-to-Right Dark Olive/Charcoal Blend */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      "linear-gradient(to right, #0e1611 0%, #0e1611 40%, rgba(14, 22, 17, 0.75) 60%, rgba(14, 22, 17, 0) 100%)",
                  }}
                />

                {/* Left 45% Content */}
                <div className="relative z-10 p-6 sm:p-8 w-full lg:w-[48%] space-y-4 transition-opacity duration-300">
                  <span className="inline-block rounded-full border border-[#D49B2A]/45 bg-[#D49B2A]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#D49B2A]">
                    {currentLoc.tags.join(" â€¢ ")}
                  </span>

                  <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f2efe9]">
                    {currentLoc.name}
                  </h2>

                  <p className="text-xs sm:text-sm text-[#d4dfd3] leading-relaxed">
                    {currentLoc.description}
                  </p>

                  {/* 2x2 Stat Badges Grid */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-[11px] pt-1">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#4B724D]/45 bg-[#142214]/80 text-[#a7b5a6] text-xs font-bold">
                        {currentLoc.stats.shelter.value}/5
                      </span>
                      <div>
                        <p className="text-[10px] text-[#a7b5a6]">Shelter Availability</p>
                        <p className="font-semibold text-[#D49B2A]">{currentLoc.stats.shelter.rating}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-emerald-300 text-xs font-bold">
                        {currentLoc.stats.foraging.value}/5
                      </span>
                      <div>
                        <p className="text-[10px] text-[#a7b5a6]">Foraging &amp; Food</p>
                        <p className="font-semibold text-emerald-300">{currentLoc.stats.foraging.rating}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D49B2A]/40 bg-[#D49B2A]/10 text-[#D49B2A] text-xs font-bold">
                        {currentLoc.stats.water.value}/5
                      </span>
                      <div>
                        <p className="text-[10px] text-[#a7b5a6]">Freshwater Access</p>
                        <p className="font-semibold text-[#D49B2A]">{currentLoc.stats.water.rating}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#C84B22]/50 bg-[#C84B22]/15 text-[#f28b66] text-xs font-bold">
                        !
                      </span>
                      <div className="min-w-0">
                        <p className="text-[10px] text-[#a7b5a6]">Environmental Risk</p>
                        <p className="font-semibold text-[#f28b66] truncate">{currentLoc.stats.risk.label}</p>
                      </div>
                    </div>
                    <div className="col-span-2 flex items-center gap-2.5 pt-0.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-black/35 text-[#f2efe9] text-xs font-bold">
                        â˜…
                      </span>
                      <div>
                        <p className="text-[10px] text-[#a7b5a6]">Survival Difficulty</p>
                        <p className="font-semibold text-[#f2efe9]">{currentLoc.stats.difficulty}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 1: Navigation Left + CTA Right */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={prevLoc}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#4B724D]/45 bg-[#142214]/80 hover:border-[#D49B2A]/60 px-3.5 py-2 text-xs font-semibold text-[#f2efe9] transition"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={nextLoc}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#4B724D]/45 bg-[#142214]/80 hover:border-[#D49B2A]/60 px-3.5 py-2 text-xs font-semibold text-[#f2efe9] transition"
                  >
                    Next
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <span className="rounded-lg border border-[#4B724D]/35 bg-[#142214]/70 px-2.5 py-1 text-[11px] text-[#a7b5a6]">
                    {currentIdx + 1} of {LOCATIONS.length} Locations
                  </span>
                  <div className="flex items-center gap-1.5 ml-1">
                    {LOCATIONS.map((loc) => (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => setLocationTheme(loc.id)}
                        aria-label={loc.name}
                        className={`h-2 rounded-full transition-all ${loc.id === locationTheme
                          ? "w-2.5 bg-[#C84B22]"
                          : "w-2 bg-[#4B724D]/50 hover:bg-[#4B724D]"
                          }`}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canProceedToSettings}
                  onClick={() =>
                    onStartRoundByRound?.({
                      seasonName: seasonName.trim() || "Untitled Season",
                      seasonLogoUrl: seasonLogoUrl || undefined,
                      seasonFormat,
                      tribes: activeTribes,
                      mergeAt,
                      mergeColor,
                      mergeName: mergeName.trim() || "Merged Tribe",
                      challengeStyle,
                      idolsEnabled,
                      preExistingRelationships,
                      predictedWinnerId,
                      hostName:
                        hostId === "default"
                          ? "Jeff Probst"
                          : allCharacters.find((c) => c.id === hostId)?.name ||
                          "Jeff Probst",
                      locationTheme,
                      juryMode,
                      finalFormat,
                      shotInTheDark,
                      exileIsland,
                      tribeSwaps,
                      formulaWeights,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  Play Round by Round
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Row 2: Full-Width 8-Column Thumbnail Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 pt-1">
                {LOCATIONS.map((loc) => {
                  const isActive = loc.id === locationTheme;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => setLocationTheme(loc.id)}
                      className={`group relative aspect-[16/10] rounded-xl overflow-hidden border-2 transition ${isActive
                        ? "border-[#D49B2A] shadow-[0_0_14px_rgba(212,155,42,0.45)]"
                        : "border-[#4B724D]/40 opacity-75 hover:opacity-100 hover:border-[#D49B2A]/60"
                        }`}
                    >
                      <div
                        className="h-full w-full bg-cover bg-center transition-transform duration-300 group-hover:scale-105"
                        style={{ backgroundImage: `url(${loc.image})` }}
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-2 py-1.5 text-center">
                        <p className="text-[10px] font-semibold text-[#f2efe9] truncate">
                          {loc.name}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {setupStep === "cast" && (
        <>
          {/* Cast Finalize Bar */}
          <div className="torch-glass rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#f2efe9]">
                  Pick a Cast
                </p>
                <p className="text-[11px] text-[#a7b5a6]">
                  {allAssigned.length < 2
                    ? "Assign at least 2 contestants to tribes below to continue."
                    : hasEmptyTribe
                      ? "Every active tribe needs at least 1 contestant to continue."
                      : `${allAssigned.length} contestant${allAssigned.length === 1 ? "" : "s"} assigned across ${tribeCount} ${tribeCount === 1 ? "tribe" : "tribes"}.`}
                </p>
              </div>
              <select
                value={tribeCount}
                onChange={(e) => setTribeCount(Number(e.target.value) as 1 | 2 | 3)}
                className="rounded-lg border border-[#4B724D]/45 bg-[#142214]/80 px-2.5 py-1.5 text-xs text-[#f2efe9] outline-none focus:border-[#D49B2A]"
              >
                <option value={1}>1 Tribe</option>
                <option value={2}>2 Tribes</option>
                <option value={3}>3 Tribes</option>
              </select>
            </div>

            <button
              type="button"
              disabled={!canProceedToSettings}
              onClick={() => setSetupStep("settings")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition disabled:opacity-45 disabled:cursor-not-allowed"
            >
              Finalize Cast &amp; Settings
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Contestants Pool */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDropOnPool}
            className="torch-glass rounded-2xl p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#f2efe9]">
                  Contestants Pool ({pool.length} Available)
                </p>
                <p className="text-[11px] text-[#a7b5a6]">
                  Drag contestants into tribes below, or use Auto-Assign / Randomize
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#4B724D]/40 bg-[#142214]/70 px-2.5 py-1 text-xs text-[#a7b5a6]">
                  <span>Cast Size</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = Math.max(2, castSize - 1);
                      setCastSize(next);
                      setCastSizeInput(String(next));
                    }}
                    className="h-5 w-5 rounded bg-[#0c140c] text-center text-xs font-bold text-[#f2efe9] hover:bg-[#223A21] transition"
                    title="Decrease cast size"
                  >
                    -
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={castSizeInput}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9]/g, "");
                      setCastSizeInput(raw);
                      const parsed = Number(raw);
                      if (raw !== "" && parsed >= 2) {
                        setCastSize(
                          Math.min(Math.max(2, allCharacters.length), parsed)
                        );
                      }
                    }}
                    onBlur={() => {
                      const maxAllowed = Math.max(2, allCharacters.length);
                      const clamped = Math.max(
                        2,
                        Math.min(maxAllowed, Number(castSizeInput) || castSize)
                      );
                      setCastSize(clamped);
                      setCastSizeInput(String(clamped));
                    }}
                    className="w-10 rounded bg-[#0c140c] px-1 py-0.5 text-center text-xs text-[#f2efe9] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const maxAllowed = Math.max(2, allCharacters.length);
                      const next = Math.min(maxAllowed, castSize + 1);
                      setCastSize(next);
                      setCastSizeInput(String(next));
                    }}
                    className="h-5 w-5 rounded bg-[#0c140c] text-center text-xs font-bold text-[#f2efe9] hover:bg-[#223A21] transition"
                    title="Increase cast size"
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => assignRandomly(filteredCharacters, tribeCount)}
                  disabled={filteredCharacters.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#C84B22]/50 bg-[#C84B22]/20 px-3 py-1.5 text-xs font-medium text-[#f2efe9] disabled:opacity-40"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
                  Auto-Assign
                </button>
                <button
                  type="button"
                  onClick={() => assignRandomly(filteredCharacters, tribeCount)}
                  disabled={filteredCharacters.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#4B724D]/50 bg-[#142214]/70 px-3 py-1.5 text-xs text-[#f2efe9] disabled:opacity-40"
                >
                  <Shuffle className="h-3.5 w-3.5 text-[#D49B2A]" />
                  Randomize Cast
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#4B724D]/50 bg-[#142214]/70 px-3 py-1.5 text-xs text-[#a7b5a6]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear All
                </button>
              </div>
            </div>

            {/* Pool Filter & Sort Bar */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="text"
                value={poolSearch}
                onChange={(e) => setPoolSearch(e.target.value)}
                placeholder="Search pool..."
                className="torch-input rounded-lg px-3 py-1.5 text-xs text-[#f2efe9] w-40"
              />
              <select
                value={castGroupFilter}
                onChange={(e) => setCastGroupFilter(e.target.value)}
                className="torch-input rounded-lg px-2.5 py-1.5 text-xs text-[#f2efe9]"
              >
                <option value="all">All Castaways</option>
                {castGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.memberIds.length})
                  </option>
                ))}
              </select>
              <select
                value={poolGender}
                onChange={(e) => setPoolGender(e.target.value)}
                className="torch-input rounded-lg px-2.5 py-1.5 text-xs text-[#f2efe9]"
              >
                <option value="all">All Genders</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Non-Binary">Non-Binary</option>
                <option value="Other">Other</option>
              </select>
              <select
                value={poolSort}
                onChange={(e) => setPoolSort(e.target.value)}
                className="torch-input rounded-lg px-2.5 py-1.5 text-xs text-[#f2efe9]"
              >
                <option value="az">Sort: Name (AÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“Z)</option>
                <option value="za">Sort: Name (ZÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“A)</option>
                <option value="age-asc">Sort: Age (Youngest)</option>
                <option value="age-desc">Sort: Age (Oldest)</option>
                <option value="phy">Sort: Highest Physical</option>
                <option value="soc">Sort: Highest Social</option>
                <option value="str">Sort: Highest Strategy</option>
              </select>
            </div>

            {pool.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#4B724D]/40 bg-[#0d170e]/50 py-6 text-center text-xs text-[#a7b5a6]">
                {allCharacters.length === 0
                  ? "No castaways created yet. Create characters in the Characters tab first."
                  : "All castaways have been assigned to tribes."}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3 max-h-64 overflow-y-auto pr-1">
                {pool.map((c) => (
                  <div
                    key={c.id}
                    draggable
                    onDragStart={() => setDraggedChar(c)}
                    onClick={() => setPreviewChar(c)}
                    className="rounded-xl border border-[#4B724D]/45 bg-[#142214]/75 p-3 text-center cursor-grab active:cursor-grabbing hover:border-[#D49B2A]/60 transition"
                  >
                    <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-xl bg-[#223A21] border border-[#D49B2A]/40 overflow-hidden text-sm font-bold text-[#D49B2A]">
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
                    <p className="text-xs font-semibold text-[#f2efe9] truncate">
                      {c.name}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Dynamic 2- or 3-Tribe Grid */}
          <div
            className={`grid grid-cols-1 gap-4 ${tribeCount === 3
              ? "xl:grid-cols-3"
              : tribeCount === 2
                ? "xl:grid-cols-2"
                : "xl:grid-cols-1"
              }`}
          >
            {activeTribes.map((tribe) => (
              <div
                key={tribe.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnTribe(tribe.id)}
                className="rounded-2xl border p-4 space-y-3 transition"
                style={{
                  borderColor: `${tribe.color}88`,
                  background: `linear-gradient(160deg, ${tribe.color}24 0%, rgba(12, 18, 13, 0.9) 100%)`,
                }}
              >
                {/* Tribe Header: Optional Logo + Editable Name + Color Picker */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-[160px] flex-1">
                    <label
                      title="Upload Tribe Logo (Optional)"
                      className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-dashed bg-[#0d170e]/70 overflow-hidden hover:opacity-80 transition"
                      style={{ borderColor: tribe.color }}
                    >
                      {tribe.logoUrl ? (
                        <img
                          src={tribe.logoUrl}
                          alt={tribe.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImagePlus
                          className="h-4 w-4"
                          style={{ color: tribe.color }}
                        />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleTribeLogo(tribe.id, e)}
                        className="hidden"
                      />
                    </label>

                    <input
                      type="text"
                      value={tribe.name}
                      onChange={(e) =>
                        updateTribe(tribe.id, { name: e.target.value })
                      }
                      className="bg-transparent text-sm font-bold focus:outline-none border-b border-transparent focus:border-[#D49B2A]/50 min-w-0 flex-1"
                      style={{ color: tribe.color }}
                    />
                    <span className="text-xs font-mono text-[#a7b5a6] shrink-0">
                      ({tribe.members.length})
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {tribePresets.length > 0 && (
                      <select
                        value=""
                        onChange={(e) => {
                          const preset = tribePresets.find((p) => p.id === e.target.value);
                          if (!preset) return;
                          const presetMembers = (preset.memberIds || [])
                            .map((mid) => allCharacters.find((c) => c.id === mid))
                            .filter((c): c is CharacterRecord => Boolean(c));
                          setTribes((prev) =>
                            prev.map((tr) =>
                              tr.id === tribe.id
                                ? {
                                  ...tr,
                                  name: preset.name,
                                  color: preset.color,
                                  members:
                                    presetMembers.length > 0 ? presetMembers : tr.members,
                                }
                                : tr
                            )
                          );
                        }}
                        className="torch-input rounded-lg px-2 py-1 text-[11px] mr-2"
                        style={{ borderColor: `${tribe.color}66`, color: tribe.color }}
                      >
                        <option value="">Load Preset...</option>
                        {tribePresets.map((p) => {
                          const alreadyUsed = activeTribes.some(
                            (other) =>
                              other.id !== tribe.id &&
                              other.name.trim().toLowerCase() === p.name.trim().toLowerCase()
                          );
                          return (
                            <option key={p.id} value={p.id} disabled={alreadyUsed}>
                              {p.name}
                              {p.memberIds && p.memberIds.length > 0
                                ? ` (${p.memberIds.length})`
                                : ""}
                              {alreadyUsed ? " (Used)" : ""}
                            </option>
                          );
                        })}
                      </select>
                    )}
                    {Number(tribeCount) !== 1 && (
                      <div className="flex items-center gap-1 shrink-0">
                        {TRIBE_PALETTE.map((swatch) => {
                          const usedByOther = activeTribes.some(
                            (other) =>
                              other.id !== tribe.id &&
                              other.color.toLowerCase() === swatch.hex.toLowerCase()
                          );
                          return (
                            <button
                              key={swatch.hex}
                              type="button"
                              disabled={usedByOther}
                              title={
                                usedByOther
                                  ? `${swatch.name} (used by another tribe)`
                                  : swatch.name
                              }
                              onClick={() =>
                                updateTribe(tribe.id, { color: swatch.hex })
                              }
                              className={`h-4 w-4 rounded-full transition ${tribe.color.toLowerCase() === swatch.hex.toLowerCase()
                                ? "ring-2 ring-white scale-110"
                                : usedByOther
                                  ? "opacity-20 cursor-not-allowed"
                                  : "opacity-70 hover:opacity-100"
                                }`}
                              style={{ backgroundColor: swatch.hex }}
                            />
                          );
                        })}
                        <input
                          type="color"
                          value={tribe.color}
                          onChange={(e) =>
                            updateTribe(tribe.id, { color: e.target.value })
                          }
                          title="Custom Tribe Color"
                          className="ml-1 h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {tribe.members.length === 0 ? (
                  <div
                    className="rounded-xl border border-dashed h-80 flex items-center justify-center text-center text-xs text-[#a7b5a6]"
                    style={{ borderColor: `${tribe.color}44` }}
                  >
                    Drop contestants here
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 min-h-80 content-start">
                    {tribe.members.map((m) => (
                      <div
                        key={m.id}
                        draggable
                        onDragStart={() => setDraggedChar(m)}
                        onClick={() => setPreviewChar(m)}
                        className="rounded-xl border p-3 text-center space-y-2 cursor-grab hover:brightness-110 transition"
                        style={{
                          borderColor: `${tribe.color}55`,
                          backgroundColor: `${tribe.color}16`,
                        }}
                      >
                        <div
                          className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#223A21] border overflow-hidden text-sm font-bold text-[#f2efe9]"
                          style={{ borderColor: `${tribe.color}88` }}
                        >
                          {m.image_url ? (
                            <img
                              src={m.image_url}
                              alt={m.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            m.name[0]?.toUpperCase()
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#f2efe9] truncate">
                            {m.name}
                          </p>
                          {(m.tags || m.short_desc) && (
                            <p className="text-[10px] text-[#a7b5a6] truncate">
                              {m.tags || m.short_desc}
                            </p>
                          )}
                        </div>
                        <div className="mt-2 grid grid-cols-3 gap-1.5 text-left">
                          {[
                            { label: "PHY", value: m.physical, barColor: "#E06D44" },
                            { label: "SOC", value: m.social, barColor: "#38BDF8" },
                            { label: "STR", value: m.strategy, barColor: "#D49B2A" },
                          ].map((stat) => (
                            <div key={stat.label} className="space-y-0.5">
                              <div className="flex items-center justify-between text-[9px] leading-none">
                                <span className="font-semibold text-[#a7b5a6]">
                                  {stat.label}
                                </span>
                                <span className="font-mono font-bold text-[#f2efe9]">
                                  {stat.value}
                                </span>
                              </div>
                              <div className="h-1 w-full overflow-hidden rounded-full bg-black/35">
                                <div
                                  className="h-full rounded-full transition-all"
                                  style={{
                                    width: `${Math.min(100, Math.max(0, (stat.value / 10) * 100))}%`,
                                    backgroundColor: stat.barColor,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>


          {/* Contestant Stats Preview */}
          {previewChar && (
            <div
              onClick={() => setPreviewChar(null)}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{ height: "min(34rem, 85vh)", maxHeight: "85vh" }}
                className="w-full max-w-md flex flex-col rounded-2xl border border-[#4B724D]/50 bg-[#0d170e] p-6 gap-5 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-[#4B724D]/30 pb-3 shrink-0">
                  <h3 className="text-base font-bold text-[#f2efe9]">
                    Contestant Preview
                  </h3>
                  <button
                    type="button"
                    onClick={() => setPreviewChar(null)}
                    className="text-sm text-[#a7b5a6] hover:text-[#f2efe9] transition"
                  >
                    ÃƒÂ¢Ã…â€œÃ¢â‚¬Â¢
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start overflow-y-auto flex-1 min-h-0 pr-1">
                  <div className="sm:col-span-5 flex flex-col items-center text-center space-y-3">
                    <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-[#223A21] border-2 border-[#D49B2A] overflow-hidden text-2xl font-bold text-[#D49B2A]">
                      {previewChar.image_url ? (
                        <img
                          src={previewChar.image_url}
                          alt={previewChar.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        previewChar.name[0]?.toUpperCase()
                      )}
                    </div>
                    <div>
                      <p className="text-base font-bold text-[#f2efe9]">
                        {previewChar.name}
                      </p>
                      <p className="text-xs text-[#a7b5a6]">
                        {previewChar.short_desc || "Castaway"}
                      </p>
                      {previewChar.tags && (
                        <span className="mt-1.5 inline-block rounded-full border border-[#D49B2A]/40 bg-[#223A21] px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
                          {previewChar.tags}
                        </span>
                      )}
                    </div>
                    <div className="w-full space-y-2 pt-1 text-left">
                      {[
                        { label: "Physical", value: previewChar.physical, color: "bg-[#D49B2A]" },
                        { label: "Social", value: previewChar.social, color: "bg-[#4B724D]" },
                        { label: "Strategy", value: previewChar.strategy, color: "bg-[#C84B22]" },
                      ].map((st) => (
                        <div key={st.label}>
                          <div className="flex justify-between text-[11px] mb-1">
                            <span className="text-[#a7b5a6]">{st.label}</span>
                            <span className="font-bold text-[#f2efe9]">{st.value}/10</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#142214] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${st.color}`}
                              style={{ width: `${st.value * 10}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="sm:col-span-7 space-y-4">
                    <div className="rounded-xl border border-[#4B724D]/30 bg-[#142214]/60 p-3.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#D49B2A] mb-1">
                        Personality
                      </p>
                      <p className="text-xs text-[#a7b5a6] italic leading-relaxed">
                        {previewChar.personality
                          ? `"${previewChar.personality}"`
                          : "No personality description added."}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      {[
                        { label: "Age", value: previewChar.age ? String(previewChar.age) : "ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â" },
                        { label: "Gender", value: previewChar.gender || "ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â" },
                        { label: "Ethnicity", value: previewChar.ethnicity || "ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â" },
                        { label: "Nationality", value: previewChar.nationality || "ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â" },
                        { label: "Sexuality", value: previewChar.sexuality || "ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â" },
                        { label: "Hometown", value: previewChar.hometown || "ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â" },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-xl border border-[#4B724D]/25 bg-[#142214]/45 px-3 py-2"
                        >
                          <p className="text-[9px] font-bold uppercase tracking-wider text-[#a7b5a6]">
                            {item.label}
                          </p>
                          <p className="text-xs font-medium text-[#f2efe9] truncate">
                            {item.value}
                          </p>
                        </div>
                      ))}
                    </div>
                    {(() => {
                      let relObj: Record<string, string> = {};
                      if (typeof previewChar.relationships === "string") {
                        try {
                          relObj = JSON.parse(previewChar.relationships) || {};
                        } catch {
                          relObj = {};
                        }
                      } else if (
                        previewChar.relationships &&
                        typeof previewChar.relationships === "object"
                      ) {
                        relObj = previewChar.relationships;
                      }
                      const entries = Object.entries(relObj).filter(
                        ([otherId, rel]) =>
                          typeof rel === "string" &&
                          rel.trim() !== "" &&
                          rel.trim().toLowerCase() !== "neutral" &&
                          allCharacters.some((c) => c.id === otherId)
                      );
                      if (entries.length === 0) return null;
                      return (
                        <div className="rounded-xl border border-[#4B724D]/30 bg-[#142214]/45 px-3 py-2.5 space-y-2">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#D49B2A]">
                            Existing Relationships
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                            {entries.map(([otherId, rel]) => {
                              const other = allCharacters.find(
                                (c) => c.id === otherId
                              );
                              const formattedRel = rel
                                .replace(/-/g, " ")
                                .replace(/\b\w/g, (ch) => ch.toUpperCase());
                              const normalizedRel = rel.trim().toLowerCase();
                              const relColor =
                                normalizedRel === "ride-or-die" ||
                                  normalizedRel === "showmance" ||
                                  normalizedRel === "crush"
                                  ? "#f472b6"
                                  : normalizedRel === "secret-alliance" ||
                                    normalizedRel === "close-ally" ||
                                    normalizedRel === "friend" ||
                                    normalizedRel === "ally" ||
                                    normalizedRel === "loyal"
                                    ? "#34d399"
                                    : normalizedRel === "arch-nemesis" ||
                                      normalizedRel === "nemesis" ||
                                      normalizedRel === "enemy"
                                      ? "#f87171"
                                      : normalizedRel === "rival" ||
                                        normalizedRel === "dislikes" ||
                                        normalizedRel === "target" ||
                                        normalizedRel === "distrust"
                                        ? "#fb923c"
                                        : "#8fb891";
                              return (
                                <div
                                  key={otherId}
                                  className="flex items-center justify-between gap-2 rounded-lg border border-[#4B724D]/40 bg-[#0c120d]/80 px-2.5 py-1.5 text-[11px] text-[#f2efe9]"
                                >
                                  <span className="font-semibold truncate">
                                    {other?.name ?? "Unknown"}
                                  </span>
                                  <span
                                    style={{ color: relColor }}
                                    className="shrink-0 font-medium"
                                  >
                                    {formattedRel}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                    {(() => {
                      let savedAlliances: Array<{
                        id: string;
                        name: string;
                        type?: string;
                        stage?: string;
                        memberIds?: string[];
                        memberNames?: string[];
                      }> = [];
                      try {
                        const raw = localStorage.getItem("simvivor_alliances");
                        if (raw) savedAlliances = JSON.parse(raw) || [];
                      } catch {
                        savedAlliances = [];
                      }
                      const charAlliances = savedAlliances.filter(
                        (a) =>
                          (Array.isArray(a.memberIds) &&
                            a.memberIds.includes(previewChar.id)) ||
                          (Array.isArray(a.memberNames) &&
                            a.memberNames.includes(previewChar.name))
                      );
                      return (
                        <div className="rounded-xl border border-[#4B724D]/30 bg-[#142214]/45 px-3 py-2.5 space-y-2">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#D49B2A]">
                            Pre-Game Alliances
                          </p>
                          {charAlliances.length === 0 ? (
                            <p className="text-xs text-[#a7b5a6] italic">
                              No pre-game alliances.
                            </p>
                          ) : (
                            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                              {charAlliances.map((a) => (
                                <div
                                  key={a.id}
                                  className="flex items-center justify-between gap-2 rounded-lg border border-[#4B724D]/40 bg-[#0c120d]/80 px-2.5 py-1.5 text-[11px]"
                                >
                                  <div className="min-w-0">
                                    <p className="font-semibold text-[#f2efe9] truncate">
                                      {a.name}
                                    </p>
                                    {Array.isArray(a.memberNames) &&
                                      a.memberNames.length > 0 && (
                                        <p className="text-[10px] text-[#a7b5a6] truncate">
                                          {a.memberNames.join(", ")}
                                        </p>
                                      )}
                                  </div>
                                  <span className="shrink-0 rounded-full border border-[#D49B2A]/40 bg-[#223A21] px-2 py-0.5 text-[10px] font-medium text-[#D49B2A]">
                                    {a.type || "Alliance"}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
                <div className="flex justify-end border-t border-[#4B724D]/30 pt-4 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewChar(null)}
                    className="rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-5 py-2 text-xs font-bold text-white transition"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
