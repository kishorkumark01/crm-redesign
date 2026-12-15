import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import { applyTheme } from './components/common/Brand'
import { CRMProvider } from './context/CRMContext'
import './styles/theme.css'
import './styles/global.css'
import '@fontsource-variable/inter/index.css'
import './styles/workspace.css'
import './styles/auth.css'
import './styles/print.css'

let theme
try {
  theme = localStorage.getItem('lf.theme')
} catch {}
applyTheme(theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <CRMProvider>
      <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <App />
      </HashRouter>
    </CRMProvider>
  </React.StrictMode>,
)
