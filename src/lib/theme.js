import { createContext, useContext } from 'react'

// Colores de los gráficos (recharts recibe colores como atributos SVG, no como clases)
export const CHART = {
  light: { series: ['#0F766E', '#0369A1', '#B45309', '#6D28D9', '#475569'], onSeries: '#ffffff', primary: '#0F766E', grid: '#E2E8F0', tick: '#64748B', label: '#475569', muted: '#94A3B8', tooltipBg: '#ffffff', tooltipText: '#1e293b' },
  dark: { series: ['#2DD4BF', '#38BDF8', '#FBBF24', '#C4B5FD', '#94A3B8'], onSeries: '#0b1120', primary: '#2DD4BF', grid: '#2A3A55', tick: '#98A8C0', label: '#B8C5D6', muted: '#7487A5', tooltipBg: '#131c2e', tooltipText: '#e8eef5' },
}

export const ThemeContext = createContext(null)

export const useTheme = () => useContext(ThemeContext)

export const tooltipStyle = (chart) => ({
  contentStyle: { backgroundColor: chart.tooltipBg, borderColor: chart.grid, color: chart.tooltipText, borderRadius: 8 },
  labelStyle: { color: chart.tooltipText },
  itemStyle: { color: chart.tooltipText },
})
