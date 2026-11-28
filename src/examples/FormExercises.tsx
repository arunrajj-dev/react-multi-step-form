import {
  Profiler,
  useRef,
  useState,
  type FormEvent,
  type ProfilerOnRenderCallback,
} from 'react'
import {
  Controller,
  FormProvider,
  useForm,
  useFormContext,
  useWatch,
} from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'

const example = z
  .object({ contact: z.enum(['email', 'phone']), detail: z.string() })
  .superRefine(({ contact, detail }, ctx) => {
    if (
      contact === 'email'
        ? !z.email().safeParse(detail).success
        : !/^\d{7,15}$/.test(detail)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['detail'],
        message: 'Enter a valid ' + contact,
      })
  })

function Fundamentals({ controlled }: { controlled: boolean }) {
  const [values, setValues] = useState({ name: 'Avery', city: '' })
  const [message, setMessage] = useState('')
  const first = useRef<HTMLInputElement>(null)
  const form = useRef<HTMLFormElement>(null)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    if (!name) {
      setMessage('Enter a name.')
      first.current?.focus()
      return
    }
    setMessage(
      'Submitted ' + name + ' · ' + String(data.get('city') || 'No city'),
    )
  }
  return (
    <form
      ref={form}
      onSubmit={submit}
      onReset={() => {
        setValues({ name: 'Avery', city: '' })
        setMessage('')
        first.current?.focus()
      }}
    >
      <div className="field-grid">
        {(['name', 'city'] as const).map((field, index) => (
          <label key={field}>
            {field === 'name' ? 'Name' : 'City'}
            <input
              className="exercise-input"
              ref={index === 0 ? first : undefined}
              name={field}
              {...(controlled
                ? {
                    value: values[field],
                    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
                      setValues((previous) => ({
                        ...previous,
                        [field]: event.target.value,
                      })),
                  }
                : { defaultValue: field === 'name' ? 'Avery' : '' })}
            />
          </label>
        ))}
      </div>
      <div className="inline-row">
        <button className="primary">Submit example</button>
        <button className="secondary" type="reset">
          Reset example
        </button>
      </div>
      <p role="status">{message}</p>
    </form>
  )
}

function ContactFields() {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<z.input<typeof example>>()
  const contact = useWatch({ control, name: 'contact' })
  return (
    <div className="field-grid">
      <Controller
        name="contact"
        control={control}
        render={({ field }) => (
          <fieldset>
            <legend>Preferred contact</legend>
            <button
              type="button"
              className="secondary"
              aria-pressed={field.value === 'email'}
              ref={field.ref}
              onBlur={field.onBlur}
              onClick={() => field.onChange('email')}
            >
              Email
            </button>
            <button
              type="button"
              className="secondary"
              aria-pressed={field.value === 'phone'}
              onBlur={field.onBlur}
              onClick={() => field.onChange('phone')}
            >
              Phone
            </button>
          </fieldset>
        )}
      />
      <label>
        {contact === 'email' ? 'Email address' : 'Phone number'}
        <input
          className="exercise-input"
          aria-invalid={Boolean(errors.detail)}
          aria-describedby={errors.detail ? 'exercise-error' : undefined}
          {...register('detail')}
        />
      </label>
      {errors.detail && (
        <p className="field-error" id="exercise-error" role="alert">
          {errors.detail.message}
        </p>
      )}
    </div>
  )
}

function ConditionalExample() {
  const form = useForm<z.input<typeof example>>({
    resolver: zodResolver(example),
    defaultValues: { contact: 'email', detail: '' },
  })
  const [result, setResult] = useState('')
  const broad = form.watch()
  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit((value) =>
          setResult('Submitted via ' + value.contact),
        )}
      >
        <ContactFields />
        <p>
          Broad watch preview: {broad.contact} · {broad.detail}
        </p>
        <div className="inline-row">
          <button className="primary">Submit contact</button>
          <button
            className="secondary"
            type="button"
            onClick={() => {
              const contact = form.getValues('contact')
              form.setValue(
                'detail',
                contact === 'email' ? 'avery@example.test' : '5551234567',
                { shouldDirty: true },
              )
              void form.trigger('detail')
            }}
          >
            Fill fictional example
          </button>
          <button
            className="secondary"
            type="button"
            onClick={() => {
              form.reset()
              setResult('')
            }}
          >
            Reset contact
          </button>
        </div>
        <p role="status">{result}</p>
      </form>
    </FormProvider>
  )
}

export function FormExercises({ back }: { back: () => void }) {
  const samples = useRef<
    Record<string, { commits: number; milliseconds: number }>
  >({})
  const [results, setResults] = useState('')
  const measure: ProfilerOnRenderCallback = (id, phase, duration) => {
    if (phase === 'mount') return
    const previous = samples.current[id] ?? { commits: 0, milliseconds: 0 }
    samples.current[id] = {
      commits: previous.commits + 1,
      milliseconds: previous.milliseconds + duration,
    }
  }
  return (
    <main className="page exercises">
      <button
        type="button"
        className="text-button justify-self-start"
        onClick={back}
      >
        Return to onboarding
      </button>
      <header>
        <h1>React form exercises</h1>
        <p>
          Try typing the same changes into both forms, then read the React
          Profiler measurements.
        </p>
      </header>
      <section className="surface">
        <h2>Controlled inputs</h2>
        <p>
          React owns the values through useState. Each edit creates a new state
          object. Mutating the current object preserves its identity and can
          leave the UI stale.
        </p>
        <Profiler id="Controlled" onRender={measure}>
          <Fundamentals controlled />
        </Profiler>
      </section>
      <section className="surface">
        <h2>Uncontrolled inputs</h2>
        <p>
          The browser owns the current values. React supplies defaultValue, and
          FormData reads the latest values on submit.
        </p>
        <Profiler id="Uncontrolled" onRender={measure}>
          <Fundamentals controlled={false} />
        </Profiler>
      </section>
      <section className="surface">
        <h2>Rendering measurements</h2>
        <button
          className="secondary"
          type="button"
          onClick={() =>
            setResults(
              ['Controlled', 'Uncontrolled']
                .map((id) => {
                  const value = samples.current[id]
                  return (
                    id +
                    ': ' +
                    (value?.commits ?? 0) +
                    ' commits, ' +
                    (value?.milliseconds ?? 0).toFixed(2) +
                    ' ms'
                  )
                })
                .join(' · '),
            )
          }
        >
          Read session measurements
        </button>
        <p role="status">{results}</p>
      </section>
      <section className="surface">
        <h2>Conditional validation</h2>
        <p>
          The contact button group needs Controller because it exposes a custom
          value and change interface. The native detail input uses register.
        </p>
        <ConditionalExample />
      </section>
    </main>
  )
}
