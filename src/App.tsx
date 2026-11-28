import { useState } from 'react'
import { OnboardingPage } from './onboarding/OnboardingPage'
import { FormExercises } from './examples/FormExercises'

export function App() {
  const [exercises, setExercises] = useState(
    window.location.pathname === '/exercises',
  )
  function changePage(show: boolean) {
    history.replaceState(null, '', show ? '/exercises' : '/')
    setExercises(show)
  }
  return exercises ? (
    <FormExercises back={() => changePage(false)} />
  ) : (
    <OnboardingPage openExercises={() => changePage(true)} />
  )
}
