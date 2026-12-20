import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Header from './components/Header'
import HomePage from './pages/HomePage'
import CoursePage from './pages/CoursePage'
import SkillPage from './pages/SkillPage'
import DigitalCompetencePage from './pages/DigitalCompetencePage'
import UserPage from './pages/UserPage'
import DiscoverPage from './pages/DiscoverPage'
import SearchPage from './pages/SearchPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import userPlaceholder from './assets/user_placeholder.jpeg'
import PostPage from './pages/PostPage'
import SeriesPostPage from './pages/SeriesPostPage'
import DashboardPage from './pages/dashboard/DashboardPage'
import SeriesPage from './pages/SeriesPage'
import TestPage from './pages/TestPage'
import PostEditorPage from './pages/dashboard/PostEditorPage'
import SeriesEditorPage from './pages/dashboard/SeriesEditorPage'
import TestEditorPage from './pages/dashboard/TestEditorPage'
import CourseEditorPage from './pages/dashboard/CourseEditorPage'
import SkillTreePage from './pages/SkillTreePage'
import SkillTreeEditorPage from './pages/dashboard/SkillTreeEditorPage'
import SkillEditorPage from './pages/dashboard/SkillEditorPage'
import AssessmentPage from './pages/AssessmentPage'

function AppRoutes() {
	const location = useLocation()
	const isAuthPage = location.pathname === '/login' || location.pathname === '/register'
	const isDashboardRoute = location.pathname === '/dashboard' || location.pathname.startsWith('/dashboard/post/') || location.pathname.startsWith('/dashboard/series/') || location.pathname.startsWith('/dashboard/test/') || location.pathname.startsWith('/dashboard/course/') || location.pathname.startsWith('/dashboard/skill-trees') || location.pathname.startsWith('/dashboard/skills') || location.pathname.startsWith('/dashboard/skill-assessments')

	return (
		<div className="app-shell">
			{!isAuthPage && <Header avatarUrl={userPlaceholder} />}
			{isAuthPage ? (
				<Routes>
					<Route path="/login" element={<LoginPage />} />
					<Route path="/register" element={<RegisterPage />} />
				</Routes>
			) : (
				<main className={`main-content${isDashboardRoute ? ' dashboard-route' : ''}`}>
					<Routes>
						<Route path="/" element={<HomePage />} />
						<Route path="/course" element={<CoursePage />} />
						<Route path="/course/:courseId" element={<CoursePage />} />
						<Route path="/skill" element={<SkillPage />} />
						<Route path="/skill/:skillId" element={<SkillPage />} />
						<Route path="/nang-luc-so" element={<DigitalCompetencePage />} />
						<Route path="/skill-tree" element={<SkillTreePage />} />
						<Route path="/skill-tree/:treeId" element={<SkillTreePage />} />
						<Route path="/assessment" element={<AssessmentPage />} />
						<Route path="/skill-trees" element={<SkillTreePage />} />
						<Route path="/skill-trees/:treeId" element={<SkillTreePage />} />
						<Route path="/user" element={<UserPage />} />
						<Route path="/user/:mode" element={<UserPage />} />
						<Route path="/discover" element={<DiscoverPage />} />
						<Route path="/search" element={<SearchPage />} />
						<Route path="/post/:postId" element={<PostPage />} />
						<Route path="/series/:seriesId" element={<SeriesPage />} />
						<Route path="/test/:testId" element={<TestPage />} />
						<Route path="/dashboard" element={<DashboardPage />} />
						<Route path="/dashboard/post/new" element={<PostEditorPage />} />
						<Route path="/dashboard/post/:postId/edit" element={<PostEditorPage />} />
						<Route path="/dashboard/series/new" element={<SeriesEditorPage />} />
						<Route path="/dashboard/series/:seriesId/edit" element={<SeriesEditorPage />} />
						<Route path="/dashboard/test/new" element={<TestEditorPage />} />
						<Route path="/dashboard/test/:testId/edit" element={<TestEditorPage />} />
						<Route path="/dashboard/course/new" element={<CourseEditorPage />} />
						<Route path="/dashboard/course/:courseId/edit" element={<CourseEditorPage />} />
						<Route path="/dashboard/skills" element={<Navigate to="/dashboard?entity=skills" replace />} />
						<Route path="/dashboard/skills/new" element={<SkillEditorPage />} />
						<Route path="/dashboard/skills/:skillId/edit" element={<SkillEditorPage />} />
						<Route path="/dashboard/skill-assessments" element={<Navigate to="/dashboard?entity=skill_assessments" replace />} />
						<Route path="/dashboard/skill-trees" element={<Navigate to="/dashboard?entity=skill_trees" replace />} />
						<Route path="/dashboard/skill-trees/new" element={<SkillTreeEditorPage />} />
						<Route path="/dashboard/skill-trees/:treeId/edit" element={<SkillTreeEditorPage />} />
						<Route path="/series/post/:postId" element={<SeriesPostPage />} />
						<Route path="/series/:seriesId/post/:postId" element={<SeriesPostPage />} />
						<Route path="*" element={<Navigate to="/" replace />} />
					</Routes>
				</main>
			)}
		</div>
	)
}

export default function App() {
	return (
		<BrowserRouter>
			<AppRoutes />
		</BrowserRouter>
	)
}
