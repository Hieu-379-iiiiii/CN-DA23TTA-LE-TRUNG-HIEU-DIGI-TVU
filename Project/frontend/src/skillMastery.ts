export const masteryRankRanges = [
  { rank: 1, label: 'Bậc 1 (Thấp nhất)', min: 1, max: 12.5 },
  { rank: 2, label: 'Bậc 2', min: 12.6, max: 25 },
  { rank: 3, label: 'Bậc 3', min: 25.1, max: 37.5 },
  { rank: 4, label: 'Bậc 4', min: 37.6, max: 50 },
  { rank: 5, label: 'Bậc 5', min: 50.1, max: 62.5 },
  { rank: 6, label: 'Bậc 6', min: 62.6, max: 75 },
  { rank: 7, label: 'Bậc 7', min: 75.1, max: 87.5 },
  { rank: 8, label: 'Bậc 8 (Cao nhất)', min: 87.6, max: 100 },
] as const

export function getMasteryRank(score: number): number {
  return Math.min(8, Math.max(1, Math.ceil(score / 12.5)))
}

export function getMasteryRankLabel(score: number): string {
  return masteryRankRanges[getMasteryRank(score) - 1].label
}
