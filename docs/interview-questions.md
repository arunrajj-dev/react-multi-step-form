# React form interview questions

Examples use the portal's types and naming where relevant. Some snippets omit the surrounding component or API handler.

## 1. What are controlled components?

**30-second answer**

React supplies the current value from state and handles edits through an event.

**Two-minute explanation**

The controlled exercise creates a new object on each edit. React renders the next value back into the input, allowing synchronous transformations or dependent UI. Reusing a mutated state object can skip updates because its identity is unchanged.

```tsx
<input value={name} onChange={(event) => setName(event.target.value)} />
```

- **Use case** — A custom contact preference control.
- **Common mistake** — Switching between undefined and a string value.
- **Trade-off** — They make synchronization explicit and add render work per edit.
- **Follow-up** — How would you keep the caret stable during formatting?

## 2. What are uncontrolled components?

**30-second answer**

The browser owns the current value after React sets its initial value.

**Two-minute explanation**

The uncontrolled exercise uses defaultValue and reads the submitted DOM values through FormData. RHF register uses the native ref and events to track values while the browser still renders each edit.

```tsx
<input name="city" defaultValue="Sample City" />
```

- **Use case** — Native text controls in the onboarding wizard.
- **Common mistake** — Changing defaultValue and expecting the current value to update.
- **Trade-off** — Native controls keep typing lightweight. Live dependent UI needs a subscription or event.
- **Follow-up** — How does a field reset work in an uncontrolled form?

## 3. What is React Hook Form?

**30-second answer**

A React library for registering fields and managing form values, validation, errors, and submission.

**Two-minute explanation**

The wizard uses a single useForm instance. Registered fields supply refs and event handlers, and hooks subscribe to focused slices of form state. The form survives step changes.

```tsx
const form = useForm<DraftForm>({ defaultValues: defaults })
```

- **Use case** — Sharing an onboarding form across seven steps.
- **Common mistake** — Creating a new useForm instance for each view and losing the previous values.
- **Trade-off** — The library removes repetitive plumbing at the cost of a library API and subscription rules.
- **Follow-up** — What does shouldUnregister change?

## 4. Why use React Hook Form instead of useState?

**30-second answer**

RHF centralizes form interaction and offers native inputs, subscriptions, and array helpers.

**Two-minute explanation**

A useState example is direct for two fields. A wizard also needs touched status, scoped validation, reset, and stable dynamic arrays. RHF manages these concerns while the workflow hook owns step transitions.

```tsx
const { fields, append } = useFieldArray({ control, name: 'education' })
```

- **Use case** — Adding education records with stable row identifiers.
- **Common mistake** — Recreating a parallel local state copy of each RHF value.
- **Trade-off** — Small forms can stay simpler with useState. RHF saves complexity as form behaviors grow.
- **Follow-up** — How do you debug a custom component that does not update RHF?

## 5. What is Zod?

**30-second answer**

A TypeScript-first runtime schema library that validates data and infers types.

**Two-minute explanation**

The onboarding schema checks nested input, adds domain rules, and normalizes parsed output. The same schema validates runtime JSON at the mock API boundary.

```tsx
const result = schema.safeParse(requestBody)
```

- **Use case** — Rejecting malformed API payloads before looking up uploaded files.
- **Common mistake** — Treating TypeScript annotations as runtime validation.
- **Trade-off** — Schema reuse keeps rules aligned. Server-only checks still need access to server state.
- **Follow-up** — How do input and output types differ after a transform?

## 6. How does zodResolver work?

**30-second answer**

It connects a Zod schema to React Hook Form and maps Zod issues to field errors.

**Two-minute explanation**

The wizard gives useForm the schema input and output types. The resolver parses the form data, returns nested errors on failure, and passes normalized values to the successful submit handler.

```tsx
useForm<DraftForm, unknown, Submission>({ resolver: zodResolver(schema) })
```

- **Use case** — Sending a normalized employment history.
- **Common mistake** — Assuming issue paths can omit the nested field name when field-level UI needs it.
- **Trade-off** — A shared resolver simplifies consistency, while repeated full parsing can be measured for much larger forms.
- **Follow-up** — What happens to errors during trigger for one root field?

## 7. What is schema-based validation?

**30-second answer**

Declare a data contract in one place and validate runtime input against it.

**Two-minute explanation**

The onboarding schema composes shapes, enums, ranges, and refinements. safeParse returns a discriminated result and exposes exact issue paths used in Review.

```tsx
const result = schema.safeParse(values)
if (!result.success) console.log(result.error.issues)
```

- **Use case** — Showing errors on invalid qualifications.
- **Common mistake** — Spreading rules between markup, handlers, and the server with no shared contract.
- **Trade-off** — Declarative rules are readable. Rich inter-field requirements need explicit custom refinements.
- **Follow-up** — When should a domain rule live outside the schema?

## 8. What is the difference between client-side and server-side validation?

**30-second answer**

The browser gives fast feedback. The API enforces the acceptance contract and rules that depend on stored state.

**Two-minute explanation**

The browser checks shape and sends an availability request. The API independently checks payload shape, email uniqueness, and upload metadata before writing a reference.

```tsx
if (taken.has(address.toLowerCase()))
  return send(409, { message: 'Email already registered' })
```

- **Use case** — Preventing duplicate candidate submissions.
- **Common mistake** — Trusting a successful client validation or a previous availability response.
- **Trade-off** — Client rules improve interaction. Replicating them across the boundary costs some computation.
- **Follow-up** — How do you avoid a race between uniqueness validation and storage?

## 9. How do you validate a multi-step form?

**30-second answer**

Associate each step with typed field roots and validate that section before advancing.

**Two-minute explanation**

The navigation hook calls trigger for the active section. Review checks the information roots together. Submit parses the complete schema and can return to Review if another section needs attention.

```tsx
const canAdvance = await trigger(['personal'], { shouldFocus: true })
```

- **Use case** — Keeping a candidate on Personal until required contact details are valid.
- **Common mistake** — Validating every untouched section on the first Next click.
- **Trade-off** — Scoped errors are easier to act on. Full validation still matters for completeness.
- **Follow-up** — How would you validate rules spanning two steps?

## 10. How do you preserve state between form steps?

**30-second answer**

Keep one provider above the changing step and retain values when fields unmount.

**Two-minute explanation**

Only the fields for the current step are mounted. The React Hook Form instance lives in the page, so navigating back reuses its values and row data.

```tsx
<FormProvider {...form}>
  <Wizard initial={initial} openExercises={openExercises} />
</FormProvider>
```

- **Use case** — Returning from Education to Professional with skills intact.
- **Common mistake** — Setting shouldUnregister globally when unmounting a step should preserve its data.
- **Trade-off** — In-memory state is simple and scoped to the session. Refresh recovery needs explicit persistence.
- **Follow-up** — How would you restore an incomplete application safely?

## 11. When should you use React Context?

**30-second answer**

Use Context for data that several descendants need across unrelated component layers.

**Two-minute explanation**

The layout shares navigation state and actions with both the stepper and footer. Ordinary nearby inputs still receive props, and RHF provides its own specialized context for the form.

```tsx
const workflow = useContext(context)
```

- **Use case** — Showing the current step in navigation and the footer.
- **Common mistake** — Putting every keystroke in a broad context value.
- **Trade-off** — Context reduces prop drilling and invalidates subscribers when its value changes.
- **Follow-up** — How can you reduce provider-driven rerenders?

## 12. What is FormProvider?

**30-second answer**

A React Hook Form component that exposes one form instance to descendant components.

**Two-minute explanation**

The page spreads useForm methods into FormProvider once. Steps consume those methods without repeatedly receiving control and register as props.

```tsx
<FormProvider {...form}>{children}</FormProvider>
```

- **Use case** — Providing shared methods to native fields and upload controls.
- **Common mistake** — Nesting unrelated providers around steps in the same wizard.
- **Trade-off** — It simplifies a large tree. Fields depend on provider placement.
- **Follow-up** — How would you test a field rendered under FormProvider?

## 13. What is useFormContext?

**30-second answer**

A hook that retrieves the nearest React Hook Form instance.

**Two-minute explanation**

FormField gets register and control from the provider. useFormState then subscribes to errors for the exact field instead of observing the entire errors object at the page level.

```tsx
const { register, control } = useFormContext<DraftForm>()
```

- **Use case** — Registering controls in nested education rows.
- **Common mistake** — Calling the hook outside the provider or using a mismatched form type.
- **Trade-off** — It removes repetitive props and creates an implicit provider dependency.
- **Follow-up** — When would a reusable field accept control explicitly?

## 14. What is useFieldArray?

**30-second answer**

A hook that manages dynamic lists of related form values.

**Two-minute explanation**

The wizard uses useFieldArray for skills and repeated education and work records. It generates stable field IDs for React keys and offers append and remove operations.

```tsx
const { fields, append, remove } = useFieldArray({ control, name: 'education' })
```

- **Use case** — Adding or removing qualifications while keeping the remaining row values.
- **Common mistake** — Using the array index as the input row key.
- **Trade-off** — It handles registration and identifiers. Arrays still need deliberate limits and validation.
- **Follow-up** — When would setValue be preferable to the update mutator?

## 15. How do you implement conditional fields?

**30-second answer**

Subscribe to the controlling field and render the relevant inputs.

**Two-minute explanation**

The professional section watches employment status. The role component watches its own current checkbox. Hidden values are retained for toggling and normalized for submission.

```tsx
const status = useWatch({ control, name: 'professional.status' })
```

- **Use case** — Showing notice period only to employed candidates.
- **Common mistake** — Hiding the input without adjusting its validation and payload policy.
- **Trade-off** — Retaining values makes toggling reversible and requires explicit normalization.
- **Follow-up** — When would you clear a hidden value immediately?

## 16. How do you implement conditional validation?

**30-second answer**

Express the dependency at the object level and attach any issue to the dependent field.

**Two-minute explanation**

The professional schema checks whether the candidate is employed, then emits issues for missing company, designation, or notice values. That path connects the issue to the input and summary.

```tsx
ctx.addIssue({
  code: 'custom',
  path: ['notice'],
  message: 'Enter a notice period',
})
```

- **Use case** — Making notice period required for employed candidates.
- **Common mistake** — Marking a conditional value globally required.
- **Trade-off** — A refinement works with one editable shape. A discriminated union can encode stronger output guarantees with more models.
- **Follow-up** — What if two conditional rules conflict?

## 17. How do you validate nested objects?

**30-second answer**

Compose object schemas and preserve each issue's full path.

**Two-minute explanation**

The root schema wraps personal and career objects. A field error such as personal.email can be located with its nested field path in the resolver output.

```tsx
const shape = z.object({ personal: z.object({ email: z.email() }) })
```

- **Use case** — Showing the email error beside the personal email field.
- **Common mistake** — Flattening paths and losing which array item or object owns an issue.
- **Trade-off** — Nested shapes group related data. They need consistent naming across form, schema, and API.
- **Follow-up** — How do you show nested problems in an error summary?

## 18. How do you validate dynamic arrays?

**30-second answer**

Validate each item schema and the collection's size or invariants.

**Two-minute explanation**

The education array requires one to five items and checks years within each entry. The work array permits zero entries and caps the count at five.

```tsx
const education = z.array(educationEntry).min(1).max(5)
```

- **Use case** — Enforcing a minimum education entry and highlighting an invalid end year.
- **Common mistake** — Only disabling the Add button and skipping validation of submitted data.
- **Trade-off** — Limits keep the UX manageable. Collections with legitimate large histories need a different design.
- **Follow-up** — Where would you add duplicate qualification detection?

## 19. How do you handle asynchronous validation?

**30-second answer**

Use a cancellable request and surface pending, valid, invalid, and network failure states.

**Two-minute explanation**

The email hook starts a debounced check for syntactically valid addresses. Continue does a fresh check and the submission API checks uniqueness again during acceptance.

```tsx
const available = await checkEmail(value, controller.signal)
```

- **Use case** — Telling a candidate whether an address is already associated with a submission.
- **Common mistake** — Treating a failed network request as a successful validation.
- **Trade-off** — Early feedback costs a request and can become stale. The API must remain authoritative.
- **Follow-up** — Would you block progression when the availability endpoint is offline?

## 20. What is debounced validation?

**30-second answer**

Wait for a quiet interval before validating a changing value.

**Two-minute explanation**

The availability effect schedules a request after 350 ms and clears the timer when the value changes. Syntax validation avoids requests for incomplete addresses.

```tsx
const timer = setTimeout(check, 350)
return () => clearTimeout(timer)
```

- **Use case** — Avoiding a request for every character of an email.
- **Common mistake** — Debouncing without cancelling a request already in flight.
- **Trade-off** — It lowers request volume and adds feedback latency. Explicit navigation can validate immediately.
- **Follow-up** — How would you test timing without sleeps?

## 21. How do you prevent stale validation responses?

**30-second answer**

Cancel superseded work and verify the response still matches the current input.

**Two-minute explanation**

The effect aborts its controller on cleanup. Results carry the validated value, and only a matching result is shown for the current value.

```tsx
if (!controller.signal.aborted) setResult({ value, message, failed })
```

- **Use case** — Replacing an unavailable address while its request is still pending.
- **Common mistake** — Allowing the most recent response to overwrite current state regardless of the input.
- **Trade-off** — Cancellation saves client resources and may not stop the server. Identity checks protect UI correctness.
- **Follow-up** — How would you handle returning to a previously checked value?

## 22. How do you persist an incomplete form?

**30-second answer**

Save a versioned allowlist with a timestamp and validate it on restore.

**Two-minute explanation**

The draft hook subscribes to professional values and persists only career fields after a debounce. Restore validates shape and expiry before merging known keys into the defaults.

```tsx
localStorage.setItem(draftKey, JSON.stringify(validatedDraft))
```

- **Use case** — Recovering a preferred location and skills after a refresh.
- **Common mistake** — Persisting form errors, consent, or file objects with the whole form state.
- **Trade-off** — Local drafts are quick to implement and scoped to one browser profile.
- **Follow-up** — How would you migrate an older version instead of discarding it?

## 23. What are the risks of storing form data in localStorage?

**30-second answer**

Same-origin scripts and anyone with the browser profile may read it.

**Two-minute explanation**

The onboarding allowlist excludes personal fields, documents, and consent. Opt-in, expiry, and clear controls reduce retention but cannot make the browser an access-controlled vault.

```tsx
const { location, years, status, skills } = careerFields(professional)
```

- **Use case** — Keeping fictional career options available during a demo.
- **Common mistake** — Storing identity data or authentication tokens alongside the draft.
- **Trade-off** — Browser storage has low infrastructure cost and weak control over access and device sharing.
- **Follow-up** — What would authenticated draft storage need?

## 24. How do you implement file uploads in React?

**30-second answer**

Read a native file input or dropped file, send the bytes, and track upload state separately.

**Two-minute explanation**

The upload hook uses XMLHttpRequest for progress and cancellation, then writes server-issued metadata into RHF. Raw bytes never enter draft storage.

```tsx
const file = event.currentTarget.files?.[0]
if (file) void upload(file)
```

- **Use case** — Replacing a resume after a successful upload response.
- **Common mistake** — Trying to set the native file input's value from React state.
- **Trade-off** — XHR exposes upload progress. A simple fetch call may suffice if progress is unnecessary.
- **Follow-up** — How would you handle a retry after cancellation?

## 25. How do you validate file types and sizes?

**30-second answer**

Check size and reported type in the browser and inspect permitted signatures at the API.

**Two-minute explanation**

The wizard rejects empty or oversized files. The local API bounds the received bytes and checks PDF, PNG, or JPEG signatures against the supplied Content-Type.

```tsx
if (file.size > MAX_BYTES || file.size === 0)
  return setError('Select a non-empty file up to 5 MB.')
```

- **Use case** — Rejecting a text file renamed as a PDF.
- **Common mistake** — Trusting the file extension, accept attribute, or browser MIME alone.
- **Trade-off** — Signature checks are lightweight and incomplete. Production needs parsing, scanning, and access control.
- **Follow-up** — How would you verify uploads before publishing them to other users?

## 26. How do you prevent duplicate submissions?

**30-second answer**

Combine a client-side synchronous lock with API idempotency and server-side uniqueness.

**Two-minute explanation**

The client reuses a key for an unchanged retry. The API stores the payload hash and reference and returns the same reference for a replay. A different payload with the same key conflicts.

```tsx
headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }
```

- **Use case** — Recovering the application reference after a response was lost.
- **Common mistake** — Only disabling a button and assuming the request cannot reappear.
- **Trade-off** — Idempotency needs retained state. A production service should scope keys and define their retention.
- **Follow-up** — What if two servers receive the same key concurrently?

## 27. How do you handle failed form submissions?

**30-second answer**

Keep the values, explain the failure, and support a safe retry.

**Two-minute explanation**

The wizard displays transport and API errors next to the submit controls. The candidate can retry the same payload with the same key or edit the problem section.

```tsx
const result = await submitOnboarding(parsed.data, attempt.current.key)
```

- **Use case** — Retrying after a temporary 503 response.
- **Common mistake** — Resetting form state before receiving confirmation.
- **Trade-off** — Manual retries provide control. Automatic retries need failure classification and bounded backoff.
- **Follow-up** — Which failures should trigger a retry and which require an edit?

## 28. How do you optimize large React forms?

**30-second answer**

Measure the interaction and scope rendering to fields that need updates.

**Two-minute explanation**

Use registered native inputs where possible, exact errors subscriptions, and useWatch for conditional dependencies. The exercises compare actual commit counts and durations for similar edits.

```tsx
const current = useWatch({ control, name: `experience.${index}.current` })
```

- **Use case** — Toggling one role's end-date field without watching every role value.
- **Common mistake** — Adding memoization without checking why a component renders.
- **Trade-off** — Scoped subscriptions help typing. They require tracking dependencies explicitly.
- **Follow-up** — How would you benchmark repeated sections on a low-end phone?

## 29. How do you make forms accessible?

**30-second answer**

Use semantic controls, connected labels and errors, visible focus, and consistent keyboard behavior.

**Two-minute explanation**

FormField adds labels and error descriptions, the stepper announces the current step, and the wizard focuses errors after invalid progression. The native dialog traps focus for leave confirmation.

```tsx
<input
  id="email"
  aria-invalid={invalid}
  aria-describedby={invalid ? 'email-error' : undefined}
/>
```

- **Use case** — Letting a keyboard user find the first invalid field quickly.
- **Common mistake** — Using placeholder text as a label or color as the only feedback.
- **Trade-off** — Announcements improve discovery. Overly frequent live updates can distract users.
- **Follow-up** — How would you verify the flow with a screen reader?

## 30. How would you design a complex onboarding form with partial editing and document re-upload?

**30-second answer**

Keep one form model, validate sections, and return from edits to a review view.

**Two-minute explanation**

Use a declarative step map and explicit editing mode. Let users replace the uploaded document while keeping earlier valid metadata until the new upload succeeds. Validate final data and file IDs at the server.

```tsx
const nextStep = editing ? reviewIndex : currentStep + 1
```

- **Use case** — Fixing a spelling error or replacing an expired resume from Review.
- **Common mistake** — Discarding prior field or file data before the replacement succeeds.
- **Trade-off** — One workflow simplifies session edits. Durable drafts and versioned file ownership add complexity for multi-device editing.
- **Follow-up** — How would you handle edits after an application has been submitted?
