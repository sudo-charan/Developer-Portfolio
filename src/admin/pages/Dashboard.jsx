import SystemStatus from '../components/SystemStatus'
import PortfolioAnalytics from '../components/PortfolioAnalytics'
import LinkHealth from '../components/LinkHealth'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FolderOpen, Code, Briefcase, GraduationCap,
  Award, Clock, FileText, MessageSquare, ExternalLink
} from 'lucide-react'
import { getProjects, getSkills, getExperience, getEducation, getCertificates, getCurrentWork, getBlogPosts } from '../../firebase/services'
import { getContactMessages, getRecentAdminActivity } from '../../firebase/adminServices'
import { auth } from '../../firebase/config'
import { useUnreadMessageCount } from '../hooks/useUnreadMessageCount'
import { SkeletonCard, Skeleton } from '../components/Skeletons'
import { useAdminCache } from '../hooks/useAdminCache'

const CACHE_KEY = 'dashboard_counts'
const CACHE_TTL = 60 * 1000

const stats = [
  { label: 'Projects', key: 'Projects', icon: FolderOpen, path: '/admin/projects', desc: 'Published portfolio items' },
  { label: 'Skills', key: 'Skills', icon: Code, path: '/admin/skills', desc: 'Technical skills in portfolio' },
  { label: 'Experience', key: 'Experience', icon: Briefcase, path: '/admin/experience', desc: 'Professional experience entries' },
  { label: 'Education', key: 'Education', icon: GraduationCap, path: '/admin/education', desc: 'Education records' },
  { label: 'Certificates', key: 'Certificates', icon: Award, path: '/admin/certificates', desc: 'Verified certifications' },
  { label: 'Current Work', key: 'CurrentWork', icon: Clock, path: '/admin/current-work', desc: 'Active work items' },
  { label: 'Blog Posts', key: 'BlogPosts', icon: FileText, path: '/admin/blog', desc: 'Published articles' },
  { label: 'Messages', key: 'Messages', icon: MessageSquare, path: '/admin/messages', desc: 'Contact messages' },
]

export default function AdminDashboardIndex() {
  const { get, set: setItem } = useAdminCache()
  const [counts, setCounts] = useState(() => {
    const cached = get(CACHE_KEY)
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data
    }
    return {}
  })
  const [loading, setLoading] = useState(() => {
    const cached = get(CACHE_KEY)
    return !cached || Date.now() - cached.timestamp >= CACHE_TTL
  })
  const [updatedAt, setUpdatedAt] = useState(() => {
    const cached = get(CACHE_KEY)
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.timestamp
    }
    return null
  })
  const [analyticsMessages,setAnalyticsMessages] = useState(null)
  const [activity, setActivity] = useState([])
  const [activityLoading, setActivityLoading] = useState(true)
  const [activityError, setActivityError] = useState('')
  const unreadCount = useUnreadMessageCount()
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    getRecentAdminActivity()
      .then((items) => {
        if (active) setActivity(items)
      })
      .catch((err) => {
        console.error('Failed to load dashboard activity:', err)
        if (active) setActivityError(err?.message || 'Unable to load recent activity.')
      })
      .finally(() => {
        if (active) setActivityLoading(false)
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const cached = get(CACHE_KEY)
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      getContactMessages().then(setAnalyticsMessages).catch(()=>setAnalyticsMessages(null))
      return
    }
    const loadCounts = async () => {
      try {
        const results = await Promise.allSettled([
          getProjects(),
          getSkills(),
          getExperience(),
          getEducation(),
          getCertificates(),
          getCurrentWork(),
          getBlogPosts('all'),
          getContactMessages(),
        ])
        const [projects, skills, experience, education, certificates, currentWork, blogPosts, messages] = results.map((r) => r.status === 'fulfilled' ? r.value : [])
        const data = {
          Projects: projects.length,
          Skills: skills.length,
          Experience: experience.length,
          Education: education.length,
          Certificates: certificates.length,
          CurrentWork: currentWork.length,
          BlogPosts: blogPosts.length,
          Messages: messages.length,
        }
        setAnalyticsMessages(results[7].status === 'fulfilled' ? messages : null)
        setCounts(data)
        const now = Date.now()
        setUpdatedAt(now)
        setItem(CACHE_KEY, data)
      } catch (err) {
        console.error('Failed to load dashboard counts:', err)
      } finally {
        setLoading(false)
      }
    }
    loadCounts()
  }, [get, setItem])

  const formatTime = (timestamp) => {
    if (!timestamp) return '--:--'
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const formatActivityTime = (timestamp) => {
    const date = timestamp?.toDate?.() || (timestamp?.seconds ? new Date(timestamp.seconds * 1000) : null)
    if (!date || Number.isNaN(date.getTime())) return 'Unknown time'
    return date.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  const activityVerb = {
    signed_in: 'Signed in',
    restored: 'Restored',
    created: 'Created',
    updated: 'Updated',
    deleted: 'Deleted',
    published: 'Published',
    scheduled: 'Scheduled',
    unpublished: 'Unpublished',
    reordered: 'Reordered',
    message_status_changed: 'Changed message status',
  }

  const activityCollection = {
    projects: 'project',
    skills: 'skill',
    experience: 'experience',
    education: 'education',
    certificates: 'certificate',
    currentWork: 'current work item',
    blogPosts: 'blog post',
    settings: 'settings',
  }

  const activityPath = {
    projects: '/admin/projects',
    skills: '/admin/skills',
    experience: '/admin/experience',
    education: '/admin/education',
    certificates: '/admin/certificates',
    currentWork: '/admin/current-work',
    blogPosts: '/admin/blog',
    settings: '/admin/settings',
    contactMessages: '/admin/messages',
    assistantKnowledge: '/admin/assistant',
  }

  if (loading) {
    return (
      <div>
        <div className="mb-8">
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-dark-border mb-8">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold mb-1 font-mono">DASHBOARD</h1>
          <p className="text-text-muted text-sm">Portfolio control center</p>
        </div>
        <div className="text-xs text-text-muted font-mono space-y-1">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-accent"></span>
            </span>
            ADMIN SESSION ACTIVE
          </div>
          <div>Updated: {formatTime(updatedAt)}</div>
          <div>Admin: {auth?.currentUser?.email || 'authenticated'}</div>
        </div>
      </div>

      {/* Statistics */}
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-text-muted mb-4">Statistics</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-dark-border">
          {stats.map((stat) => (
            <button
              key={stat.key}
              onClick={() => navigate(stat.path)}
              className="bg-dark-surface p-4 lg:p-6 hover:bg-dark-elevated transition-colors text-left group"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 border border-dark-border bg-dark-bg group-hover:border-accent/30 transition-colors">
                  <stat.icon size={18} className="text-accent" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-widest text-text-muted">{stat.label}</span>
              </div>
              <p className="text-3xl font-bold font-mono mb-1">{counts?.[stat.key] || 0}</p>
              <p className="text-text-muted text-xs mb-4">{stat.desc}</p>
              <div className="flex items-center gap-1 text-xs text-accent opacity-0 group-hover:opacity-100 transition-opacity">
                View {stat.label.toLowerCase()} <ExternalLink size={12} />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Activity + Messages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-text-muted mb-4">Recent Activity</p>
          <div className="border border-dark-border bg-dark-surface divide-y divide-dark-border">
            {activityLoading ? (
              <div className="p-6 space-y-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ) : activityError ? (
              <p role="alert" className="p-6 text-center text-sm text-accent-2">{activityError}</p>
            ) : activity.length === 0 ? (
              <p className="p-8 text-center text-sm text-text-muted">No recent activity yet.</p>
            ) : activity.map((item) => {
              const verb = activityVerb[item.action] || 'Updated'
              const noun = activityCollection[item.collection] || item.collection
              const description = ['message_status_changed','signed_in'].includes(item.action)
                ? item.label
                : `${verb} ${noun}: ${item.label}`
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => activityPath[item.collection] && navigate(activityPath[item.collection])}
                  disabled={!activityPath[item.collection]}
                  className="w-full p-4 text-left hover:bg-dark-elevated transition-colors disabled:cursor-default"
                >
                  <span className="block text-sm text-text-secondary">{description}</span>
                  <span className="block mt-1 text-xs text-text-muted font-mono">
                    {formatActivityTime(item.createdAt)} · {item.actor}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-text-muted mb-4">Recent Messages</p>
          <button
            onClick={() => navigate('/admin/messages')}
            className="w-full border border-dark-border bg-dark-surface p-6 hover:bg-dark-elevated transition-colors text-left group"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold uppercase tracking-widest text-text-muted">Messages</span>
              <ExternalLink size={14} className="text-text-muted group-hover:text-accent transition-colors" />
            </div>
            <div className="flex items-end gap-3 mb-2">
              <span className="text-4xl font-bold font-mono">{String(unreadCount).padStart(2, '0')}</span>
            </div>
            <p className="text-text-secondary text-sm">
              {unreadCount === 0 ? 'No unread messages' : 'Unread messages'}
            </p>
            <div className="mt-4 text-xs text-accent opacity-0 group-hover:opacity-100 transition-opacity">
              View messages →
            </div>
          </button>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2 mt-6">
        <PortfolioAnalytics messages={analyticsMessages}/>
        <SystemStatus />
        <LinkHealth />
      </div>
    </div>
  )
}
