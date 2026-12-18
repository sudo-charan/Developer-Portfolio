import { describe, expect, it } from 'vitest'
import { buildAssistantPrompt, localAssistantAnswer } from '../src/domain/assistantKnowledge'
import { parseFirestoreFields, validRequest } from '../api/ask-charan'
describe('Ask Charan knowledge', () => {
  const context = { settings: { hero: { title:'Developer', badge:'Available from January' }, socialLinks: { email:'charanraj@example.com' } }, experience: [{ title:'Intern', company:'Example Company' }], skills:[{name:'React',group:'Frontend'}] }
  it('uses normalized internship and skill fields', () => {
    expect(localAssistantAnswer('internship experience', context)).toContain('Intern')
    expect(localAssistantAnswer('technical skills', context)).toContain('Frontend')
  })
  it('does not invent missing credentials or placeholder contact details', () => {
    expect(localAssistantAnswer('education', {})).toContain('not available')
    expect(localAssistantAnswer('contact', context)).not.toContain('example.com')
    expect(buildAssistantPrompt(context)).not.toContain('Security Specialist')
  })
  it('reads nested Firestore settings', () => {
    expect(parseFirestoreFields({hero:{mapValue:{fields:{title:{stringValue:'Developer'}}}}})).toEqual({hero:{title:'Developer'}})
  })
  it('bounds inputs and rejects invalid histories', () => {
    expect(validRequest({userMessage:'Hi',conversationHistory:[]})).toBe(true)
    expect(validRequest({userMessage:'a'.repeat(2001)})).toBe(false)
    expect(validRequest({userMessage:'Hi',conversationHistory:[{sender:'system',text:'bad'}]})).toBe(false)
  })
})
