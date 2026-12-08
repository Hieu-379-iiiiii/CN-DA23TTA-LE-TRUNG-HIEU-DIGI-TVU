import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Header from './components/Header'
import HomePage from './pages/HomePage'
import CoursePage from './pages/CoursePage'
import SkillPage from './pages/SkillPage'
import UserPage from './pages/UserPage'
import DiscoverPage from './pages/DiscoverPage'
import SearchPage from './pages/SearchPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import userPlaceholder from './assets/user_placeholder.jpeg'
import PostPage from './pages/PostPage'
import DashboardPage from './pages/DashboardPage'
import SeriesPage from './pages/SeriesPage'
import TestPage from './pages/TestPage'

function AppRoutes() {
	const location = useLocation()
	const isAuthPage = location.pathname === '/login' || location.pathname === '/register'
	const isDashboardPage = location.pathname === '/dashboard'

	return (
		<div className="app-shell">
			{!isAuthPage && <Header avatarUrl={userPlaceholder} />}
			{isAuthPage ? (
				<Routes>
					<Route path="/login" element={<LoginPage />} />
					<Route path="/register" element={<RegisterPage />} />
				</Routes>
			) : isDashboardPage ? (
				<Routes>
					<Route path="/dashboard" element={<DashboardPage />} />
				</Routes>
			) : (
				<main className="main-content">
					<Routes>
						<Route path="/" element={<HomePage />} />
						<Route path="/course" element={<CoursePage />} />
						<Route path="/course/:courseId" element={<CoursePage />} />
						<Route path="/skill" element={<SkillPage />} />
						<Route path="/skill/:skillId" element={<SkillPage />} />
						<Route path="/user" element={<UserPage />} />
						<Route path="/user/:mode" element={<UserPage />} />
						<Route path="/discover" element={<DiscoverPage />} />
						<Route path="/search" element={<SearchPage />} />
						<Route path="/post/:postId" element={<PostPage />} />
						<Route path="/series/:seriesId" element={<SeriesPage />} />
						<Route path="/test/:testId" element={<TestPage />} />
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
