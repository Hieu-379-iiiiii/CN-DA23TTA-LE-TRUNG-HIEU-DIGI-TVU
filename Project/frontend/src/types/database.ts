export type ProgressStatus = 'not_started' | 'in_progress' | 'completed'
export type CompetenceSector = 'info' | 'communication' | 'content' | 'safety' | 'problem_solving' | 'ai'
export type ContentLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
export interface SkillLevelTarget {
  skillId: string
  level: ContentLevel
  maxProgress?: number
  increaseAmount?: number
  skill?: Pick<Skill, 'id' | 'name' | 'parentId'>
}

export interface Unit {
  id: string
  code: string
  name: string
  biasVector: number[]
}

export interface User {
  id: string
  email: string
  name?: string
  role: 'admin' | 'user'
  unitId?: string | null
  unit?: Pick<Unit, 'id' | 'code' | 'name'> | null
  yearOfStudy?: number
  avatarUrl?: string
  description?: string
  scoreInfoData: number
  scoreComCollab: number
  scoreContentCreation: number
  scoreSafety: number
  scoreProblemSolving: number
  scoreAi: number
}

export interface Skill {
  id: string
  code: string
  name: string
  description?: string
  sector?: CompetenceSector
  position: number
  iconUrl?: string
  parentId?: string
  children?: Skill[]
}

export interface Course {
  id: string
  title: string
  slug: string
  description?: string
  imageUrl?: string
  level?: ContentLevel
  skillTargets?: SkillLevelTarget[]
  completionPercentage?: number
  status?: ProgressStatus | 'draft' | 'published'
  steps?: CourseStepDetail[]
  skillTree?: CourseSkillTree | null
  progress?: CourseProgressDetail | null
  courseStatus?: 'draft' | 'published'
  accessMode?: 'sequential' | 'free'
  sections?: CourseSectionDetail[]
  completedItemCount?: number
  totalItemCount?: number
  grades?: CourseGrade[]
}

export interface Post {
  id: string
  title: string
  slug: string
  content: string
  imageUrl?: string
  level?: ContentLevel
  skillTargets?: SkillLevelTarget[]
  authorId?: string
  tags?: Array<{ id: string; name: string; slug: string }>
  createdAt?: string
  courseContext?: {
    courseId: string
    courseTitle: string
    sectionId?: string
    stepId: string
    previousItem?: { stepType: 'post'|'test'; postId?:string; testId?:string } | null
    nextItem?: { stepType: 'post'|'test'; postId?:string; testId?:string } | null
  }
}

export interface CourseStepDetail {
  id: string
  courseId: string
  stepNumber: number
  stepType: 'post' | 'test'
  postId?: string
  testId?: string
  title: string
  unlocked?: boolean
  completed?: boolean
}

export interface CourseSkillNode {
  id: string
  skillTreeId: string
  skillId: string
  skillName: string
  parentNodeId?: string
  positionX: number
  positionY: number
  targetCourseId?: string
  targetSeriesId?: string
  targetPostId?: string
}

export interface CourseSkillTree {
  id: string
  title: string
  description?: string
  nodes: CourseSkillNode[]
}

export interface CourseProgressDetail {
  completionPercentage: number
  status: ProgressStatus
}

export interface Series {
  id: string
  title: string
  slug: string
  description?: string
  imageUrl?: string
}

export interface Test {
  id: string
  courseId?: string
  title: string
  description?: string
  passingScore?: number
  randomizeQuestions?: boolean
  retakePolicy?: 'unlimited' | 'cooldown' | 'one_attempt'
  cooldownMinutes?: number
  questions?: Question[]
}

export interface Question {
  id: string
  testId: string
  questionText: string
}

export interface Option {
  id: string
  questionId: string
  optionText: string
  isCorrect: boolean
}

export interface SeriesPost {
  seriesId: string
  postId: string
  stepNumber: number
}

export interface CourseSectionDetail {
  id: string
  title: string
  description?: string
  position: number
  items: CourseStepDetail[]
}

export interface CourseGrade {
  testId: string
  title: string
  completed: boolean
  score: number | null
  maxPossibleScore: number
}
