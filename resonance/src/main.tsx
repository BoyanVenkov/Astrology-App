import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { Starfield } from './components/Starfield.tsx'
import { installScrollCalm } from './lib/scrollCalm.ts'
import { loadLocale } from './lib/i18n.ts'
import { useAppStore } from './store/useAppStore.ts'
import { loadReadingLibrary } from './lib/readings/index.ts'

installScrollCalm()

// Only English ships in the main bundle; the saved language is fetched first
// (a tiny local chunk) so the very first frame is already in the right language.
const startLocale = useAppStore.getState().locale
void Promise.all([loadLocale(startLocale), loadReadingLibrary(startLocale)]).finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Starfield />
      <App />
    </StrictMode>,
  )
})
