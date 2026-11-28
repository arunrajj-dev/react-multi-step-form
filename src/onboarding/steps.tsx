import { useId } from 'react'
import {
  Controller,
  useFieldArray,
  useFormContext,
  useWatch,
} from 'react-hook-form'
import { FileText, Plus, Trash2, UploadCloud } from 'lucide-react'
import { FormField } from './fields'
import { useEmailAvailability, useFileUpload, type Workflow } from './hooks'
import {
  categories,
  educationDefault,
  experienceDefault,
  MAX_ENTRIES,
  MIME_TYPES,
  schema,
  steps,
  type Category,
  type DocumentMetadata,
  type DraftForm,
} from './schema'

export function PersonalInfoStep() {
  const value = useWatch<DraftForm, 'personal.email'>({
    name: 'personal.email',
  })
  const availability = useEmailAvailability(value)
  return (
    <div className="field-grid">
      <FormField name="personal.firstName" label="First name" />
      <FormField name="personal.lastName" label="Last name" />
      <div>
        <FormField name="personal.email" label="Email address" kind="email" />
        <p
          className={availability?.failed ? 'field-error' : 'muted'}
          role="status"
        >
          {availability?.message}
        </p>
      </div>
      <FormField name="personal.phone" label="Phone number" kind="tel" />
      <FormField
        name="personal.birthDate"
        label="Date of birth"
        kind="date"
        optional
      />
      <FormField
        name="personal.gender"
        label="Gender"
        choices={[
          'Woman',
          'Man',
          'Non-binary',
          'Prefer to self-describe',
          'Prefer not to say',
        ]}
        optional
      />
      <div className="wide">
        <hr />
        <h3>Current address</h3>
        <FormField name="personal.address" label="Street address" />
      </div>
      <FormField name="personal.city" label="City" />
      <FormField name="personal.state" label="State or region" />
      <FormField name="personal.postalCode" label="Postal code" />
      <FormField name="personal.country" label="Country" />
    </div>
  )
}

export function ProfessionalInfoStep() {
  const { control } = useFormContext<DraftForm>()
  const status = useWatch({ control, name: 'professional.status' })
  const skills = useFieldArray({ control, name: 'professional.skills' })
  return (
    <>
      <div className="field-grid">
        <FormField
          name="professional.status"
          label="Employment status"
          choices={['Employed', 'Seeking work', 'Student / new graduate']}
        />
        <FormField
          name="professional.years"
          label="Years of experience"
          kind="number"
        />
        {status && status !== 'Student / new graduate' && (
          <>
            <FormField
              name="professional.company"
              label="Current or previous company"
              optional={status !== 'Employed'}
            />
            <FormField
              name="professional.designation"
              label="Designation"
              optional={status !== 'Employed'}
            />
          </>
        )}
        {status === 'Employed' && (
          <FormField name="professional.notice" label="Notice period" />
        )}
        <FormField
          name="professional.location"
          label="Preferred work location"
        />
      </div>
      <h3>Primary technical skills</h3>
      {skills.fields.map((skill, index) => (
        <div key={skill.id} className="inline-row">
          <FormField
            name={`professional.skills.${index}.name`}
            label={`Skill ${index + 1}`}
          />
          <button
            type="button"
            className="secondary"
            disabled={skills.fields.length === 1}
            aria-label={`Remove skill ${index + 1}`}
            onClick={() => skills.remove(index)}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="secondary"
        disabled={skills.fields.length >= 10}
        onClick={() => skills.append({ name: '' })}
      >
        <Plus size={16} /> Add skill
      </button>
      <hr />
      <div className="field-grid">
        <FormField
          name="professional.linkedIn"
          label="LinkedIn URL"
          kind="url"
          optional
        />
        <FormField
          name="professional.portfolio"
          label="Portfolio URL"
          kind="url"
          optional
        />
        <FormField
          name="professional.github"
          label="GitHub URL"
          kind="url"
          optional
        />
      </div>
    </>
  )
}

function EducationEntry({
  index,
  remove,
}: {
  index: number
  remove?: () => void
}) {
  return (
    <fieldset className="entry">
      <legend>Qualification {index + 1}</legend>
      <div className="field-grid">
        <FormField
          name={`education.${index}.qualification`}
          label="Qualification"
        />
        <FormField
          name={`education.${index}.institution`}
          label="Institution"
        />
        <FormField name={`education.${index}.study`} label="Field of study" />
        <FormField
          name={`education.${index}.grade`}
          label="Grade or percentage"
          optional
        />
        <FormField
          name={`education.${index}.start`}
          label="Start year"
          kind="number"
        />
        <FormField
          name={`education.${index}.end`}
          label="End year"
          kind="number"
        />
      </div>
      {remove && (
        <button className="secondary" type="button" onClick={remove}>
          Remove qualification {index + 1}
        </button>
      )}
    </fieldset>
  )
}

export function EducationStep() {
  const { control } = useFormContext<DraftForm>()
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'education',
  })
  return (
    <>
      {fields.map((item, index) => (
        <EducationEntry
          key={item.id}
          index={index}
          remove={fields.length > 1 ? () => remove(index) : undefined}
        />
      ))}
      <button
        className="secondary"
        type="button"
        disabled={fields.length >= MAX_ENTRIES}
        onClick={() => append(educationDefault)}
      >
        <Plus size={16} /> Add education
      </button>
    </>
  )
}

function ExperienceEntry({
  index,
  remove,
}: {
  index: number
  remove: () => void
}) {
  const { register, control } = useFormContext<DraftForm>()
  const current = useWatch({ control, name: `experience.${index}.current` })
  return (
    <fieldset className="entry">
      <legend>Role {index + 1}</legend>
      <div className="field-grid">
        <FormField name={`experience.${index}.company`} label="Company" />
        <FormField name={`experience.${index}.title`} label="Job title" />
        <FormField
          name={`experience.${index}.type`}
          label="Employment type"
          choices={['Full-time', 'Part-time', 'Contract', 'Internship']}
        />
        <FormField
          name={`experience.${index}.start`}
          label="Start date"
          kind="date"
        />
        <label className="check wide">
          <input type="checkbox" {...register(`experience.${index}.current`)} />{' '}
          I currently work here
        </label>
        {!current && (
          <FormField
            name={`experience.${index}.end`}
            label="End date"
            kind="date"
          />
        )}
        <FormField
          name={`experience.${index}.technologies`}
          label="Technologies used"
        />
        <div className="wide">
          <FormField
            name={`experience.${index}.responsibilities`}
            label="Responsibilities"
            multiline
          />
        </div>
      </div>
      <button className="secondary" type="button" onClick={remove}>
        Remove role {index + 1}
      </button>
    </fieldset>
  )
}

export function WorkExperienceStep() {
  const { control } = useFormContext<DraftForm>()
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'experience',
  })
  return (
    <>
      {fields.map((item, index) => (
        <ExperienceEntry
          key={item.id}
          index={index}
          remove={() => remove(index)}
        />
      ))}
      <button
        className="secondary"
        type="button"
        disabled={fields.length >= MAX_ENTRIES}
        onClick={() => append(experienceDefault)}
      >
        <Plus size={16} /> Add experience
      </button>
    </>
  )
}

const fileLabels = {
  resume: 'Resume',
  education: 'Educational certificate',
  experience: 'Experience certificate',
  other: 'Other supporting document',
}

function FileUploadField({
  category,
  value,
  onChange,
  invalid,
}: {
  category: Category
  value?: DocumentMetadata
  onChange: (value: DocumentMetadata | undefined) => void
  invalid: boolean
}) {
  const id = useId()
  const { upload, progress, error, selected, cancel, remove } = useFileUpload(
    category,
    value,
    onChange,
  )
  return (
    <section
      className="upload"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        const file = event.dataTransfer.files[0]
        if (file) void upload(file)
      }}
    >
      <div className="upload-heading">
        <UploadCloud size={20} />
        <strong>{fileLabels[category]}</strong>
        {category !== 'resume' && <span className="optional">Optional</span>}
      </div>
      <p className="muted" id={id}>
        PDF, PNG or JPEG · Up to 5 MB
      </p>
      <input
        id={'documents.' + category}
        className="file-input"
        aria-label={fileLabels[category]}
        aria-invalid={invalid || Boolean(error)}
        aria-describedby={error ? id + '-error' : id}
        type="file"
        accept={MIME_TYPES.join(',')}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          if (file) void upload(file)
          event.currentTarget.value = ''
        }}
      />
      {value && (
        <p className="inline-row">
          <FileText size={16} /> {value.name} · {(value.size / 1024).toFixed(1)}{' '}
          KB{' '}
          <button type="button" className="secondary" onClick={remove}>
            Remove {fileLabels[category].toLowerCase()}
          </button>
        </p>
      )}
      {progress !== null && (
        <div className="inline-row">
          <progress
            aria-label={fileLabels[category] + ' upload progress'}
            max={100}
            value={progress}
          />
          <button type="button" className="secondary" onClick={cancel}>
            Cancel upload
          </button>
        </div>
      )}
      {error && (
        <p className="field-error" role="alert" id={id + '-error'}>
          {error}
        </p>
      )}
      {selected && progress === null && (
        <button
          type="button"
          className="secondary"
          onClick={() => void upload(selected)}
        >
          Retry upload
        </button>
      )}
    </section>
  )
}

export function DocumentUploadStep() {
  const { control, setValue } = useFormContext<DraftForm>()
  return (
    <div className="upload-grid">
      {categories.map((category) => (
        <Controller
          key={category}
          name={`documents.${category}`}
          control={control}
          render={({ field, fieldState }) => (
            <FileUploadField
              category={category}
              value={field.value}
              onChange={(value) =>
                setValue(`documents.${category}`, value, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              invalid={fieldState.invalid}
            />
          )}
        />
      ))}
    </div>
  )
}

function readable(key: string) {
  const labels: Record<string, string> = {
    birthDate: 'Date of birth',
    study: 'Field of study',
    status: 'Employment status',
    years: 'Years of experience',
    start: 'Start',
    end: 'End',
    current: 'Currently employed',
    linkedIn: 'LinkedIn',
    github: 'GitHub',
  }
  return (
    labels[key] ??
    key
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/^./, (char) => char.toUpperCase())
  )
}

function Details({ data }: { data: object }) {
  return (
    <dl className="field-grid review-data">
      {Object.entries(data)
        .filter(([, value]) => value !== '' && value !== undefined)
        .map(([key, value]) => (
          <div key={key}>
            <dt>{readable(key)}</dt>
            <dd>
              {Array.isArray(value)
                ? value
                    .map((item) => item.name)
                    .filter(Boolean)
                    .join(', ')
                : typeof value === 'boolean'
                  ? value
                    ? 'Yes'
                    : 'No'
                  : String(value)}
            </dd>
          </div>
        ))}
    </dl>
  )
}

export function ReviewStep({ edit }: { edit: Workflow['edit'] }) {
  const { getValues } = useFormContext<DraftForm>()
  const raw = getValues()
  const parsed = schema.safeParse(raw)
  const issues = parsed.success ? [] : parsed.error.issues
  const professional = { ...raw.professional }
  if (professional.status !== 'Employed') professional.notice = ''
  if (professional.status === 'Student / new graduate') {
    professional.company = ''
    professional.designation = ''
  }
  const sections = [
    <Details data={raw.personal} />,
    <Details data={professional} />,
    raw.education.map((item, index) => <Details key={index} data={item} />),
    raw.experience.length ? (
      raw.experience.map((item, index) => (
        <Details
          key={index}
          data={{ ...item, end: item.current ? '' : item.end }}
        />
      ))
    ) : (
      <p>No roles added</p>
    ),
    <ul>
      {categories.map((category) => {
        const file = raw.documents[category]
        return (
          file && (
            <li key={category}>
              {fileLabels[category]} · {file.name} ·{' '}
              {(file.size / 1024).toFixed(1)} KB
            </li>
          )
        )
      })}
    </ul>,
  ]
  return (
    <>
      {sections.map((section, index) => {
        const step = steps[index]
        const invalid = issues.filter((issue) => issue.path[0] === step.id)
        return (
          <section className="entry" key={step.id}>
            <div className="section-heading">
              <h3>{step.title}</h3>
              <button
                type="button"
                className="secondary"
                onClick={() => edit(index)}
              >
                Edit {step.short.toLowerCase()}
              </button>
            </div>
            {invalid.length ? (
              <ul className="field-error review-issues" tabIndex={-1}>
                {invalid.map((issue, i) => (
                  <li key={i}>
                    {issue.path
                      .slice(1)
                      .map((part) =>
                        typeof part === 'number'
                          ? part + 1
                          : readable(String(part)),
                      )
                      .join(' · ') || step.title}
                    : {issue.message}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="valid">Ready to submit</p>
            )}
            {section}
          </section>
        )
      })}
    </>
  )
}

export function DeclarationStep() {
  const { register, control } = useFormContext<DraftForm>()
  return (
    <>
      <div className="notice">
        <h3>Privacy notice</h3>
        <p>
          This demo accepts fictional information only. The local API keeps
          upload metadata and submission references in memory until it restarts.
          Draft saving is optional and stores a limited set of career fields on
          this device.
        </p>
      </div>
      <Controller
        name="declaration"
        control={control}
        render={({ fieldState }) => (
          <label className="check">
            <input
              type="checkbox"
              id="declaration"
              aria-invalid={fieldState.invalid}
              aria-describedby={fieldState.invalid ? 'form-errors' : undefined}
              {...register('declaration')}
            />{' '}
            I confirm that the information I provided is accurate and ready for
            submission.
          </label>
        )}
      />
    </>
  )
}
