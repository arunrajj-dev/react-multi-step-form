# Revision cheatsheet

| Topic              | Reminder                                                                           |
| ------------------ | ---------------------------------------------------------------------------------- |
| Native form inputs | Use `register` when the input exposes a native ref and events.                     |
| Custom input       | Adapt its value and change interface with `Controller`.                            |
| Read values        | Use `getValues` for snapshots, `useWatch` for reactive dependencies.               |
| Field arrays       | Use nested paths and stable generated IDs as keys.                                 |
| Validation         | Validate the active section for navigation and validate everything for submission. |
| Conditional fields | Separate visibility, requirements, and payload normalization.                      |
| Email requests     | Debounce, cancel, and verify the value before applying a response.                 |
| Browser drafts     | Allowlist data, expire it, and validate on restore.                                |
| File uploads       | Check size and signatures at the API. Keep file bytes outside browser storage.     |
| Duplicate requests | Guard concurrent clicks and reuse an idempotency key on retry.                     |
| Accessibility      | Label inputs, connect errors, and test focus with the keyboard.                    |
