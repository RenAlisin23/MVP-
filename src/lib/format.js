export const currency = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', maximumFractionDigits: 0 })
export const preciseCurrency = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', maximumFractionDigits: 2 })
export const numberFormat = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 1 })
export const integerFormat = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 0 })

export const formatPct = (probability) => `${(probability * 100).toFixed(1)}%`
export const formatRate = (value) => (value == null ? '—' : `${numberFormat.format(value)}%`)
export const formatMoney = (value) => (value == null ? '—' : currency.format(value))

export function downloadCsv(csv, fileName) {
  const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8;' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
