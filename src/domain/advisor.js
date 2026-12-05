import { formatMoney, formatRate } from '../lib/format'

export const OBJECTIONS = [
  { key: 'timing', label: 'No necesito dinero ahora' },
  { key: 'rate', label: 'Otro banco me da menor tasa' },
  { key: 'installments', label: 'No quiero pagar más cuotas' },
]

const product = (client) => client.PRODUCTO_SUGERIDO.toLowerCase()

export function getScript(client) {
  const debtLine = client.PRODUCTO_SUGERIDO === 'Compra de deuda'
    ? `Vemos que tiene ${formatMoney(client.DEUDA_OTROS_BANCOS)} en otras entidades; podemos juntar esa deuda en un solo crédito`
    : 'Tiene un préstamo personal disponible'
  return `Buenos días, le saluda su asesor del banco. ${debtLine} de hasta ${formatMoney(client.MONTO_SUGERIDO)} a ${client.PLAZO_SUGERIDO_MESES} meses, con una tasa desde ${formatRate(client.TASA_OFERTA)} TEA. ¿Le parece si revisamos una simulación sin compromiso?`
}

export function getObjectionReply(client, objection) {
  if (objection === 'timing') {
    return `Entiendo. Podemos dejar la ${product(client)} preaprobada y usarla cuando le convenga, sin costo mientras no la desembolse.`
  }
  if (objection === 'rate') {
    return `Comparemos el costo total: nuestra tasa parte de ${formatRate(client.TASA_OFERTA)} TEA. Si la otra oferta es mejor en costo total, se lo diremos con transparencia.`
  }
  return `Lo entiendo. Simulemos a ${client.PLAZO_SUGERIDO_MESES} meses o a un plazo mayor para que la cuota encaje en su presupuesto; usted decide el plazo final.`
}
