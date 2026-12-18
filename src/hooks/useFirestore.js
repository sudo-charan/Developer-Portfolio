import { useState, useEffect, useRef, useCallback } from 'react'
import {
  getSiteContent, getProjects, getProject, getSkills, getExperience, getEducation,
  getCertificates, getCurrentWork, getBlogPosts, getSettings, getBlogPost,
} from '../firebase/services'
import { readPublicData } from './publicCache'

const fetchers = { projects: getProjects, skills: getSkills, experience: getExperience,
  education: getEducation, certificates: getCertificates, currentWork: getCurrentWork, blogPosts: getBlogPosts }

function usePublicData(key, fetcher, initial, defer = 0) {
  const fetchRef = useRef(fetcher)
  useEffect(() => { fetchRef.current = fetcher }, [fetcher])
  const initialRef = useRef(initial)
  useEffect(() => { initialRef.current = initial }, [initial])
  const [state, setState] = useState({ key, data: initial, loading: true, error: null })
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt(n => n + 1), [])
  useEffect(() => {
    let active = true
    setState(previous => ({ key, data: previous.key === key ? previous.data : initialRef.current, loading: true, error: null }))
    const timer = setTimeout(() => {
      readPublicData(key, fetchRef.current, { force: attempt > 0 }).then(
        data => { if (active) setState({ key, data, loading: false, error: null }) },
        error => { if (active) setState(previous => ({ ...previous, key, loading: false, error })) },
      )
    }, defer)
    return () => { active = false; clearTimeout(timer) }
  }, [key, attempt, defer])
  return state.key === key ? { ...state, retry } : { data: initial, loading: true, error: null, retry }
}

export function useFirestoreCollection(collectionName, options = {}) {
  const fetcher = options.fetcher || fetchers[collectionName]
  return usePublicData(collectionName + ':' + String(options.params ?? ''), () => fetcher(options.params), [], options.defer || 0)
}

export function useFirestoreDoc(fetcher, key) {
  return usePublicData(key, fetcher, null)
}

export const useSiteContent = () => useFirestoreDoc(getSiteContent, 'siteContent')
export const useSettings = () => useFirestoreDoc(getSettings, 'settings')
export const useProjects = options => useFirestoreCollection('projects', options)
export const useSkills = options => useFirestoreCollection('skills', options)
export const useExperience = options => useFirestoreCollection('experience', options)
export const useEducation = options => useFirestoreCollection('education', options)
export const useCertificates = options => useFirestoreCollection('certificates', options)
export const useCurrentWork = options => useFirestoreCollection('currentWork', options)
export const useBlogPosts = (status = 'published') => useFirestoreCollection('blogPosts', { params: status })
export const useBlogPost = id => useFirestoreDoc(() => getBlogPost(id), 'blogPost:' + id)
export const useProject = id => useFirestoreDoc(() => getProject(id), 'project:' + id)
