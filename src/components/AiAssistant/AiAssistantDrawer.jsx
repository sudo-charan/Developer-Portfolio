import { useState, useRef, useEffect, useCallback, memo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Bot, Send, X, Trash2, Terminal, User, Cpu, ArrowUpRight, Copy, Check } from 'lucide-react'
import { queryAiAssistant } from '../../services/aiAssistantService'
import { QUESTION_LIMIT,JOB_LIMIT,ASSISTANT_TOPICS } from '../../domain/assistantConfig'
import { trackPortfolioEvent } from '../../services/portfolioAnalytics'

const SUGGESTED_PROMPTS = [
  'What projects has Charan built?',
  "What internship experience does Charan have?",
  "What are Charan's technical skills?",
  'Is Charan available for opportunities?',
  'Show the current resume and approved summary.',
]
const INITIAL_WELCOME = {
  id: 'welcome',
  sender: 'ai',
  text: '👋 Hi! I’m **Ask Charan AI**.\n\nExplore Charanraj’s projects, technical skills, experience, and tech journey.',
}

function renderFormattedMessage(text) {
  if (!text) return null

  const lines = text.split('\n')

  return lines.map((line, lIdx) => {
    const trimmed = line.trim()

    if (!trimmed) {
      return <div key={lIdx} className="h-1.5" />
    }

    const isHeading = trimmed.startsWith('# ') || trimmed.startsWith('## ') || trimmed.startsWith('### ')
    let headingText = trimmed
    if (isHeading) {
      headingText = trimmed.replace(/^#+\s*/, '')
    }

    const isBullet = trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ')
    let lineContent = isHeading ? headingText : trimmed
    if (isBullet) {
      lineContent = trimmed.replace(/^[-*•]\s*/, '')
    }

    const parts = lineContent.split(/(\*\*.*?\*\*|`.*?`)/g)

    const renderedParts = parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={pIdx} className="font-semibold text-accent">
            {part.slice(2, -2)}
          </strong>
        )
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={pIdx} className="px-1.5 py-0.5 mx-0.5 text-[11px] font-mono bg-dark-bg/80 border border-accent/25 text-accent rounded-xs font-normal">
            {part.slice(1, -1)}
          </code>
        )
      }
      return part
    })

    if (isHeading) {
      return (
        <h4 key={lIdx} className="font-bold font-mono text-accent text-xs sm:text-sm mt-2 mb-1 tracking-wide">
          {renderedParts}
        </h4>
      )
    }

    if (isBullet) {
      return (
        <div key={lIdx} className="flex items-start gap-2 my-1 pl-1">
          <span className="text-accent font-bold leading-none mt-1 text-[10px]">•</span>
          <div className="flex-1 leading-relaxed text-xs sm:text-sm text-text-secondary font-sans break-words">
            {renderedParts}
          </div>
        </div>
      )
    }

    return (
      <p key={lIdx} className="my-1 leading-relaxed text-xs sm:text-sm text-text-secondary font-sans break-words">
        {renderedParts}
      </p>
    )
  })
}

export default memo(function AiAssistantDrawer({ isOpen, onClose, returnFocusRef }) {
  const [messages, setMessages] = useState([
    {
      ...INITIAL_WELCOME,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ])
  const [input, setInput] = useState('')
  const [mode,setMode] = useState('question')
  const [rateUntil,setRateUntil] = useState(0)
  const [copyError,setCopyError] = useState('')
  const requestController = useRef(null)
  const [loading, setLoading] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const navigate = useNavigate()
  const requestInFlight = useRef(false)
  const messagesEndRef = useRef(null)
  const dialogRef = useRef(null)
  const inputRef = useRef(null)



  useEffect(() => {
    if (!isOpen) {
      returnFocusRef?.current?.focus()
      return undefined
    }

    inputRef.current?.focus()
    const dialog = dialogRef.current
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
        return
      }
      if (event.key !== 'Tab') return

      const focusable = dialog?.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable?.length) {
        event.preventDefault()
        dialog?.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    dialog?.addEventListener('keydown', handleKeyDown)
    return () => dialog?.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose, returnFocusRef])

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }, [])

  useEffect(() => {
    if (isOpen) {
      scrollToBottom()
    }
  }, [messages, isOpen, scrollToBottom])

  useEffect(() => {
    if(!rateUntil)return
    const timer=setTimeout(()=>setRateUntil(0),rateUntil)
    return()=>clearTimeout(timer)
  },[rateUntil])
  useEffect(()=>()=>requestController.current?.abort(),[])

  const handleSend = async (customText = null, requestedMode = mode) => {
    const textToSend = customText ?? input
    const limit=requestedMode==='question'?QUESTION_LIMIT:JOB_LIMIT
    if (!textToSend.trim() || textToSend.length > limit || loading || requestInFlight.current || rateUntil>0) return
    requestInFlight.current = true
    const controller=new AbortController()
    requestController.current=controller
    const userMsg = {
      id: `user-${crypto.randomUUID()}`,
      sender: 'user',
      text: textToSend.trim(),
      mode:requestedMode,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
    setMessages(prev=>[...prev,userMsg].slice(-40))
    if(customText===null)setInput('')
    setLoading(true)
    try {
      const history=messages.filter(m=>m.id!=='welcome'&&m.sender!=='error'&&!m.retryable&&m.source!=='unavailable').slice(-6)
      const response=await queryAiAssistant(textToSend,history,{mode:requestedMode,signal:controller.signal})
      if(controller.signal.aborted)return
      const aiMsg={
        id:`ai-${crypto.randomUUID()}`,sender:'ai',text:response.text,source:response.source,sources:response.sources,
        mode:requestedMode,retryable:response.retryable===true,question:textToSend,
        timestamp:new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}),
      }
      if(response.retryAfter)setRateUntil(response.retryAfter*1000)
      setMessages(prev=>[...prev,aiMsg].slice(-40))
      if(!response.retryable&&ASSISTANT_TOPICS.includes(response.topic))trackPortfolioEvent('ai_topic_'+response.topic)
    }catch{
      if(!controller.signal.aborted)setMessages(prev=>[...prev,{id:`err-${crypto.randomUUID()}`,sender:'ai',source:'unavailable',text:'The assistant is temporarily unavailable. Please try again.',retryable:true,question:textToSend,mode:requestedMode,timestamp:new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}].slice(-40))
    }finally{
      if(requestController.current===controller){requestController.current=null;requestInFlight.current=false;setLoading(false)}
    }
  }

  const stopRequest=()=>{
    requestController.current?.abort()
    requestController.current=null
    requestInFlight.current=false
    setLoading(false)
    setMessages(prev=>{
      const latest=prev.at(-1)
      if(latest?.sender!=='user')return prev
      return [...prev,{id:`stop-${crypto.randomUUID()}`,sender:'ai',text:'Request stopped.',retryable:true,question:latest.text,mode:latest.mode,source:'unavailable',timestamp:new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}]
    })
  }

  const handleClearChat = () => {
    if (requestInFlight.current) return
    setInput('')
    setCopyError('')
    setMessages([
      {
        ...INITIAL_WELCOME,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ])
  }

  const handleCopyText = (msgId, text) => {
    navigator.clipboard.writeText(text).then(()=>{setCopyError('');setCopiedId(msgId);setTimeout(()=>setCopiedId(null),2000)}).catch(()=>setCopyError('Could not copy this response. You can select the text instead.'))
  }

  const handleNavigate=source=>{
    if(source.kind==='resume')return
    if(source.kind==='section'||source.kind==='project'){onClose();navigate(source.href)}
  }
  const changeMode=next=>{setMode(next);setInput(value=>value.slice(0,next==='question'?QUESTION_LIMIT:JOB_LIMIT));inputRef.current?.focus()}
  const rateLimited=rateUntil>0

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              aria-hidden="true"
              className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] transition-opacity"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ type: 'spring', damping: 25, stiffness: 320 }}
              className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 w-auto sm:w-[400px] h-[min(620px,calc(100dvh-32px))] bg-dark-surface/95 backdrop-blur-md border border-accent/30 rounded-2xl shadow-2xl shadow-black/80 flex flex-col font-sans overflow-hidden"
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="assistant-dialog-title"
              tabIndex="-1"
            >
              {/* COMPACT HEADER */}
              <div className="px-4 py-3 border-b border-dark-border bg-dark-surface/90 flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 border border-accent/30 bg-accent/10 text-accent rounded-lg">
                    <Cpu size={16} />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 id="assistant-dialog-title" className="font-bold font-mono tracking-wide text-text-primary text-xs sm:text-sm">
                        ASK CHARAN AI
                      </h3>
                      <span className="px-1.5 py-0.2 text-[9px] font-mono border border-accent/30 text-accent bg-accent/5 uppercase rounded-full">
                        PORTFOLIO
                      </span>
                    </div>
                    <p className="text-[11px] text-text-muted font-mono leading-none mt-0.5">Recruiter & Tech Assistant</p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={handleClearChat}
                    aria-label="Clear conversation"
                    disabled={loading}
                    title="Clear Conversation"
                    className="p-1.5 text-text-muted hover:text-accent rounded-md hover:bg-dark-bg transition-colors cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                  <button
                    onClick={onClose}
                    aria-label="Close assistant"
                    title="Close Assistant"
                    className="p-1.5 text-text-muted hover:text-text-primary rounded-md hover:bg-dark-bg transition-colors cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* CHAT MESSAGES AREA (FLEX: 1 GROWING CONTAINER) */}
              <div
                className="flex-1 overflow-y-auto p-3.5 space-y-3 font-sans text-xs sm:text-sm leading-relaxed ai-chat-scrollbar overscroll-contain"
                role="log"
                aria-label="Assistant conversation"
                aria-live="polite"
              >
                {messages.map((msg) => {
                  const isUser = msg.sender === 'user'
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                    >
                      <div
                        className={`w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center border text-[10px] font-mono mt-0.5 ${
                          isUser
                            ? 'bg-accent/20 border-accent text-accent'
                            : 'bg-dark-bg border-accent/30 text-accent'
                        }`}
                      >
                        {isUser ? <User size={12} /> : <Bot size={12} />}
                      </div>

                      <div className={`max-w-[84%] ${isUser ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`p-3 text-xs sm:text-sm leading-relaxed ${
                            isUser
                              ? 'bg-accent/15 border border-accent/30 text-text-primary rounded-2xl rounded-tr-xs'
                              : 'bg-dark-bg border border-dark-border text-text-secondary rounded-2xl rounded-tl-xs shadow-xs'
                          }`}
                        >
                          {isUser?<p className="whitespace-pre-wrap break-words">{msg.text}</p>:renderFormattedMessage(msg.text)}
                          {!isUser&&msg.sources?.length>0&&<div className="border-t border-dark-border mt-3 pt-2 space-y-1">
                            <p className="text-[10px] font-mono text-text-muted">Portfolio sources</p>
                            <div className="flex flex-wrap gap-1.5">{msg.sources.map(source=>source.kind==='resume'?<a key={source.href} href={source.href} target="_blank" rel="noopener noreferrer" className="text-[11px] border border-accent/25 px-2 py-1 text-accent rounded-md inline-flex gap-1 items-center">{source.label}<ArrowUpRight size={10}/></a>:source.kind==='faq'?<span key={source.label} className="text-[10px] text-text-muted border border-dark-border rounded-md px-2 py-1">{source.label}</span>:<button type="button" key={source.href} onClick={()=>handleNavigate(source)} className="text-[11px] border border-accent/25 px-2 py-1 text-accent rounded-md inline-flex gap-1 items-center text-left">{source.label}<ArrowUpRight size={10}/></button>)}</div>
                          </div>}
                          {!isUser&&msg.retryable&&<button type="button" disabled={loading||rateLimited} onClick={()=>handleSend(msg.question,msg.mode)} className="text-[11px] text-accent underline mt-2 disabled:opacity-50">Retry question</button>}

                        </div>

                        <div className={`flex items-center gap-2 mt-1 px-1 ${isUser ? 'justify-end' : 'justify-start'}`}>
                          <span className="text-[9px] text-text-muted font-mono">{msg.timestamp}</span>
                          {!isUser&&msg.source&&msg.source!=='unavailable'&&<span className="text-[9px] text-text-muted font-mono">{msg.source==='local'?'Local portfolio fallback':msg.source==='portfolio'?'Portfolio data':'AI-assisted'}</span>}

                          {!isUser && msg.text && (
                            <button
                              onClick={() => handleCopyText(msg.id, msg.text)}
                              className="text-[9px] text-text-muted hover:text-accent font-mono flex items-center gap-0.5 transition-colors cursor-pointer"
                              title="Copy response"
                              aria-label="Copy response text"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check size={9} className="text-accent" />
                                  <span className="text-accent">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy size={9} />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )
                })}

                {/* TYPING INDICATOR */}
                {loading && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex gap-2.5 items-center text-text-muted text-xs font-mono py-1"
                    role="status"
                  >
                    <div className="w-6 h-6 rounded-full flex items-center justify-center border border-accent/30 bg-dark-bg text-accent">
                      <Bot size={12} />
                    </div>
                    <div className="px-3 py-2 bg-dark-bg border border-dark-border rounded-xl flex items-center gap-1.5 text-[11px]">
                      <Terminal size={11} className="text-accent animate-spin" />
                      <span>Thinking...</span>
                    </div>
                  </motion.div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* COMPACT SUGGESTED INQUIRIES CHIPS (Only shown in empty / welcome state) */}
              {messages.length <= 1 && mode === 'question' && (
                <div className="px-3.5 py-2 border-t border-dark-border/60 bg-dark-surface/60 flex-shrink-0">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-text-muted mb-1.5 flex items-center gap-1">
                    <Terminal size={9} className="text-accent" />
                    Suggested Inquiries
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {SUGGESTED_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        disabled={loading || rateLimited}
                        onClick={() => handleSend(prompt,'question')}
                        className="px-2.5 py-1 text-[11px] font-mono border border-dark-border hover:border-accent/50 text-text-secondary hover:text-accent bg-dark-bg transition-colors rounded-md text-left cursor-pointer disabled:opacity-50"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Same compact chat style; additional recruiter modes use the existing accent. */}
              <div className="px-3 pt-2 border-t border-dark-border bg-dark-surface flex flex-wrap gap-1.5 shrink-0" aria-label="Assistant mode">
                {[['question','Ask'],['job-match','Match job'],['recommend-projects','Find projects']].map(([value,label])=><button key={value} type="button" aria-pressed={mode===value} disabled={loading} onClick={()=>changeMode(value)} className={`px-2 py-1 text-[10px] font-mono border rounded-md ${mode===value?'border-accent text-accent bg-accent/10':'border-dark-border text-text-muted'}`}>{label}</button>)}
              </div>
              {mode!=='question'&&<p className="px-3 pt-2 text-[10px] text-text-muted">Paste technology requirements or a job description. Matching uses published skill names and project tags only; do not include personal data. This mode does not call AI providers.</p>}
              {rateLimited&&<p role="status" className="px-3 pt-1 text-[10px] text-text-muted">Request limit reached. Retry will become available after the cooldown.</p>}
              {copyError&&<p role="status" className="px-3 pt-1 text-[10px] text-text-muted">{copyError}</p>}
              <form onSubmit={e=>{e.preventDefault();handleSend()}} className="p-3 bg-dark-surface flex items-end gap-2 shrink-0">
                {mode==='question'?<input ref={inputRef} type="text" value={input} maxLength={QUESTION_LIMIT} onChange={e=>setInput(e.target.value)} placeholder="Ask about Charan..." aria-label="Ask Charan AI a question" disabled={loading} className="flex-1 min-w-0 px-3 py-2 bg-dark-bg border border-dark-border focus:border-accent text-text-primary placeholder:text-text-muted text-xs font-mono rounded-lg focus:outline-hidden transition-colors"/>:
                  <textarea ref={inputRef} value={input} rows={3} maxLength={JOB_LIMIT} onChange={e=>setInput(e.target.value)} placeholder="Paste job description or technologies…" aria-label="Job description or technology requirements" disabled={loading} className="flex-1 min-w-0 px-3 py-2 bg-dark-bg border border-dark-border focus:border-accent text-text-primary placeholder:text-text-muted text-xs font-mono rounded-lg focus:outline-hidden resize-y max-h-32"/>}
                {loading?<button type="button" onClick={stopRequest} className="px-3 py-2 border border-accent text-accent font-mono rounded-lg text-xs">Stop</button>:<button type="submit" aria-label="Send message" disabled={!input.trim()||rateLimited} className="px-3.5 py-2 bg-accent text-white font-mono text-xs rounded-lg hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 font-bold"><Send size={12}/><span>Send</span></button>}
              </form>
              {mode==='question'&&messages.length<=1&&<p className="px-3 pb-2 text-[10px] text-text-muted">Open-ended questions may be processed by an AI provider. Avoid private information.</p>}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
})
