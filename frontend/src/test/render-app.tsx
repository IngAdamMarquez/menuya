import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '@/App'

/** Abre la aplicación completa en una dirección, como quien la escribe en el navegador. */
export function renderApp(path: string) {
  window.history.pushState({}, '', path)
  render(<App />)
  return userEvent.setup()
}
