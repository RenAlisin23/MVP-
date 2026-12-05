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

export function getAgentReply(client, question, reasons) {
  const q = question.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  let advice
  if (q.includes('tasa') || q.includes('interes')) {
    advice = `Hoy paga hasta ${formatRate(client.TASA_ACTUAL)} TEA con el banco; parte de ${formatRate(client.TASA_OFERTA)} y muestra el costo total, sin prometer aprobación.`
  } else if (q.includes('deuda') || q.includes('cuota') || q.includes('pagar')) {
    advice = client.SEMAFORO === 'Verde'
      ? `Su capacidad de pago está en verde; propone ${product(client)} con una cuota que no supere el 30 % de su ingreso (${formatMoney(client.INGRESO)}).`
      : `Su capacidad de pago está en ${client.SEMAFORO.toLowerCase()}: valida primero la cuota y no amplíes su deuda si no la puede sostener.`
  } else {
    advice = `Abre preguntando qué quiere financiar y presenta la ${product(client)} como una opción, no como urgencia.`
  }
  const why = reasons?.length ? ` Lo que más pesa en su perfil: ${reasons.join('; ').toLowerCase()}.` : ''
  return `${advice}${why}`
}
