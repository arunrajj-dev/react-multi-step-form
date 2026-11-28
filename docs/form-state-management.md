# Form state management

The wizard lifts form ownership to `OnboardingPage`. The provider outlives every step, so unmounting a step preserves its values. Native fields use `register` and individual error subscriptions. Array entries render with the ID supplied by `useFieldArray`. Editing an entry updates registered fields in place.

Context carries workflow state only. It lets the stepper and navigation footer share status and actions without routing props through the layout. Local upload progress belongs to the individual upload component. The review uses a point-in-time `getValues()` snapshot because it contains no editable inputs.

The exercises show the re-render differences between `value` with `onChange` and DOM-owned inputs with `defaultValue`. The controlled example spreads the previous object into a new value. It preserves React's identity-based update behavior. Click **Read session measurements** after the same typing sequence in each example. In a Chromium development run, typing four characters into each City field produced four commits for the controlled exercise and zero for the uncontrolled exercise. Run the Playwright profiling test to reproduce the comparison. Use a development build for Profiler callbacks. The numbers describe that session and do not establish a production performance baseline.
