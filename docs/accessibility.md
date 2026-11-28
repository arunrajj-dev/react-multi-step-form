# Accessibility

The portal uses semantic headings, a labeled navigation landmark, current-step state, visible keyboard focus, fieldsets with legends for repeated records, and labeled native controls. Errors are connected by `aria-describedby` and `aria-invalid`, and the wizard provides a live step summary with links to fields. The first available invalid control receives focus after a failed Continue action. Step and confirmation headings receive focus on navigation.

Upload uses a native file picker with a drag-and-drop alternative. Progress bars have accessible names. The unsaved changes confirmation uses a native modal dialog. The mobile layout collapses to one column and preserves accessible step names in the compact stepper.

The Chromium suite checks skip-link use, field focus order, first invalid field focus, dialog focus restoration, and mobile horizontal overflow. Axe checks the personal step and leave dialog against available WCAG A and AA rules. Manual screen-reader and full WCAG 2.2 AA reviews remain outside the automated coverage.
