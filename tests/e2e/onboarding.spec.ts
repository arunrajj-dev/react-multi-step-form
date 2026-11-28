import AxeBuilder from '@axe-core/playwright'
import { randomUUID } from 'node:crypto'
import { test, expect, type Page } from '@playwright/test'
import { personal, qualification, role, valid } from '../fixtures'

const pdf = {
  name: 'fictional-resume.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.7\n% Fictional upload fixture\n%%EOF\n'),
}
const continueStep = (page: Page) =>
  page.getByRole('button', { name: 'Continue', exact: true }).click()
async function fillPersonal(page: Page, address: string) {
  for (const [label, value] of Object.entries({
    'First name': personal.firstName,
    'Last name': personal.lastName,
    'Email address': address,
    'Phone number': personal.phone,
    'Date of birth (optional)': personal.birthDate,
    'Street address': personal.address,
    City: personal.city,
    'State or region': personal.state,
    'Postal code': personal.postalCode,
    Country: personal.country,
  })) {
    await page.getByLabel(label, { exact: true }).fill(value)
  }
}
async function fillProfessional(page: Page) {
  await page.getByLabel('Employment status').selectOption('Seeking work')
  await page.getByLabel('Years of experience').fill('3')
  await page.getByLabel('Preferred work location').fill('Remote')
  await page.getByLabel('Skill 1', { exact: true }).fill('TypeScript')
}
async function fillEducation(page: Page) {
  for (const [label, value] of Object.entries({
    Qualification: qualification.qualification,
    Institution: qualification.institution,
    'Field of study': qualification.study,
    'Start year': qualification.start,
    'End year': qualification.end,
  })) {
    await page.getByLabel(label, { exact: true }).fill(value)
  }
}

test('completes all steps on mobile, edits the review, and retries a failed submission', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const button = page.getByRole('button', { name: 'Continue', exact: true })
  await button.click()
  await expect(page.getByLabel('First name')).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  )
  await fillPersonal(page, 'mobile-' + randomUUID() + '@example.test')
  await continueStep(page)
  await fillProfessional(page)
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page.getByLabel('First name')).toHaveValue('Avery')
  await continueStep(page)
  await expect(page.getByLabel('Skill 1', { exact: true })).toHaveValue(
    'TypeScript',
  )
  await continueStep(page)
  await fillEducation(page)
  await continueStep(page)
  await page.getByRole('button', { name: 'Add experience' }).click()
  await page.getByRole('button', { name: 'Remove role 1' }).click()
  await expect(page.getByLabel('Job title')).toHaveCount(0)
  await page.getByRole('button', { name: 'Add experience' }).click()
  await page.getByLabel('Company', { exact: true }).fill(role.company)
  await page.getByLabel('Job title').fill(role.title)
  await page.getByLabel('Employment type').selectOption(role.type)
  await page.getByLabel('Start date').fill(role.start)
  await page.getByLabel('I currently work here').check()
  await expect(page.getByLabel('End date')).toHaveCount(0)
  await page.getByLabel('Technologies used').fill(role.technologies)
  await page.getByLabel('Responsibilities').fill(role.responsibilities)
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await continueStep(page)
  await expect(page.getByLabel('Company', { exact: true })).toHaveValue(
    role.company,
  )
  await continueStep(page)
  const input = page.getByLabel('Resume', { exact: true })
  await input.setInputFiles({
    name: 'invalid.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('text'),
  })
  await expect(page.getByText('Select a PDF, PNG, or JPEG file.')).toBeVisible()
  await input.setInputFiles({
    name: 'oversized.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
  })
  await expect(
    page.getByText('Select a non-empty file up to 5 MB.'),
  ).toBeVisible()
  await input.setInputFiles({
    name: 'not-a-pdf.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('not a PDF'),
  })
  await expect(page.getByRole('button', { name: 'Retry upload' })).toBeVisible()
  await input.setInputFiles(pdf)
  await expect(
    page.getByText('fictional-resume.pdf', { exact: false }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Remove resume' }).click()
  await continueStep(page)
  await expect(
    page.getByRole('link', { name: /Upload your resume to continue/ }),
  ).toBeVisible()
  await input.setInputFiles(pdf)
  await expect(
    page.getByRole('button', { name: 'Remove resume' }),
  ).toBeVisible()
  await continueStep(page)
  await expect(
    page.getByRole('heading', { name: 'Review information' }),
  ).toBeVisible()
  await expect(page.getByText('Avery', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Edit personal information' }).click()
  await page.getByLabel('First name').fill('Morgan')
  await page.getByRole('button', { name: 'Save and return to review' }).click()
  await expect(page.getByText('Morgan', { exact: true })).toBeVisible()
  await continueStep(page)
  await page.getByRole('button', { name: 'Submit onboarding' }).click()
  await expect(
    page.getByRole('link', { name: /Accept the declaration/ }),
  ).toBeVisible()
  await page.getByRole('checkbox').check()
  await expect(
    page.getByRole('link', { name: /Accept the declaration/ }),
  ).toHaveCount(0)
  await page.route(
    '**/api/submissions',
    (route) =>
      route.fulfill({
        status: 503,
        json: { message: 'Fictional outage. Retry the request.' },
      }),
    { times: 1 },
  )
  await page.getByRole('button', { name: 'Submit onboarding' }).click()
  await expect(
    page.getByText('Fictional outage. Retry the request.'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Retry submission' }).click()
  await expect(
    page.getByRole('heading', { name: 'Onboarding submitted' }),
  ).toBeVisible()
  await expect(page.getByText(/^ONB-[A-F0-9]{8}$/)).toBeVisible()
  await page.getByRole('button', { name: 'Start another form' }).click()
  await expect(page.getByLabel('First name')).toHaveValue('')
})

test('reaches the fields and navigation using only the keyboard', async ({
  page,
}) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to form' })).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('First name')).toBeFocused()
  await page.keyboard.type('Avery')
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Last name')).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(page.getByLabel('First name')).toHaveValue('Avery')
})

test('enforces uniqueness and idempotency at the API boundary', async ({
  request,
}) => {
  const upload = await request.post(
    '/api/uploads?category=resume&name=resume.pdf',
    { data: pdf.buffer, headers: { 'Content-Type': pdf.mimeType } },
  )
  expect(upload.status()).toBe(201)
  const data = {
    ...valid,
    personal: {
      ...valid.personal,
      email: 'api-' + randomUUID() + '@example.test',
    },
    documents: { resume: await upload.json() },
  }
  const key = randomUUID()
  const first = await request.post('/api/submissions', {
    data,
    headers: { 'Idempotency-Key': key },
  })
  expect(first.status()).toBe(201)
  const replay = await request.post('/api/submissions', {
    data,
    headers: { 'Idempotency-Key': key },
  })
  expect(replay.status()).toBe(200)
  expect(await replay.json()).toEqual(await first.json())
  const duplicate = await request.post('/api/submissions', {
    data,
    headers: { 'Idempotency-Key': randomUUID() },
  })
  expect(duplicate.status()).toBe(409)
  const invalid = await request.post('/api/submissions', {
    data: { ...data, declaration: false },
    headers: { 'Idempotency-Key': randomUUID() },
  })
  expect(invalid.status()).toBe(422)
})

test('passes automated accessibility checks on the form and leave dialog', async ({
  page,
}) => {
  await page.goto('/')
  const scan = () =>
    new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
  expect((await scan()).violations).toEqual([])
  await page.getByLabel('First name').fill('Avery')
  await page.getByRole('button', { name: 'Form exercises' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Keep editing' })).toBeFocused()
  expect((await scan()).violations).toEqual([])
  await page.keyboard.press('Escape')
  await expect(
    page.getByRole('button', { name: 'Form exercises' }),
  ).toBeFocused()
})

test('measures controlled and uncontrolled exercise renders', async ({
  page,
}) => {
  await page.goto('/exercises')
  const forms = page.locator('form')
  await forms.nth(0).getByLabel('City').pressSequentially('Oslo')
  await forms.nth(1).getByLabel('City').pressSequentially('Oslo')
  await page.getByRole('button', { name: 'Read session measurements' }).click()
  await expect(
    page.getByText(/Controlled: [1-9]\d* commits.*Uncontrolled: 0 commits/),
  ).toBeVisible()
  console.log(await page.getByText(/Controlled: [1-9]\d* commits/).innerText())
})

test('captures desktop and mobile application screenshots', async ({
  page,
}) => {
  test.skip(!process.env.CAPTURE_SCREENSHOTS, 'Screenshot refresh is opt-in')
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: 'Personal information' }),
  ).toBeVisible()
  await page.screenshot({
    path: 'docs/screenshots/onboarding-desktop.png',
    fullPage: true,
  })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({
    path: 'docs/screenshots/onboarding-mobile.png',
    fullPage: true,
  })
})
