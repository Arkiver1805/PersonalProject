export type ChallengeCategory =
  | "physical"
  | "endurance"
  | "puzzle"
  | "strategy"
  | "social"
  | "memory";

export type MinigameKey = ChallengeCategory;

export interface TribeSummary {
  id: string;
  name: string;
  color: string;
  avgPhy: number;
  avgSoc: number;
  avgStr: number;
}

export interface MinigameProps {
  tribes: TribeSummary[];
  playerTribeId: string;
  onFinish: (rankedTribeIds: string[]) => void;
}
