import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  FormProvider,
  useForm,
  useFormContext,
  useFormState,
} from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  BriefcaseBusiness,
  Check,
  CircleCheck,
  ClipboardCheck,
  Cloud,
  FileText,
  GraduationCap,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { FormErrorSummary } from './fields'
import {
  initialDraft,
  useFormDraft,
  useMultiStepForm,
  useOnboardingSubmission,
  useUnsavedChanges,
  type Workflow,
} from './hooks'
import { schema, steps, type DraftForm, type Submission } from './schema'
import {
  DeclarationStep,
  DocumentUploadStep,
  EducationStep,
  PersonalInfoStep,
  ProfessionalInfoStep,
  ReviewStep,
  WorkExperienceStep,
} from './steps'

const context = createContext<Workflow | null>(null)
function useWorkflow() {
  const value = useContext(context)
  if (!value) throw new Error('Workflow provider is missing')
  return value
}
const icons = [
  UserRound,
  BriefcaseBusiness,
  GraduationCap,
  ClipboardCheck,
  FileText,
  CircleCheck,
  ShieldCheck,
]

function FormStepper({ disabled }: { disabled: boolean }) {
  const { step, completed, open } = useWorkflow()
  return (
    <aside className="sidebar">
      <div className="step-progress">
        <span>YOUR PROGRESS</span>
        <strong>
          {step + 1} of {steps.length} steps
        </strong>
      </div>
      <progress
        max={steps.length}
        value={step + 1}
        aria-label="Onboarding progress"
      />
      <nav aria-label="Onboarding steps">
        <ol>
          {steps.map(({ id, short }, index) => {
            const Icon = icons[index]
            return (
              <li key={id}>
                <button
                  type="button"
                  className="step-link"
                  aria-current={index === step ? 'step' : undefined}
                  disabled={
                    disabled ||
                    index === step ||
                    (index > step && !completed.includes(index))
                  }
                  onClick={() => open(index)}
                >
                  <span className="step-icon">
                    {completed.includes(index) && index !== step ? (
                      <Check size={17} />
                    ) : (
                      <Icon size={17} />
                    )}
                  </span>
                  <span>
                    {short}
                    {completed.includes(index) && (
                      <span className="sr-only">, completed</span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>
      <div className="sidebar-note">
        <ShieldCheck size={19} />
        <p>
          <strong>Demo workspace</strong>
          <br />
          Use fictional candidate information.
        </p>
      </div>
    </aside>
  )
}

function StepHeader({
  title,
  description,
}: {
  title: string
  description: string
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const mounted = useRef('')
  useEffect(() => {
    if (mounted.current && mounted.current !== title) heading.current?.focus()
    mounted.current = title
  }, [title])
  return (
    <header className="step-header">
      <h2 tabIndex={-1} ref={heading}>
        {title}
      </h2>
      <p>{description}</p>
    </header>
  )
}

function LoadingButton({
  busy,
  children,
}: {
  busy: boolean
  children: ReactNode
}) {
  return (
    <button className="primary" type="submit" disabled={busy}>
      {children}
    </button>
  )
}

function StepNavigation({ busy, retry }: { busy: boolean; retry: boolean }) {
  const { step, editing, open } = useWorkflow()
  return (
    <footer className="step-footer">
      <button
        className="secondary"
        type="button"
        disabled={busy || (!step && !editing)}
        onClick={() => open(editing ? 5 : step - 1)}
      >
        {editing ? 'Back to review' : 'Back'}
      </button>
      <LoadingButton busy={busy}>
        {busy
          ? step === 6
            ? 'Submitting…'
            : 'Checking…'
          : step === 6
            ? retry
              ? 'Retry submission'
              : 'Submit onboarding'
            : editing
              ? 'Save and return to review'
              : 'Continue'}
      </LoadingButton>
    </footer>
  )
}

function SaveDraftIndicator({
  draft,
}: {
  draft: ReturnType<typeof useFormDraft>
}) {
  return (
    <div className="draft">
      <div className="inline-row">
        <Cloud size={17} />
        <span role="status">{draft.status}</span>
      </div>
      <div className="inline-row">
        {draft.enabled ? (
          <button type="button" className="text-button" onClick={draft.clear}>
            Clear draft
          </button>
        ) : (
          <button type="button" className="text-button" onClick={draft.enable}>
            Enable draft
          </button>
        )}
      </div>
      <p>
        Only employment status, years, preferred location, and skills are saved
        for seven days.
      </p>
    </div>
  )
}

function UnsavedChangesDialog({
  cancel,
  confirm,
}: {
  cancel: () => void
  confirm: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const modal = dialog.current
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    modal?.showModal()
    return () => {
      if (modal?.open) modal.close()
    }
  }, [])
  function keepEditing() {
    dialog.current?.close()
    opener.current?.focus()
    cancel()
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="leave-title"
      onCancel={(event) => {
        event.preventDefault()
        keepEditing()
      }}
    >
      <h2 id="leave-title">Leave onboarding?</h2>
      <p>
        Changes outside the saved career fields will be lost. Any pending
        uploads will be cancelled.
      </p>
      <div className="inline-row">
        <button type="button" className="secondary" onClick={keepEditing}>
          Keep editing
        </button>
        <button type="button" className="primary" onClick={confirm}>
          Leave onboarding
        </button>
      </div>
    </dialog>
  )
}

function SubmissionError({ message }: { message: string }) {
  return (
    <p className="alert" role="alert">
      {message}
    </p>
  )
}

function SubmissionSuccess({
  reference,
  reset,
}: {
  reference: string
  reset: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  return (
    <section className="surface success">
      <CircleCheck size={48} />
      <h2 ref={heading} tabIndex={-1}>
        Onboarding submitted
      </h2>
      <p>
        Your submission reference is <strong>{reference}</strong>.
      </p>
      <button className="primary" type="button" onClick={reset}>
        Start another form
      </button>
    </section>
  )
}

function OnboardingLayout({
  workflow,
  children,
  leave,
}: {
  workflow: Workflow
  children: ReactNode
  leave: () => void
}) {
  return (
    <context.Provider value={workflow}>
      <a className="skip" href="#wizard">
        Skip to form
      </a>
      <div className="top-bar">
        <div className="top-inner">
          <div className="brand">
            <span>
              <BriefcaseBusiness size={21} />
            </span>
            Candidate Portal
          </div>
          <button type="button" className="text-button" onClick={leave}>
            Form exercises
          </button>
        </div>
      </div>
      <main id="wizard" tabIndex={-1} className="page">
        <header className="page-header">
          <h1>Candidate onboarding</h1>
          <p>
            Complete your profile, upload your documents, and review before
            submitting.
          </p>
        </header>
        {children}
      </main>
    </context.Provider>
  )
}

function Wizard({
  initial,
  openExercises,
}: {
  initial: ReturnType<typeof initialDraft>
  openExercises: () => void
}) {
  const workflow = useMultiStepForm(initial.step)
  const { step, editing } = workflow
  const { control, handleSubmit, reset, getValues, setFocus } = useFormContext<
    DraftForm,
    unknown,
    Submission
  >()
  const { dirtyFields, isDirty } = useFormState({ control })
  const draft = useFormDraft(step, initial)
  const submission = useOnboardingSubmission()
  const hasVolatileProfessional = Object.keys(
    dirtyFields.professional ?? {},
  ).some((key) => !['status', 'location', 'years', 'skills'].includes(key))
  const guard = useUnsavedChanges(
    () =>
      isDirty &&
      (!draft.isSaved() ||
        hasVolatileProfessional ||
        Object.keys(dirtyFields).some((key) => key !== 'professional')),
  )
  const current = steps[step]
  const busy = workflow.busy || submission.busy
  const screens = [
    <PersonalInfoStep />,
    <ProfessionalInfoStep />,
    <EducationStep />,
    <WorkExperienceStep />,
    <DocumentUploadStep />,
    <ReviewStep edit={workflow.edit} />,
    <DeclarationStep />,
  ]
  function leave() {
    for (const file of Object.values(getValues('documents'))) {
      if (!file) continue
      void fetch('/api/uploads/' + file.id, { method: 'DELETE' }).catch(
        () => {},
      )
    }
    openExercises()
  }
  return (
    <OnboardingLayout
      workflow={workflow}
      leave={() => {
        if (!busy) guard.request(leave)
      }}
    >
      {guard.pending && (
        <UnsavedChangesDialog cancel={guard.cancel} confirm={guard.confirm} />
      )}
      {submission.reference ? (
        <SubmissionSuccess
          reference={submission.reference}
          reset={() => {
            submission.clear()
            workflow.reset()
          }}
        />
      ) : (
        <div className="wizard-grid">
          <FormStepper disabled={busy} />
          <div>
            <div className="surface">
              <StepHeader
                title={current.title}
                description={current.description}
              />
              <form
                noValidate
                onSubmit={(event) => {
                  if (step !== 6) {
                    event.preventDefault()
                    void workflow.next()
                    return
                  }
                  void handleSubmit(
                    async (values) => {
                      if (await submission.submit(values)) {
                        draft.clear()
                        reset()
                      }
                    },
                    (errors) => {
                      const invalid = steps.findIndex(
                        ({ id }) => id !== 'review' && id in errors,
                      )
                      if (invalid >= 0 && invalid < 6) {
                        workflow.open(5)
                        return
                      }
                      setFocus('declaration')
                    },
                  )(event)
                }}
              >
                <div className="step-body">
                  {step < 5 && (
                    <p className="required-note">
                      Fields are required unless marked optional.
                    </p>
                  )}
                  {editing && <p className="valid">Editing from review</p>}
                  <FormErrorSummary section={current.id} />
                  <fieldset
                    className="step-fields"
                    disabled={busy}
                    key={current.id}
                  >
                    {screens[step]}
                  </fieldset>
                  {step === 6 && submission.error && (
                    <SubmissionError message={submission.error} />
                  )}
                </div>
                <StepNavigation busy={busy} retry={Boolean(submission.error)} />
              </form>
            </div>
            <SaveDraftIndicator draft={draft} />
          </div>
        </div>
      )}
    </OnboardingLayout>
  )
}

export function OnboardingPage({
  openExercises,
}: {
  openExercises: () => void
}) {
  const [initial] = useState(initialDraft)
  const form = useForm<DraftForm, unknown, Submission>({
    defaultValues: initial.values,
    mode: 'onBlur',
    reValidateMode: 'onChange',
    resolver: zodResolver(schema),
    shouldFocusError: false,
  })
  return (
    <FormProvider {...form}>
      <Wizard initial={initial} openExercises={openExercises} />
    </FormProvider>
  )
}
