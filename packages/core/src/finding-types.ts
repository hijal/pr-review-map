export const FINDING_TYPES = ['security', 'correctness', 'tests', 'upkeep'] as const;

export type FindingType = (typeof FINDING_TYPES)[number];
