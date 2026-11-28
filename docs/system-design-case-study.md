# Designing a Scalable Multi-Step Candidate Onboarding Form

## Problem and requirements

A candidate needs to provide contact details, career history, supporting documents, and a declaration. A single dense form makes it difficult to see progress, recover from errors, and review related fields. The seven-step workflow groups that information, supports repeated entries, allows corrections, and returns a submission reference.

The workflow should remain responsive on a phone, work with a keyboard, preserve session values during edits, and give actionable feedback when validation or the network fails. The demo runs locally without credentials and accepts fictional data.

## Component architecture

```mermaid
flowchart TD
  App --> Page[OnboardingPage]
  App --> Exercises[Form exercises]
  Page --> Provider[FormProvider]
  Provider --> Wizard
  Wizard --> Layout[OnboardingLayout]
  Layout --> Stepper[FormStepper]
  Layout --> Section[Active step]
  Section --> Fields[Registered fields and field arrays]
  Section --> Upload[Upload control]
  Wizard --> Hooks[Workflow hooks]
  Upload --> API[Loopback API]
  Hooks --> API
```

The page creates the form once. The wizard coordinates workflow transitions. The layout, stepper, navigation footer, fields, and error summary handle presentation. Each section owns its field arrangement and conditional rendering. The API module parses responses and owns HTTP transport details.

## Data and shared state

```mermaid
flowchart LR
  Defaults --> Form[React Hook Form state]
  Draft --> Form
  Inputs[Native controls] -->|register| Form
  Upload[Upload metadata] -->|Controller and setValue| Form
  Form --> Array[Field arrays]
  Form --> Review[Read-only snapshot]
  Workflow[Workflow Context] --> Stepper
  Workflow --> Navigation
```

The model nests personal and professional objects, arrays of qualifications and experiences, a partial document record keyed by category, and a declaration flag. Text-backed numeric inputs remain strings, enabling empty input states. The schema bounds and validates their numeric meaning. Zod input types describe editable form values and output types capture validated enums and normalized hidden fields.

React Hook Form owns values, dirty state, touched state, and errors. Context shares navigation state. A single parent keeps both mechanisms alive across step unmounts. The careers draft and upload objects have separate lifetimes.

## Navigation and review

```mermaid
flowchart TD
  Open[Open current section] --> Continue
  Continue --> Valid{Section valid?}
  Valid -->|No| Errors[Show errors and focus an invalid field]
  Errors --> Open
  Valid -->|Yes| Editing{Editing from review?}
  Editing -->|Yes| Review
  Editing -->|No| Next[Open next step]
  Next --> Review
  Review -->|Edit section| Open
  Review -->|Continue| Declaration
```

The step configuration lists typed field roots. Back preserves current edits. Continue validates the active root and marks it completed. A prior step can be reopened. Review displays schema issues and enables section editing. Continuing from Review validates all information sections. A restored career draft can resume at Professional, followed by a requirement to re-enter personal details before final submission.

## Validation, conditional fields, and arrays

```mermaid
flowchart LR
  Blur --> Resolver
  Continue --> Roots[Active field roots]
  Roots --> Resolver
  Submit --> Resolver
  Resolver --> Schema[Zod schema]
  Schema -->|Issues| Feedback[Field messages and summary]
  Schema -->|Parsed values| Payload
  Payload --> Server[Server schema and domain checks]
```

Zod validates lengths, URLs, numeric bounds, enum choices, ISO dates, and nested objects. Education end years must follow start years. Employed candidates must supply company, designation, and notice period. An active role may omit its end date. Hidden professional values survive toggles during a session and are cleared in the parsed payload where inapplicable. Active roles submit an empty end date.

`useFieldArray` provides stable keys and mutators for skills, education, and work history. The education step requires at least one qualification. Education and work arrays have five-row limits. Validation issues retain array indexes for locating the relevant entry.

Email availability checks debounce the current valid email, cancel superseded requests, and refuse stale results. Continue and fresh submission attempts check again. The API makes the authoritative uniqueness decision when accepting the submission.

## Draft lifecycle

```mermaid
flowchart TD
  Load --> Read[Read versioned draft]
  Read --> Valid{Schema and expiry valid?}
  Valid -->|Yes| Merge[Restore allowlisted values]
  Valid -->|No| Defaults[Use defaults and discard invalid cache]
  Edit --> OptIn{Draft saving enabled?}
  OptIn -->|Yes| Debounce[Debounced subscription]
  Debounce --> Save[Save career fields and safe resume step]
  Save --> Clear[Clear on request or success]
```

Opt-in browser drafts expire after seven days. Restore validates version, shape, timestamp, and bounds. The draft allowlist excludes personal fields, work history, uploaded files, and consent. Unsaved changes protection checks for volatile values and compares edited career fields with the last successfully stored snapshot.

## Upload lifecycle

```mermaid
flowchart TD
  Select[Select or drop file] --> Client[Check type and byte limit]
  Client --> Send[Send bytes and report progress]
  Send --> Inspect[API checks signature and size]
  Inspect -->|Valid| Metadata[Save timed metadata ID]
  Inspect -->|Rejected| Retry[Show error and offer retry]
  Send -->|Cancel| Abort[Abort request]
  Metadata -->|Replace or remove| Cleanup[Delete previous ID]
  Metadata -->|Submit| Consume[Validate and consume upload ID]
```

The client holds a selected file temporarily for retries and releases it after success or removal. XMLHttpRequest reports transfer progress. The server bounds input bytes and validates file signatures, then retains metadata only. A failed replacement keeps the previous successful upload available. Upload IDs expire and explicit removal requests clean up metadata earlier.

## Submission lifecycle and errors

```mermaid
flowchart TD
  Submit --> Schema[Validate complete schema]
  Schema -->|Invalid| Correct[Show errors or return to review]
  Schema -->|Valid| Key[Create or reuse idempotency key]
  Key --> API[POST submission]
  API --> Prior{Existing key?}
  Prior -->|Same payload| Reference[Return reference]
  Prior -->|Different payload| Conflict[Return conflict]
  Prior -->|New key| Authority[Verify upload IDs and email uniqueness]
  Authority --> Commit[Record reference and reserve email]
  Commit --> Reference
  API -->|Network error| Retry[Retry with same key]
  Reference --> Reset[Clear draft and show confirmation]
```

A synchronous client lock blocks concurrent submission attempts. A failed request can reuse the same key for an identical payload. The server checks the key and payload hash before checking uniqueness, so a replay can recover the original reference after a lost response. The mock performs the in-memory update without an asynchronous gap between its checks and writes. Server errors use clear messages and preserve form values. Upload validation issues can be corrected by revisiting Documents.

## Accessibility and performance

Semantic labels and legends identify controls and repeated entries. The stepper indicates the current step, errors are associated with fields, and the confirmation dialog manages modal focus. The layout adapts from two columns to a single column. Keyboard and mobile checks run in Chromium.

Native fields avoid React-managed value updates on every keystroke. `useWatch` scopes conditional subscriptions, while individual fields subscribe to their own errors. Error summaries subscribe by section and the draft uses a non-rendering subscription. Bounded array lengths keep the workflow practical. The exercises report actual Profiler commits and measured duration for the session. A production performance budget would need representative devices and a reproducible production profiling setup.

## Security, scalability, and trade-offs

The mock binds to loopback and keeps state in memory. File checks inspect size and signatures. A production service would add authentication, authorization, parsing and malware scanning, retention and deletion controls, and private object storage. A database unique constraint should protect candidate email and idempotency keys in a transaction. Separate clients or processes cannot rely on this mock's maps for coordination.

| Decision                          | Trade-off                                                                                                                                                                                       |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useState` or React Hook Form     | Local state is direct for small controlled inputs. RHF provides subscriptions and array management for a larger form, with a library contract to learn.                                         |
| Context or prop drilling          | Explicit props remain simple for nearby children. Context helps deeply nested controls share workflow actions, with a render cost when provider values change.                                  |
| Client or server validation       | Client rules provide immediate guidance. Server rules are authoritative and can validate stored state, at the cost of a network request.                                                        |
| Browser or server drafts          | Local storage is quick and requires no account. Server drafts can support multi-device resume, authorization, and retention, with extra infrastructure.                                         |
| Single page or routed steps       | A single provider and internal state simplify progression and editing. Routed steps improve deep links and history but require explicit guards, restore rules, and a provider above the routes. |
| Controlled or uncontrolled inputs | Controlled inputs suit custom value APIs and immediate transforms. Native uncontrolled inputs simplify registration and reduce value updates through React.                                     |

The local service does not retain uploaded content or survive restart. A browser reload can restore only the allowlisted subset. Native browser unload protection has platform limits. These constraints keep the example focused on the React workflow.
