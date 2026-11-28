import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { OnboardingPage } from '../src/onboarding/OnboardingPage'
import { draftKey } from '../src/onboarding/hooks'
import { server } from './setup'

const seed = () =>
  localStorage.setItem(
    draftKey,
    JSON.stringify({
      version: 1,
      savedAt: Date.now(),
      step: 1,
      location: 'Remote',
      years: '2',
      status: 'Seeking work',
      skills: ['React'],
    }),
  )
it('renders the personal step and blocks invalid progression', async () => {
  const user = userEvent.setup()
  render(<OnboardingPage openExercises={() => {}} />)
  expect(
    screen.getByRole('heading', { name: 'Personal information' }),
  ).toBeVisible()
  expect(
    screen.getByRole('button', { name: 'Professional details' }),
  ).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Continue' }))
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'This field is required',
  )
  expect(
    screen.getByRole('heading', { name: 'Personal information' }),
  ).toBeVisible()
})
it('restores career fields and clears the browser draft', async () => {
  seed()
  const user = userEvent.setup()
  render(<OnboardingPage openExercises={() => {}} />)
  expect(screen.getByLabelText('Preferred work location')).toHaveValue('Remote')
  expect(screen.getByLabelText('Skill 1')).toHaveValue('React')
  await user.click(screen.getByRole('button', { name: 'Clear draft' }))
  expect(localStorage.getItem(draftKey)).toBeNull()
  expect(screen.getByLabelText('Skill 1')).toHaveValue('React')
})
it('saves only selected career fields', async () => {
  const user = userEvent.setup()
  render(<OnboardingPage openExercises={() => {}} />)
  await user.type(screen.getByLabelText('First name'), 'Avery')
  await user.click(screen.getByRole('button', { name: 'Enable draft' }))
  await waitFor(() => expect(localStorage.getItem(draftKey)).not.toBeNull())
  expect(localStorage.getItem(draftKey)).not.toContain('Avery')
})
it('renders conditional fields and blocks an employed candidate without company details', async () => {
  const user = userEvent.setup()
  seed()
  render(<OnboardingPage openExercises={() => {}} />)
  expect(screen.queryByLabelText('Notice period')).not.toBeInTheDocument()
  await user.selectOptions(
    screen.getByLabelText('Employment status'),
    'Employed',
  )
  expect(screen.getByLabelText('Notice period')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Continue' }))
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'required while employed',
  )
})
it('adds and removes education rows and preserves their contents on back navigation', async () => {
  const user = userEvent.setup()
  seed()
  render(<OnboardingPage openExercises={() => {}} />)
  await user.click(screen.getByRole('button', { name: 'Continue' }))
  await user.type(
    await screen.findByLabelText('Qualification', { exact: true }),
    'BSc',
  )
  await user.click(screen.getByRole('button', { name: 'Add education' }))
  expect(
    screen.getAllByLabelText('Qualification', { exact: true }),
  ).toHaveLength(2)
  await user.click(
    screen.getByRole('button', { name: 'Remove qualification 2' }),
  )
  await user.click(screen.getByRole('button', { name: /^Back$/ }))
  await user.click(screen.getByRole('button', { name: 'Continue' }))
  expect(
    await screen.findByLabelText('Qualification', { exact: true }),
  ).toHaveValue('BSc')
})
it('reports an unavailable address without advancing', async () => {
  server.use(
    http.get('/api/email', () => HttpResponse.json({ available: false })),
  )
  const user = userEvent.setup()
  render(<OnboardingPage openExercises={() => {}} />)
  await user.type(screen.getByLabelText('Email address'), 'taken@example.test')
  expect(
    await screen.findByText('This email is already registered'),
  ).toBeVisible()
})
it('confirms before leaving with unsaved input', async () => {
  const user = userEvent.setup()
  const leave = vi.fn()
  render(<OnboardingPage openExercises={leave} />)
  await user.type(screen.getByLabelText('First name'), 'Avery')
  await user.click(screen.getByRole('button', { name: 'Form exercises' }))
  expect(screen.getByRole('dialog')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Keep editing' }))
  expect(leave).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: 'Form exercises' }))
  await user.click(screen.getByRole('button', { name: 'Leave onboarding' }))
  expect(leave).toHaveBeenCalledOnce()
})
