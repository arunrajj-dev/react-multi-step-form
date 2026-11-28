import type { ReactNode } from 'react'
import {
  get,
  useFormContext,
  useFormState,
  type FieldPath,
} from 'react-hook-form'
import type { DraftForm } from './schema'

export function FormError({
  id,
  children,
}: {
  id: string
  children: ReactNode
}) {
  return (
    <p className="field-error" id={id}>
      {children}
    </p>
  )
}

export function FormField({
  name,
  label,
  optional = false,
  kind = 'text',
  choices,
  multiline = false,
}: {
  name: FieldPath<DraftForm>
  label: string
  optional?: boolean
  kind?: string
  choices?: readonly string[]
  multiline?: boolean
}) {
  const { register, control } = useFormContext<DraftForm>()
  const { errors } = useFormState({ control, name, exact: true })
  const issue = get(errors, name)
  const error =
    issue &&
    typeof issue === 'object' &&
    'message' in issue &&
    typeof issue.message === 'string'
      ? issue.message
      : undefined
  const attributes = {
    id: name,
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? name + '-error' : undefined,
    'aria-required': !optional,
    ...register(name),
  }
  return (
    <div className="field">
      <label htmlFor={name}>
        {label}
        {optional && <span className="optional"> (optional)</span>}
      </label>
      {choices ? (
        <select {...attributes}>
          <option value="">Select an option</option>
          {choices.map((choice) => (
            <option key={choice}>{choice}</option>
          ))}
        </select>
      ) : multiline ? (
        <textarea {...attributes} rows={4} />
      ) : (
        <input
          {...attributes}
          type={kind}
          step={kind === 'number' ? 'any' : undefined}
          autoComplete={name === 'personal.email' ? 'email' : undefined}
        />
      )}
      {error && <FormError id={name + '-error'}>{error}</FormError>}
    </div>
  )
}

export function FormErrorSummary({
  section,
}: {
  section: keyof DraftForm | 'review'
}) {
  const { control } = useFormContext<DraftForm>()
  const { errors } = useFormState({
    control,
    name: section === 'review' ? undefined : section,
  })
  if (section === 'review' || !errors[section]) return null
  const messages: { path: string; message: string }[] = []
  function collect(value: unknown, path: string) {
    if (!value || typeof value !== 'object') return
    if ('message' in value && typeof value.message === 'string') {
      messages.push({ path, message: value.message })
      return
    }
    for (const [key, child] of Object.entries(value)) {
      if (!['ref', 'type', 'types'].includes(key))
        collect(child, key === 'root' ? path : path + '.' + key)
    }
  }
  collect(errors[section], section)
  if (!messages.length) return null
  return (
    <div id="form-errors" className="alert" tabIndex={-1} role="alert">
      <strong>Check the highlighted fields</strong>
      <ul>
        {messages.map(({ path, message }) => (
          <li key={path}>
            <a
              href={'#' + path}
              onClick={(event) => {
                const target = document.getElementById(path)
                if (target) {
                  event.preventDefault()
                  target.focus()
                }
              }}
            >
              {path
                .split('.')
                .slice(1)
                .join(' ')
                .replace(/([a-z])([A-Z])/g, '$1 $2') || section}
              : {message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
