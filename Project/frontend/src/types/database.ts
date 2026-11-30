export type ProgressStatus = 'not_started' | 'in_progress' | 'completed'

export interface User {
  id: string
  email: string
  name?: string
  role: 'admin' | 'user'
  major?: string
  yearOfStudy?: number
  avatarUrl?: string
  description?: string
  scoreInfoData: number
  scoreComCollab: number
  scoreContentCreation: number
  scoreSafety: number
  scoreProblemSolving: number
}

export interface Skill {
  id: string
  name: string
  description?: string
  iconUrl?: string
  parentId?: string
}

export interface Course {
  id: string
  title: string
  slug: string
  description?: string
  imageUrl?: string
  completionPercentage?: number
  status?: ProgressStatus
}

export interface Post {
  id: string
  title: string
  slug: string
  content: string
  imageUrl?: string
  videoUrl?: string
  authorId?: string
  createdAt?: string
}
