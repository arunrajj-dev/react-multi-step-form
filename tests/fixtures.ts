import { defaults, type DraftForm } from '../src/onboarding/schema'
export const personal = {
  firstName: 'Avery',
  lastName: 'Example',
  email: 'avery@example.test',
  phone: '+1 555 123 4567',
  birthDate: '1997-02-15',
  gender: '',
  address: '10 Fictional Lane',
  city: 'Sample City',
  state: 'Example State',
  postalCode: '12345',
  country: 'United States',
} satisfies DraftForm['personal']
export const resume = {
  id: '4598cfd3-174a-42d9-844b-40b7031bcb7b',
  name: 'resume.pdf',
  size: 19,
  type: 'application/pdf',
} as const
export const qualification = {
  qualification: 'BSc',
  institution: 'Fictional University',
  study: 'Computer Science',
  start: '2016',
  end: '2020',
  grade: '',
}
export const role = {
  company: 'Example Studio',
  title: 'Engineer',
  type: 'Full-time',
  start: '2020-01-01',
  end: '2023-01-01',
  current: false,
  responsibilities: 'Built internal tools',
  technologies: 'TypeScript',
}
export const valid: DraftForm = {
  ...defaults,
  personal,
  professional: {
    ...defaults.professional,
    status: 'Seeking work',
    years: '3',
    location: 'Remote',
    skills: [{ name: 'TypeScript' }],
  },
  education: [qualification],
  experience: [role],
  documents: { resume },
  declaration: true,
}
