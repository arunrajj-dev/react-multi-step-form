# React Multi-Step Form

A candidate onboarding portal that demonstrates how a React application collects and validates a complex form across seven steps. It includes a loopback mock API, runnable form exercises, and automated tests. Use fictional details and files.

## Run locally

Use Node.js 24 LTS and npm.

```sh
npm ci
npm run api
```

In a second terminal:

```sh
npm run dev
```

Open the local URL printed by Vite. Vite proxies `/api` to `127.0.0.1:4174`. Both processes are needed for email checks, uploads, and submission. No credentials or environment file are needed. To change the API port, set `API_PORT` to the same value in the Vite and API terminals.

`npm run build` writes static assets to `dist/`. `npm run preview` serves that build locally and also needs the mock API.

## Screenshots

![Desktop onboarding form and step navigation](docs/screenshots/onboarding-desktop.png)

![Mobile onboarding form and compact step navigation](docs/screenshots/onboarding-mobile.png)

## Wizard

| Step                     | Behavior                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------ |
| Personal information     | Contact and address fields with a debounced email availability check                       |
| Professional information | Employment-dependent fields, skills list, and optional links                               |
| Education                | One to five qualifications with year-range validation                                      |
| Work experience          | Up to five previous or current roles with conditional end dates                            |
| Documents                | Resume required, three optional categories, selection or drop, progress, cancel, and retry |
| Review                   | Section summaries, validation feedback, and direct editing                                 |
| Declaration              | Consent, full validation, submission retry, and confirmation with a reference              |

The step indicator supports returning to prior steps and revisiting completed steps. Within the session, React Hook Form keeps values when a step unmounts. Draft saving is opt-in and stores only selected career fields in this browser for up to seven days. Personal details and files must be entered again after refresh.

## Architecture

```mermaid
flowchart LR
  UI[Seven-step wizard] --> RHF[React Hook Form]
  UI --> WF[Workflow context]
  RHF --> Z[Zod schema]
  RHF --> D[Opt-in career draft]
  UI --> API[Local Node API]
  API --> Z
```

React and TypeScript power the Vite app. Tailwind CSS supplies the base styles and utilities, with project CSS for the wizard layout and components. Lucide supplies icons. Registered native controls keep values in the DOM while React Hook Form tracks them. `Controller` connects upload metadata and the exercises' custom contact control. `useFieldArray` keeps stable keys for skills, qualifications, and roles. `useWatch` limits conditional rendering to the fields that control visibility. The stepper receives navigation state through Context.

The Zod resolver validates the current section before Continue and the complete application before Submit. Hidden employment values remain available if the candidate reopens those fields and are cleared in the parsed payload. The mock API validates the payload again, checks upload IDs and email uniqueness, and returns the original reference when a request is replayed with the same idempotency key and payload.

Uploads are sent using XMLHttpRequest. The progress bar represents browser-reported bytes sent. The mock checks upload size and file signatures and keeps temporary metadata in memory. It discards file bytes after inspection.

## Verification

```sh
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Vitest, React Testing Library, and MSW cover schemas, hooks, and wizard interaction. Playwright starts Vite and the local API for Chromium tests. GitHub Actions runs the same checks and uploads browser traces on failure.

Keyboard access includes a skip link, labeled fields, a semantic stepper, visible focus, accessible file inputs, a modal leave confirmation, and error focus. The browser suite exercises keyboard navigation and mobile layout. The [accessibility notes](docs/accessibility.md) list remaining manual checks.

## Interview practice and limitations

Open **Form exercises** to compare controlled and uncontrolled inputs, use the RHF examples, and inspect session measurements with the React Profiler. Compare the number of commits after typing the same text in each form. Duration is sensitive to hardware and development build behavior.

The mock API is process-local and intended for a single developer. Restarting it clears submissions and upload metadata. The demo has no authentication, durable file storage, or identity verification. Use an authenticated API and server-side drafts in a real onboarding product.

Start with the [design case study](docs/system-design-case-study.md), [interview questions](docs/interview-questions.md), and [revision cheatsheet](docs/revision-cheatsheet.md).
