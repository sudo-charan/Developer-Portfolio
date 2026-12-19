import { useState, useEffect } from 'react'
import { Navigate, Outlet, NavLink, Link, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, FolderOpen, Code, Briefcase, GraduationCap,
  Award, Clock, FileText, MessageSquare, Settings, LogOut,
  Menu, X, Sun, Moon, Search, History, Bell, ShieldCheck, FilePen, Bot
} from 'lucide-react'
import FullPageLoader from '../components/FullPageLoader'
import { useAdminSession } from './hooks/useAdminSession'
import { useAdminCache } from './hooks/useAdminCache'
import { useUnreadMessageCount } from './hooks/useUnreadMessageCount'
import { useTheme } from '../hooks/useTheme'

const navItems = [
  { path: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: 'projects', label: 'Projects', icon: FolderOpen },
  { path: 'skills', label: 'Skills', icon: Code },
  { path: 'experience', label: 'Experience', icon: Briefcase },
  { path: 'education', label: 'Education', icon: GraduationCap },
  { path: 'certificates', label: 'Certificates', icon: Award },
  { path: 'current-work', label: 'Current Work', icon: Clock },
  { path: 'blog', label: 'Blog', icon: FileText },
  { path: 'messages', label: 'Messages', icon: MessageSquare },
  { path: 'media', label: 'Media Library', icon: FolderOpen },
  { path: 'backup', label: 'Content Backup', icon: FileText },
  { path: 'drafts', label: 'Content Drafts', icon: FilePen },
  { path: 'history', label: 'Content History', icon: History },
  { path: 'notifications', label: 'Notifications', icon: Bell },
  { path: 'security', label: 'Account Security', icon: ShieldCheck },
  { path: 'assistant', label: 'Ask Charan AI', icon: Bot },
  { path: 'settings', label: 'Settings', icon: Settings },
]

export default function AdminLayout() {
  const { user, isAdmin, loading, authError, logout } = useAdminSession()
  const { clear } = useAdminCache()
  const { theme, toggleTheme } = useTheme()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const unread = useUnreadMessageCount()
  const navigate = useNavigate()
  useEffect(() => {
    const openSearch = event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        navigate('/admin/search')
      }
    }
    document.addEventListener('keydown',openSearch)
    return () => document.removeEventListener('keydown',openSearch)
  },[navigate])

  const handleLogout = async () => {
    clear()
    await logout()
  }

  if (loading) {
    return <FullPageLoader />
  }

  if (!user || !isAdmin) {
    return <Navigate to="/admin/login" replace state={{ message: authError || (!user ? 'Please sign in to continue' : 'You do not have admin access') }} />
  }

  return (
    <div className="min-h-screen bg-dark-bg flex">
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-dark-surface border-r border-dark-border transform transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center justify-between h-16 px-4 border-b border-dark-border">
            <span className="text-sm font-bold font-mono">ADMIN<span className="text-accent">_</span>PANEL</span>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-text-muted">
              <X size={20} />
            </button>
          </div>
          <nav className="p-4 space-y-1 overflow-y-auto h-[calc(100%-64px)]">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === 'dashboard'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors border-l-2 ${
                    isActive
                      ? 'border-accent text-accent bg-accent/5'
                      : 'border-transparent text-text-secondary hover:text-accent hover:bg-dark-bg'
                  }`
                }
              >
                <item.icon size={18} />
                {item.label}
              </NavLink>
            ))}
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-accent-2 hover:bg-accent-2/5 transition-colors mt-4 border-l-2 border-transparent hover:border-accent-2"
            >
              <LogOut size={18} />
              Logout
            </button>
          </nav>
        </aside>

        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        <main className="flex-1 lg:ml-64">
          <header className="sticky top-0 z-20 bg-dark-bg/90 backdrop-blur border-b border-dark-border h-16 flex items-center justify-between px-4 lg:px-8">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-text-muted" aria-label="Toggle sidebar">
              <Menu size={24} />
            </button>
            <div className="flex items-center gap-2 sm:gap-3 ml-auto">
              <Link to="/admin/search" className="p-2 border border-dark-border hover:border-accent" aria-label="Search admin content (Ctrl K)"><Search size={16}/></Link>
              <Link to="/admin/notifications" className="relative p-2 border border-dark-border hover:border-accent" aria-label={unread ? unread+" unread messages; notifications" : "Notifications"}><Bell size={16}/>{unread > 0 && <span className="absolute -top-1 -right-1 bg-accent-2 text-dark-bg rounded-full min-w-4 h-4 text-[10px] font-bold text-center">{unread > 9 ? "9+" : unread}</span>}</Link>
              <button
                onClick={toggleTheme}
                className="p-2 border border-dark-border hover:border-accent hover:text-accent transition-colors"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <div className="hidden md:block text-xs text-text-muted font-mono">
                SESSION: {user?.email || 'unknown'}
              </div>
            </div>
          </header>
          <div className="p-4 lg:p-8">
            <Outlet />
          </div>
        </main>
      </div>
  )
}
