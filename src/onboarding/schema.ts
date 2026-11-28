import { z } from 'zod'

const required = (max = 100) =>
  z.string().trim().min(1, 'This field is required').max(max)
const optional = z.string().trim().max(120)
const today = () => new Date().toISOString().slice(0, 10)
const pastDate = z.iso
  .date({ error: 'Enter a valid date' })
  .refine((value) => value <= today(), 'Date cannot be in the future')
const year = z
  .string()
  .regex(/^\d{4}$/, 'Enter a four-digit year')
  .refine(
    (value) =>
      Number(value) >= 1900 && Number(value) <= new Date().getFullYear(),
    'Enter a year between 1900 and the current year',
  )
const link = z.union([z.literal(''), z.url({ protocol: /^https?$/ })])
export const MAX_ENTRIES = 5
export const MAX_BYTES = 5 * 1024 * 1024
export const MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
] as const
export const categories = [
  'resume',
  'education',
  'experience',
  'other',
] as const
export type Category = (typeof categories)[number]
export const metadata = z.object({
  id: z.uuid(),
  name: required(255),
  size: z.number().int().positive().max(MAX_BYTES),
  type: z.enum(MIME_TYPES),
})
export type DocumentMetadata = z.infer<typeof metadata>
export const documents = z
  .partialRecord(z.enum(categories), metadata.optional())
  .superRefine((value, ctx) => {
    if (!value.resume)
      ctx.addIssue({
        code: 'custom',
        path: ['resume'],
        message: 'Upload your resume to continue',
      })
  })
export const email = z.email({ error: 'Enter a valid email address' }).max(254)
const personal = z.object({
  firstName: required(60),
  lastName: required(60),
  email,
  phone: z
    .string()
    .regex(/^\+?[0-9 ().-]{7,24}$/, 'Enter a valid phone number')
    .refine((value) => {
      const count = value.replace(/\D/g, '').length
      return count >= 7 && count <= 15
    }, 'Enter 7 to 15 digits'),
  birthDate: z.union([
    z.literal(''),
    pastDate.refine((value) => value < today(), 'Enter a past date of birth'),
  ]),
  gender: z.enum([
    '',
    'Woman',
    'Man',
    'Non-binary',
    'Prefer to self-describe',
    'Prefer not to say',
  ]),
  address: required(180),
  city: required(),
  state: required(),
  postalCode: required(20),
  country: required(),
})
const professional = z
  .object({
    status: z.string().pipe(
      z.enum(['Employed', 'Seeking work', 'Student / new graduate'], {
        error: 'Select an employment status',
      }),
    ),
    years: z
      .string()
      .regex(/^\d+(\.\d{1,2})?$/, 'Enter a number of years')
      .refine((value) => Number(value) <= 70, 'Enter up to 70 years'),
    company: optional,
    designation: optional,
    notice: optional,
    location: required(),
    skills: z
      .array(z.object({ name: required(50) }))
      .min(1)
      .max(10),
    linkedIn: link,
    portfolio: link,
    github: link,
  })
  .superRefine((value, ctx) => {
    if (value.status === 'Employed') {
      for (const key of ['company', 'designation', 'notice'] as const) {
        if (!value[key])
          ctx.addIssue({
            code: 'custom',
            path: [key],
            message: 'This field is required while employed',
          })
      }
    }
  })
  .transform((value) => ({
    ...value,
    company: value.status === 'Student / new graduate' ? '' : value.company,
    designation:
      value.status === 'Student / new graduate' ? '' : value.designation,
    notice: value.status === 'Employed' ? value.notice : '',
  }))
const educationEntry = z
  .object({
    qualification: required(),
    institution: required(),
    study: required(),
    start: year,
    end: year,
    grade: optional,
  })
  .refine((value) => Number(value.end) >= Number(value.start), {
    path: ['end'],
    message: 'End year must be on or after the start year',
  })
const experienceEntry = z
  .object({
    company: required(),
    title: required(),
    type: z.string().pipe(
      z.enum(['Full-time', 'Part-time', 'Contract', 'Internship'], {
        error: 'Select an employment type',
      }),
    ),
    start: pastDate,
    end: z.string(),
    current: z.boolean(),
    responsibilities: required(800),
    technologies: required(200),
  })
  .superRefine((value, ctx) => {
    if (
      !value.current &&
      (!pastDate.safeParse(value.end).success || value.end < value.start)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['end'],
        message: 'Enter an end date on or after the start date',
      })
  })
  .transform((value) => ({ ...value, end: value.current ? '' : value.end }))
export const schema = z.object({
  personal,
  professional,
  education: z
    .array(educationEntry)
    .min(1, 'Add at least one education entry')
    .max(MAX_ENTRIES),
  experience: z.array(experienceEntry).max(MAX_ENTRIES),
  documents,
  declaration: z
    .boolean()
    .refine(Boolean, 'Accept the declaration before submitting'),
})
export type FormInput = z.input<typeof schema>
export type DraftForm = FormInput
export type Submission = z.output<typeof schema>
export const educationDefault = {
  qualification: '',
  institution: '',
  study: '',
  start: '',
  end: '',
  grade: '',
}
export const experienceDefault: DraftForm['experience'][number] = {
  company: '',
  title: '',
  type: '',
  start: '',
  end: '',
  current: false,
  responsibilities: '',
  technologies: '',
}
export const defaults: DraftForm = {
  personal: {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    birthDate: '',
    gender: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
  },
  professional: {
    status: '',
    years: '',
    company: '',
    designation: '',
    notice: '',
    location: '',
    skills: [{ name: '' }],
    linkedIn: '',
    portfolio: '',
    github: '',
  },
  education: [educationDefault],
  experience: [],
  documents: {},
  declaration: false,
}
export const steps = [
  {
    id: 'personal',
    title: 'Personal information',
    short: 'Personal information',
    description: 'Enter your contact details and current address.',
    fields: ['personal'],
  },
  {
    id: 'professional',
    title: 'Professional information',
    short: 'Professional details',
    description: 'Tell us about your skills and employment.',
    fields: ['professional'],
  },
  {
    id: 'education',
    title: 'Education',
    short: 'Education',
    description:
      'Add up to five qualifications, starting with the most recent.',
    fields: ['education'],
  },
  {
    id: 'experience',
    title: 'Work experience',
    short: 'Work experience',
    description:
      'Add up to five roles. You can continue without adding a role.',
    fields: ['experience'],
  },
  {
    id: 'documents',
    title: 'Document upload',
    short: 'Documents',
    description: 'Upload your resume and any relevant supporting documents.',
    fields: ['documents'],
  },
  {
    id: 'review',
    title: 'Review information',
    short: 'Review',
    description: 'Check your details and edit any section before continuing.',
    fields: [],
  },
  {
    id: 'declaration',
    title: 'Declaration and submission',
    short: 'Declaration',
    description: 'Confirm your details and submit your onboarding form.',
    fields: ['declaration'],
  },
] as const satisfies readonly {
  id: string
  title: string
  short: string
  description: string
  fields: readonly (keyof DraftForm)[]
}[]
