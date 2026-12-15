import { Moon, Sun } from 'lucide-react'

export const company = "Let'z Fly Technologies"

// Frame the supplied artwork without resampling or recreating the lettering.
export function Brand() {
  return (
    <div className="brand" role="img" aria-label={company}>
      <svg className="wordmark" viewBox="174 207 1160 750" aria-hidden="true">
        <image href="/assets/logo.jpg" width="1443" height="1164" />
      </svg>
      <img src="/assets/mark.svg" alt="" className="brand-plane" />
    </div>
  )
}

export function applyTheme(mode) {
  const root = document.documentElement
  root.dataset.theme = mode
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.content = getComputedStyle(root).getPropertyValue('--card').trim()
}

export function ThemeToggle() {
  function toggle() {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
    applyTheme(theme)
    try {
      localStorage.setItem('lf.theme', theme)
    } catch {}
  }
  return (
    <button
      type="button"
      className="ib theme"
      aria-label="Toggle theme"
      title="Toggle theme"
      onClick={toggle}
    >
      <Sun size={19} />
      <Moon size={19} />
    </button>
  )
}
