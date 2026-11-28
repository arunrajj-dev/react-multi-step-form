# Architecture

- `src/onboarding/schema.ts` contains the data contract, defaults, bounds, and typed step configuration.
- `src/onboarding/OnboardingPage.tsx` owns one React Hook Form provider, the wizard shell, and navigation controls.
- `src/onboarding/steps.tsx` renders sections. `fields.tsx` centralizes labeling, error presentation, and field-level subscriptions.
- `src/onboarding/hooks.ts` owns navigation, validation, draft storage, leave protection, uploads, and submission. `api.ts` handles transport and response parsing.
- `mock-api/server.ts` provides bounded request reading, upload verification, uniqueness checks, and idempotent submission on loopback.
- `src/examples/FormExercises.tsx` provides runnable controlled, uncontrolled, conditional validation, and profiling exercises.

See the [case study](system-design-case-study.md) for flows and design trade-offs.
