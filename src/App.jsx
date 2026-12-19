import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import Layout from './components/Layout'
import FullPageLoader from './components/FullPageLoader'
import NotFound from './pages/NotFound'
import { AdminSessionProvider } from './admin/context/AdminSessionProvider.jsx'
import { AdminCacheProvider } from './admin/context/AdminCacheProvider.jsx'
import { UnreadCountProvider } from './admin/context/UnreadCountProvider.jsx'

const Home = lazy(() => import('./pages/Home'))
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'))
const Blog = lazy(() => import('./pages/Blog'))
const BlogPost = lazy(() => import('./pages/BlogPost'))
const AdminLogin = lazy(() => import('./admin/AdminLogin'))
const AdminLayout = lazy(() => import('./admin/AdminLayout'))
const AdminDashboardIndex = lazy(() => import('./admin/pages/Dashboard'))
const ProjectsPage = lazy(() => import('./admin/pages/ProjectsPage'))
const SkillsPage = lazy(() => import('./admin/pages/SkillsPage'))
const ExperiencePage = lazy(() => import('./admin/pages/ExperiencePage'))
const EducationPage = lazy(() => import('./admin/pages/EducationPage'))
const CertificatesPage = lazy(() => import('./admin/pages/CertificatesPage'))
const CurrentWorkPage = lazy(() => import('./admin/pages/CurrentWorkPage'))
const BlogPage = lazy(() => import('./admin/pages/BlogPage'))
const MessagesPage = lazy(() => import('./admin/pages/MessagesPage'))
const BackupPage = lazy(() => import("./admin/pages/BackupPage"))
const MediaPage = lazy(() => import("./admin/pages/MediaPage"))
const DraftsPage = lazy(() => import('./admin/pages/DraftsPage'))
const HistoryPage = lazy(() => import('./admin/pages/HistoryPage'))
const SearchPage = lazy(() => import('./admin/pages/SearchPage'))
const NotificationsPage = lazy(() => import('./admin/pages/NotificationsPage'))
const SecurityPage = lazy(() => import('./admin/pages/SecurityPage'))
const AssistantKnowledgePage = lazy(() => import('./admin/pages/AssistantKnowledgePage'))
const SettingsPage = lazy(() => import('./admin/pages/SettingsPage'))

function AdminSessionLayout() {
  return (
    <AdminSessionProvider>
      <Outlet />
    </AdminSessionProvider>
  )
}

export default function App() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="projects/:id" element={<ProjectDetail />} />
          <Route path="blog" element={<Blog />} />
          <Route path="blog/:id" element={<BlogPost />} />
        </Route>

        <Route element={<AdminSessionLayout />}>
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route
            path="/admin"
            element={
              <AdminCacheProvider>
                <UnreadCountProvider>
                  <AdminLayout />
                </UnreadCountProvider>
              </AdminCacheProvider>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardIndex />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="skills" element={<SkillsPage />} />
            <Route path="experience" element={<ExperiencePage />} />
            <Route path="education" element={<EducationPage />} />
            <Route path="certificates" element={<CertificatesPage />} />
            <Route path="current-work" element={<CurrentWorkPage />} />
            <Route path="blog" element={<BlogPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="assistant" element={<AssistantKnowledgePage />} />
            <Route path="drafts" element={<DraftsPage />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="security" element={<SecurityPage />} />
            <Route path="media" element={<MediaPage />} />
            <Route path="backup" element={<BackupPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}
