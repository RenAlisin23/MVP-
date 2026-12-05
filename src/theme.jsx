import { useEffect, useState } from 'react'
import { CHART, ThemeContext } from './lib/theme'

const STORAGE_KEY = 'creditpulse-tema'

function initialTheme() {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initialTheme)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem(STORAGE_KEY, theme)
  }, [theme])
  const toggle = () => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  return <ThemeContext.Provider value={{ theme, toggle, chart: CHART[theme] }}>{children}</ThemeContext.Provider>
}
