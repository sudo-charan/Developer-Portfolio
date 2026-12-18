// @vitest-environment jsdom
import './setup-dom.js'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
const { submit } = vi.hoisted(() => ({ submit: vi.fn() }))
vi.mock('../src/firebase/services', () => ({ submitContactMessage: submit }))
vi.mock('../src/components/SocialLinks', () => ({ default: () => null }))
import Contact from '../src/pages/sections/Contact.jsx'

beforeEach(() => submit.mockReset())
async function fillForm(user) {
  await user.type(screen.getByLabelText('Name'), 'Test User')
  await user.type(screen.getByLabelText('Email'), 'test@example.com')
  await user.type(screen.getByLabelText('Subject'), 'Hello')
  await user.type(screen.getByLabelText('Message'), 'Test message')
}
describe('Contact form', () => {
  it('submits valid input and clears the form', async () => {
    submit.mockResolvedValue({ success: true })
    const user = userEvent.setup()
    render(<Contact />)
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Send Message' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Message sent successfully')
    expect(submit).toHaveBeenCalledWith({ name: 'Test User', email: 'test@example.com', subject: 'Hello', message: 'Test message' })
    expect(screen.getByLabelText('Name')).toHaveValue('')
  })
  it('shows a failure and preserves input', async () => {
    let rejectRequest
    submit.mockImplementation(() => new Promise((_resolve, reject) => { rejectRequest = reject }))
    const user = userEvent.setup()
    render(<Contact />)
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Send Message' }))
    expect(submit).toHaveBeenCalledTimes(1)
    await act(async () => { rejectRequest(new Error('Network unavailable')) })
    expect(await screen.findByRole('alert')).toHaveTextContent('Network unavailable')
    expect(screen.getByLabelText('Message')).toHaveValue('Test message')
  })
  it('does not submit empty required fields', async () => {
    const user = userEvent.setup()
    render(<Contact />)
    await user.click(screen.getByRole('button', { name: 'Send Message' }))
    expect(submit).not.toHaveBeenCalled()
  })
})
