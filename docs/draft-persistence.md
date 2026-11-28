# Draft persistence

**Enable draft** opts in to browser-local persistence. The allowlist contains employment status, years, preferred location, and skills. Each versioned record expires seven days after its last save. Changes use a debounced React Hook Form subscription. Malformed, expired, and incompatible records are discarded on restore. Storage failures appear next to the draft controls.

A restored draft opens Personal or Professional. Personal details must be entered again and Review checks completeness before declaration. Clear draft removes the record and stops autosaving. The current session values remain available. A successful submission clears the draft and resets the form.

The browser store is readable by same-origin scripts and accessible to people using that browser profile. Use fictional skill and location values. Real onboarding should use authenticated server-side drafts with access controls, expiry, and resume support. Browser unload prompts depend on the browser and can be skipped on mobile.
