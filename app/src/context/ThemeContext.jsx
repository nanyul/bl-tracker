import { createContext, useContext, useEffect, useState } from 'react'

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('bl_theme') || 'light')

  useEffect(() => {
    const preference = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      const dark = theme === 'dark' || (theme === 'system' && preference.matches)
      const root = document.documentElement
      root.classList.toggle('dark', dark)
      const canvas = getComputedStyle(root).getPropertyValue('--bl-canvas').trim()
      if (canvas) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', `rgb(${canvas})`)
    }

    localStorage.setItem('bl_theme', theme)
    applyTheme()
    if (theme === 'system') preference.addEventListener('change', applyTheme)
    return () => preference.removeEventListener('change', applyTheme)
  }, [theme])

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  return useContext(ThemeContext)
}
