export const masteryRankRanges = [
  { rank: 1, label: 'Rank 1 (Lowest)', min: 1, max: 12.5 },
  { rank: 2, label: 'Rank 2', min: 12.6, max: 25 },
  { rank: 3, label: 'Rank 3', min: 25.1, max: 37.5 },
  { rank: 4, label: 'Rank 4', min: 37.6, max: 50 },
  { rank: 5, label: 'Rank 5', min: 50.1, max: 62.5 },
  { rank: 6, label: 'Rank 6', min: 62.6, max: 75 },
  { rank: 7, label: 'Rank 7', min: 75.1, max: 87.5 },
  { rank: 8, label: 'Rank 8 (Highest)', min: 87.6, max: 100 },
] as const

export function getMasteryRank(score: number): number {
  return Math.min(8, Math.max(1, Math.ceil(score / 12.5)))
}

export function getMasteryRankLabel(score: number): string {
  return masteryRankRanges[getMasteryRank(score) - 1].label
}
