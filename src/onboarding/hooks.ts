import { useCallback, useEffect, useRef, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { z } from 'zod'
import { checkEmail, submitOnboarding, uploadDocument } from './api'
import {
  defaults,
  email,
  MAX_BYTES,
  MIME_TYPES,
  schema,
  steps,
  type Category,
  type DocumentMetadata,
  type DraftForm,
  type Submission,
} from './schema'

export const draftKey = 'candidate-onboarding:v1'
const draft = z.object({
  version: z.literal(1),
  savedAt: z.number().int(),
  step: z.number().int().min(0).max(1),
  location: z.string().max(100),
  years: z.string().max(12),
  status: z.enum(['', 'Employed', 'Seeking work', 'Student / new graduate']),
  skills: z.array(z.string().max(50)).max(10),
})
export function readDraft(
  storage = window.localStorage,
): z.infer<typeof draft> | undefined {
  const raw = storage.getItem(draftKey)
  if (!raw) return
  try {
    const saved = draft.safeParse(JSON.parse(raw))
    if (
      saved.success &&
      Date.now() - saved.data.savedAt < 7 * 86400000 &&
      saved.data.savedAt <= Date.now()
    )
      return saved.data
  } catch {
    /* A malformed value is discarded below. */
  }
  storage.removeItem(draftKey)
}
export function initialDraft() {
  try {
    const saved = readDraft()
    if (saved)
      return {
        step: saved.step,
        enabled: true,
        saved,
        values: {
          ...defaults,
          professional: {
            ...defaults.professional,
            status: saved.status,
            location: saved.location,
            years: saved.years,
            skills: saved.skills.map((name) => ({ name })),
          },
        },
      }
  } catch {
    /* The save status reports denied storage when saving is enabled. */
  }
  return { step: 0, enabled: false, saved: undefined, values: defaults }
}
export function careerFields({
  location,
  years,
  status,
  skills,
}: DraftForm['professional']) {
  return { location, years, status, skills: skills.map(({ name }) => name) }
}
function fingerprint(value: ReturnType<typeof careerFields>) {
  return JSON.stringify([
    value.location,
    value.years,
    value.status,
    value.skills,
  ])
}
export function useFormDraft(
  step: number,
  initial: ReturnType<typeof initialDraft>,
) {
  const { subscribe, getValues } = useFormContext<DraftForm>()
  const [enabled, setEnabled] = useState(initial.enabled)
  const [status, setStatus] = useState(
    initial.enabled ? 'Draft restored' : 'Draft saving off',
  )
  const [saved, setSaved] = useState(
    initial.saved ? fingerprint(initial.saved) : '',
  )
  const save = useCallback(() => {
    try {
      const value = draft.parse({
        version: 1,
        savedAt: Date.now(),
        step: Math.min(step, 1),
        ...careerFields(getValues('professional')),
      })
      localStorage.setItem(draftKey, JSON.stringify(value))
      setSaved(fingerprint(value))
      setStatus('Draft saved on this device')
    } catch {
      setStatus('Draft could not be saved')
    }
  }, [getValues, step])
  useEffect(() => {
    if (!enabled) return
    let timer: ReturnType<typeof setTimeout>
    const schedule = () => {
      clearTimeout(timer)
      timer = setTimeout(save, 400)
    }
    schedule()
    const unsubscribe = subscribe({
      name: 'professional',
      formState: { values: true },
      callback: schedule,
    })
    return () => {
      clearTimeout(timer)
      unsubscribe()
    }
  }, [enabled, save, subscribe])
  const clear = () => {
    setEnabled(false)
    try {
      localStorage.removeItem(draftKey)
      setStatus('Draft cleared')
    } catch {
      setStatus('Draft could not be cleared')
    }
  }
  return {
    enabled,
    status,
    clear,
    isSaved: () =>
      enabled && saved === fingerprint(careerFields(getValues('professional'))),
    enable: () => {
      setEnabled(true)
      setStatus('Saving draft…')
    },
  }
}

export function useUnsavedChanges(isDirty: () => boolean) {
  const [pending, setPending] = useState<(() => void) | null>(null)
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (isDirty()) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty])
  return {
    pending,
    cancel: () => setPending(null),
    confirm: () => {
      setPending(null)
      pending?.()
    },
    request: (leave: () => void) =>
      isDirty() ? setPending(() => leave) : leave(),
  }
}

export function useEmailAvailability(value: string) {
  const [result, setResult] = useState<{
    value: string
    message: string
    failed: boolean
  }>()
  useEffect(() => {
    if (!email.safeParse(value).success) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const available = await checkEmail(value, controller.signal)
        if (!controller.signal.aborted)
          setResult({
            value,
            message: available
              ? 'Email is available'
              : 'This email is already registered',
            failed: !available,
          })
      } catch {
        if (!controller.signal.aborted)
          setResult({
            value,
            message: 'Email check unavailable. Continue to retry.',
            failed: true,
          })
      }
    }, 350)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [value])
  if (!email.safeParse(value).success) return
  return result?.value === value
    ? result
    : { message: 'Checking email availability…', failed: false }
}

export function useStepValidation() {
  const { getValues, trigger, setError, setFocus } = useFormContext<DraftForm>()
  return async (step: number) => {
    const fields =
      step === 5
        ? ([
            'personal',
            'professional',
            'education',
            'experience',
            'documents',
          ] as const)
        : steps[step].fields
    if (fields.length && !(await trigger([...fields], { shouldFocus: true })))
      return false
    if (step === 0) {
      const currentEmail = getValues('personal.email')
      try {
        const available = await checkEmail(currentEmail)
        if (getValues('personal.email') !== currentEmail) return false
        if (available) return true
        setError('personal.email', {
          type: 'availability',
          message: 'This email is already registered',
        })
      } catch {
        setError('personal.email', {
          type: 'availability',
          message: 'Could not check this email. Try again.',
        })
      }
      setFocus('personal.email')
      return false
    }
    return true
  }
}

export function useMultiStepForm(initial: number) {
  const [step, setStep] = useState(initial)
  const [completed, setCompleted] = useState<number[]>([])
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const validate = useStepValidation()
  const advance = async (destination: number) => {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try {
      if (!(await validate(step))) {
        setCompleted((previous) => previous.filter((index) => index !== step))
        requestAnimationFrame(() => {
          const invalid = document.querySelector<HTMLElement>(
            'fieldset.step-fields [aria-invalid=true]',
          )
          const target =
            invalid ??
            document.querySelector<HTMLElement>('#form-errors') ??
            document.querySelector<HTMLElement>('.review-issues')
          target?.focus()
        })
        return
      }
      setCompleted((previous) => [...new Set([...previous, step])])
      setStep(destination)
      setEditing(false)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return {
    step,
    completed,
    busy,
    next: () => advance(editing ? 5 : step + 1),
    open: (index: number) => {
      if (lock.current) return
      if (index > step && !(editing && index === 5)) {
        if (completed.includes(index)) void advance(index)
        return
      }
      setStep(index)
      setEditing(false)
    },
    edit: (index: number) => {
      if (!lock.current) {
        setEditing(true)
        setStep(index)
      }
    },
    editing,
    reset: () => {
      setStep(0)
      setCompleted([])
      setEditing(false)
    },
  }
}
export type Workflow = ReturnType<typeof useMultiStepForm>

function removeUpload(id: string) {
  void fetch('/api/uploads/' + encodeURIComponent(id), {
    method: 'DELETE',
  }).catch(() => {})
}

export function useFileUpload(
  category: Category,
  value: DocumentMetadata | undefined,
  onChange: (value: DocumentMetadata | undefined) => void,
) {
  const active = useRef<AbortController | null>(null)
  const [selected, setSelected] = useState<File>()
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState('')
  useEffect(() => () => active.current?.abort(), [])
  const cancel = () => {
    active.current?.abort()
    active.current = null
    setProgress(null)
  }
  const upload = async (file: File) => {
    cancel()
    setSelected(file)
    setError('')
    if (!MIME_TYPES.some((type) => type === file.type)) {
      setSelected(undefined)
      setError('Select a PDF, PNG, or JPEG file.')
      return
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      setSelected(undefined)
      setError('Select a non-empty file up to 5 MB.')
      return
    }
    const controller = new AbortController()
    active.current = controller
    setProgress(0)
    try {
      const uploaded = await uploadDocument(
        category,
        file,
        controller.signal,
        setProgress,
      )
      if (controller.signal.aborted) {
        removeUpload(uploaded.id)
        return
      }
      if (value) removeUpload(value.id)
      onChange(uploaded)
      setSelected(undefined)
    } catch (error) {
      if (!controller.signal.aborted)
        setError(error instanceof Error ? error.message : 'Upload failed')
    } finally {
      if (active.current === controller) {
        active.current = null
        setProgress(null)
      }
    }
  }
  return {
    upload,
    progress,
    error,
    selected,
    cancel,
    remove: () => {
      cancel()
      if (value) removeUpload(value.id)
      onChange(undefined)
      setSelected(undefined)
      setError('')
    },
  }
}

export function useOnboardingSubmission() {
  const [reference, setReference] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const attempt = useRef<{ body: string; key: string } | undefined>(undefined)
  const lock = useRef(false)
  const clear = () => {
    setReference('')
    setError('')
    attempt.current = undefined
  }
  const submit = async (values: Submission) => {
    if (lock.current || reference) return false
    const parsed = schema.safeParse(values)
    if (!parsed.success) {
      setError('Review the form and correct invalid fields.')
      return false
    }
    lock.current = true
    setBusy(true)
    setError('')
    const body = JSON.stringify(parsed.data)
    try {
      if (attempt.current?.body !== body) {
        if (!(await checkEmail(parsed.data.personal.email)))
          throw new Error('This email is already registered.')
        attempt.current = { body, key: crypto.randomUUID() }
      }
      const result = await submitOnboarding(parsed.data, attempt.current.key)
      setReference(result.reference)
      return true
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Submission failed. Try again.',
      )
      return false
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return { reference, error, busy, submit, clear }
}
