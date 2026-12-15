// Application entry point: initializes i18n before rendering the app.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { PrimeReactProvider } from 'primereact/api'
import App from './App'
import { initI18n } from '@/config'
import 'react-international-phone/style.css'
import './index.css'
import 'primereact/resources/themes/lara-light-blue/theme.css'
import 'primereact/resources/primereact.min.css'
import 'primeicons/primeicons.css'
import './styles/primereact-brand.css'
import './styles/form-dialog.css'

void initI18n()
  .then(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <PrimeReactProvider>
          <App />
        </PrimeReactProvider>
      </StrictMode>,
    )
  })
  .catch((error) => {
    console.error('Failed to initialize i18n:', error)
  })
