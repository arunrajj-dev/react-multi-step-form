import { describe, expect, it } from 'vitest'
import { MAX_ENTRIES, schema } from '../src/onboarding/schema'
import { valid, role, qualification } from './fixtures'

describe('Onboarding schema', () => {
  it('accepts a complete application', () =>
    expect(schema.safeParse(valid).success).toBe(true))
  it('rejects an invalid email', () =>
    expect(
      schema.safeParse({
        ...valid,
        personal: { ...valid.personal, email: 'invalid' },
      }).success,
    ).toBe(false))
  it('rejects impossible dates', () =>
    expect(
      schema.safeParse({
        ...valid,
        personal: { ...valid.personal, birthDate: '2020-02-31' },
      }).success,
    ).toBe(false))
  it('requires company, designation and notice for employed candidates', () => {
    const result = schema.safeParse({
      ...valid,
      professional: { ...valid.professional, status: 'Employed' },
    })
    expect(result.error?.issues.map((issue) => issue.path.join('.'))).toEqual([
      'professional.company',
      'professional.designation',
      'professional.notice',
    ])
  })
  it('strips hidden employment details from the payload', () => {
    const data = schema.parse({
      ...valid,
      professional: {
        ...valid.professional,
        status: 'Student / new graduate',
        company: 'Hidden',
        designation: 'Hidden',
        notice: 'Hidden',
      },
    })
    expect(data.professional).toMatchObject({
      company: '',
      designation: '',
      notice: '',
    })
  })
  it('validates education year ranges', () =>
    expect(
      schema.safeParse({
        ...valid,
        education: [{ ...qualification, end: '2010' }],
      }).error?.issues[0].path,
    ).toEqual(['education', 0, 'end']))
  it('requires at least one qualification', () =>
    expect(schema.safeParse({ ...valid, education: [] }).success).toBe(false))
  it('enforces maximum qualifications', () =>
    expect(
      schema.safeParse({
        ...valid,
        education: Array(MAX_ENTRIES + 1).fill(qualification),
      }).success,
    ).toBe(false))
  it('enforces maximum roles', () =>
    expect(
      schema.safeParse({
        ...valid,
        experience: Array(MAX_ENTRIES + 1).fill(role),
      }).success,
    ).toBe(false))
  it('validates employment date ranges', () =>
    expect(
      schema.safeParse({
        ...valid,
        experience: [{ ...role, end: '2010-01-01' }],
      }).error?.issues[0].path,
    ).toEqual(['experience', 0, 'end']))
  it('omits the employment end date while currently employed', () =>
    expect(
      schema.parse({
        ...valid,
        experience: [{ ...role, current: true, end: '2010-01-01' }],
      }).experience[0].end,
    ).toBe(''))
  it('requires a resume', () =>
    expect(
      schema.safeParse({ ...valid, documents: {} }).error?.issues[0].path,
    ).toEqual(['documents', 'resume']))
  it('requires the declaration', () =>
    expect(schema.safeParse({ ...valid, declaration: false }).success).toBe(
      false,
    ))
})
