import type { ChallengeCategory } from "./types";

export type MinigameId =
  | "tug-of-war"
  | "rope-climb"
  | "raft-paddle"
  | "coconut-toss"
  | "sandbag-relay"
  | "balance-beam"
  | "totem-hold"
  | "wall-sit-freeze"
  | "hanging-rope"
  | "candle-shield"
  | "rune-dial"
  | "idol-tangram"
  | "tribe-cipher"
  | "lockpick-combo"
  | "torch-sequence"
  | "pathfinder-grid"
  | "shelter-draft"
  | "bridge-tolls"
  | "torch-auction"
  | "secret-vote-read"
  | "trust-fall"
  | "campfire-story"
  | "buff-color-flash"
  | "shell-shuffle"
  | "map-landmarks"
  | "strategy-sim"
  | "social-sim";

export const MINIGAME_NAMES: Record<MinigameId, string> = {
  "tug-of-war": "Tug-of-War",
  "rope-climb": "Rope Climb",
  "raft-paddle": "Raft Paddle",
  "coconut-toss": "Coconut Toss",
  "sandbag-relay": "Sandbag Relay",
  "balance-beam": "Balance Beam",
  "totem-hold": "Totem Hold",
  "wall-sit-freeze": "Wall Sit Freeze",
  "hanging-rope": "Hanging Rope",
  "candle-shield": "Candle Shield",
  "rune-dial": "Rune Dial",
  "idol-tangram": "Idol Tangram",
  "tribe-cipher": "Tribe Cipher",
  "lockpick-combo": "Lockpick Combo",
  "torch-sequence": "Torch Sequence",
  "pathfinder-grid": "Pathfinder Grid",
  "shelter-draft": "Shelter Draft",
  "bridge-tolls": "Bridge Tolls",
  "torch-auction": "Torch Auction",
  "secret-vote-read": "Secret Vote Read",
  "trust-fall": "Trust Fall",
  "campfire-story": "Campfire Story",
  "buff-color-flash": "Buff Color Flash",
  "shell-shuffle": "Shell Shuffle",
  "map-landmarks": "Map Landmarks",
  "strategy-sim": "Strategy Challenge",
  "social-sim": "Social Challenge",
};

export const IMPLEMENTED_MINIGAME_IDS: ReadonlySet<MinigameId> = new Set([
  "tug-of-war",
  "rope-climb",
  "raft-paddle",
  "coconut-toss",
  "sandbag-relay",
  "balance-beam",
  "totem-hold",
  "wall-sit-freeze",
  "hanging-rope",
  "candle-shield",
  "rune-dial",
  "idol-tangram",
  "tribe-cipher",
  "lockpick-combo",
  "torch-sequence",
  "pathfinder-grid",
  "shelter-draft",
  "bridge-tolls",
  "torch-auction",
  "secret-vote-read",
  "trust-fall",
  "campfire-story",
  "buff-color-flash",
  "shell-shuffle",
  "map-landmarks",
]);

export const CATEGORY_POOLS: Record<ChallengeCategory, MinigameId[]> = {
  physical: [
    "rope-climb",
    "tug-of-war",
    "raft-paddle",
    "coconut-toss",
    "sandbag-relay",
  ],
  endurance: [
    "totem-hold",
    "balance-beam",
    "wall-sit-freeze",
    "hanging-rope",
    "candle-shield",
  ],
  puzzle: ["rune-dial", "idol-tangram", "tribe-cipher", "lockpick-combo"],
  strategy: ["shelter-draft", "bridge-tolls", "torch-auction"],
  social: ["secret-vote-read", "trust-fall", "campfire-story"],
  memory: [
    "pathfinder-grid",
    "torch-sequence",
    "buff-color-flash",
    "shell-shuffle",
    "map-landmarks",
  ],
};

let lastPlayedGameId: MinigameId | null = null;

export function pickFromPool(category: ChallengeCategory): MinigameId {
  const pool = CATEGORY_POOLS[category];
  const filtered =
    pool.length >= 2 && lastPlayedGameId
      ? pool.filter((id) => id !== lastPlayedGameId)
      : pool;
  const chosen = filtered[Math.floor(Math.random() * filtered.length)];
  lastPlayedGameId = chosen;
  return chosen;
}

const MYSTERY_CATEGORIES: ChallengeCategory[][] = [
  ["physical"],
  ["endurance"],
  ["puzzle"],
  ["memory"],
  ["physical", "puzzle"],
  ["endurance", "strategy"],
  ["social", "physical"],
];

const CHALLENGE_CATEGORY_MAP: Record<string, ChallengeCategory[]> = {
  Physical: ["physical"],
  Endurance: ["endurance"],
  Puzzle: ["puzzle"],
  Strategy: ["strategy"],
  Social: ["social"],
  Memory: ["memory"],
  "Multi-Part (Physical + Puzzle)": ["physical", "puzzle"],
  "Multi-Part (Endurance + Strategy)": ["endurance", "strategy"],
  "Multi-Part (Social + Physical)": ["social", "physical"],
};

export function resolveChallengeQueue(challengeType: string): {
  queue: MinigameId[];
  categories: ChallengeCategory[];
  revealedLabel?: string;
} {
  let categories: ChallengeCategory[];
  let revealedLabel: string | undefined;

  if (challengeType === "Balanced") {
    const playableCats: ChallengeCategory[] = [
      "physical",
      "endurance",
      "puzzle",
      "memory",
    ];
    const pick = playableCats[Math.floor(Math.random() * playableCats.length)];
    categories = [pick];
    revealedLabel = `Balanced → ${pick.toUpperCase()}`;
  } else if (challengeType === "Random (Mystery)" || challengeType === "Random") {
    const pick =
      MYSTERY_CATEGORIES[Math.floor(Math.random() * MYSTERY_CATEGORIES.length)];
    categories = [...pick];
    revealedLabel = `Mystery → ${pick.map((c) => c.toUpperCase()).join(" + ")}`;
  } else if (CHALLENGE_CATEGORY_MAP[challengeType]) {
    categories = [...CHALLENGE_CATEGORY_MAP[challengeType]];
  } else {
    const lower = challengeType.toLowerCase();
    if (lower.includes("memory")) categories = ["memory"];
    else if (lower.includes("physical")) categories = ["physical"];
    else if (lower.includes("endurance")) categories = ["endurance"];
    else if (lower.includes("puzzle")) categories = ["puzzle"];
    else if (lower.includes("strategy")) categories = ["strategy"];
    else if (lower.includes("social")) categories = ["social"];
    else categories = ["memory"];
  }

  const queue = categories.map((cat) => pickFromPool(cat));
  return { queue, categories, revealedLabel };
}
