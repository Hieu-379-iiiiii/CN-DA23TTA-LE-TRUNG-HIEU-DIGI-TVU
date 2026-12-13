import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import type { User } from '../types/database'
import './Header.css'

interface HeaderProps {
  avatarUrl?: string
}

export default function Header({ avatarUrl }: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const token = localStorage.getItem('auth_token')
    if (!token) {
      setCurrentUser(null)
      return
    }

    apiRequest<{ data: User }>('/api/users/me')
      .then(response => setCurrentUser(response.data))
      .catch(() => {
        localStorage.removeItem('auth_token')
        setCurrentUser(null)
      })
  }, [location.pathname])

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const routeQuery = params.get('q') || ''

    if (location.pathname === '/search' && routeQuery) {
      setQuery(routeQuery)
      setSearchOpen(true)
    } else {
      setSearchOpen(false)
      setQuery('')
    }
  }, [location.pathname, location.search])

  const handleSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
      event.preventDefault()

      const trimmedQuery = query.trim()
      if (!trimmedQuery) return

      navigate(`/search?q=${encodeURIComponent(trimmedQuery)}`)
  }

  const clearSearch = () => {
    setQuery('')
    setSearchOpen(false)

    if (location.pathname === '/search') {
      const params = new URLSearchParams(location.search)
      params.delete('q')
      navigate({ pathname: '/search', search: params.toString() ? `?${params.toString()}` : '' })
    }
  }

  useEffect(() => {
    if (!menuOpen) return

    const closeMenu = (event: MouseEvent) => {
      const target = event.target as Element
      if (!target.closest('.profile-menu-area')) setMenuOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }

    document.addEventListener('mousedown', closeMenu)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('mousedown', closeMenu)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [menuOpen])

  async function handleSignOut() {
    try {
      await apiRequest('/api/users/logout', { method: 'POST' })
    } catch {
      // Always remove the local session if the API call fails.
    }
    localStorage.removeItem('auth_token')
    setCurrentUser(null)
    setMenuOpen(false)
    navigate('/login')
  }

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <NavLink className="brand" to="/">
          <span>DIGITAL-<span>TVU</span></span>
        </NavLink>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            to="/"
            end
          >
            Trang chủ
          </NavLink>

          <NavLink
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            to="/discover"
          >
            Khám phá
          </NavLink>

          <NavLink
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            to="/course"
          >
            Khoá học
          </NavLink>

          <NavLink
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            to="/skill"
          >
            Kỹ năng
          </NavLink>
          <NavLink
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            to="/skill-tree"
          >
            Cây kỹ năng
          </NavLink>
        </nav>

        <div className="header-actions">
          <form
            className={`header-search${searchOpen ? ' open' : ''}`}
            onSubmit={handleSubmit}
          >
            {searchOpen && (
              <input
                autoFocus
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="Tìm kiếm..."
                aria-label="Tìm kiếm"
              />
            )}
            {searchOpen && query && (
              <button
                type="button"
                className="search-clear"
                onClick={clearSearch}
                aria-label="Xóa tìm kiếm"
              >
                ×
              </button>
            )}
            <button
              type={searchOpen ? 'submit' : 'button'}
              className="search-submit"
              onClick={() => !searchOpen && setSearchOpen(true)}
              aria-label="Tìm kiếm"
            >
              <span aria-hidden="true">⌕</span>
            </button>
          </form>

          <div className="profile-menu-area">
            <button
              type="button"
              className="profile"
              onClick={() => setMenuOpen(open => !open)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              <div className="profile-copy">
                <strong>{currentUser?.name || ''}</strong>
              </div>

              <div className="avatar">
                {currentUser?.avatarUrl || avatarUrl ? (
                  <img src={currentUser?.avatarUrl || avatarUrl} alt={currentUser?.name || 'Account'} />
                ) : (
                  currentUser ? (currentUser.name || 'User').slice(0, 2).toUpperCase() : null
                )}
              </div>
            </button>

            {menuOpen && (
              <div className="account-menu" role="menu">
                {currentUser ? (
                  <>
                    <button type="button" role="menuitem" onClick={() => navigate('/user')}>
                      <span>Hồ sơ</span><strong>My Profile</strong>
                    </button>
                    <button type="button" role="menuitem" onClick={() => navigate('/course')}>
                      <span>Khóa học</span><strong>My Courses</strong>
                    </button>
                    <button type="button" role="menuitem" onClick={() => navigate('/skill')}>
                      <span>Kỹ năng</span><strong>My Skills</strong>
                    </button>
                    {currentUser.role === 'admin' && (
                      <button type="button" role="menuitem" onClick={() => navigate('/dashboard')}>
                        <span>Quản trị hệ thống</span><strong>Admin CMS</strong>
                      </button>
                    )}
                    <button type="button" role="menuitem" className="account-menu-danger" onClick={handleSignOut}>
                      <span>Thoát tài khoản</span><strong>Sign out</strong>
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" role="menuitem" className="account-menu-simple" onClick={() => navigate('/login')}>
                      sign in
                    </button>
                    <button type="button" role="menuitem" className="account-menu-simple" onClick={() => navigate('/register')}>
                      sign up
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
