import { aFechaIso, deFechaIso, proximasFechas, sumarDias, sumarMeses } from './fechas';
import type {
  Activo,
  Ambito,
  Cuota,
  Deuda,
  Disponible,
  Fijo,
  Frecuencia,
  Lectura,
  Miembro,
  Movimiento,
  MovimientoHogar,
  TipoReparto,
} from './tipos';

// Compara versiones como "1.10.0" y "1.9.2" número por número
export function esMasNueva(version: string, actual: string) {
  const numeros = (texto: string) => texto.split('.').map((parte) => Number(parte) || 0);
  const [nueva, vieja] = [numeros(version), numeros(actual)];
  for (let i = 0; i < Math.max(nueva.length, vieja.length); i++) {
    const diferencia = (nueva[i] ?? 0) - (vieja[i] ?? 0);
    if (diferencia !== 0) return diferencia > 0;
  }
  return false;
}

// Semanas de lunes a domingo; los espacios vacíos son días de otro mes
export function semanasDelMes(mes: Date): (string | null)[][] {
  const dias = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  const antes = (new Date(mes.getFullYear(), mes.getMonth(), 1).getDay() + 6) % 7;
  return Array.from({ length: Math.ceil((antes + dias) / 7) }, (_, semana) =>
    Array.from({ length: 7 }, (_celda, posicion) => {
      const dia = semana * 7 + posicion - antes + 1;
      return dia >= 1 && dia <= dias
        ? aFechaIso(new Date(mes.getFullYear(), mes.getMonth(), dia))
        : null;
    }),
  );
}

export function balance(movimientos: Pick<Movimiento, 'tipo' | 'monto'>[]) {
  let ingresos = 0;
  let egresos = 0;
  for (const { tipo, monto } of movimientos) {
    if (tipo === 'INGRESO') ingresos += monto;
    else egresos += monto;
  }
  return { ingresos, egresos, total: ingresos - egresos };
}

// Lo que aún debo de un gasto del hogar no cuenta como egreso hasta que lo pague
export function egresosDelHogar(gastos: Pick<MovimientoHogar, 'mi_parte' | 'pendiente'>[]) {
  return gastos
    .map(({ mi_parte, pendiente }) => ({
      tipo: 'EGRESO' as const,
      categoria: 'Hogar',
      monto: mi_parte - pendiente,
    }))
    .filter(({ monto }) => monto > 0);
}

export function egresosPorCategoria(
  movimientos: Pick<Movimiento, 'tipo' | 'categoria' | 'monto'>[],
) {
  const totales = new Map<string, number>();
  for (const { tipo, categoria, monto } of movimientos) {
    if (tipo === 'EGRESO') totales.set(categoria, (totales.get(categoria) ?? 0) + monto);
  }
  return [...totales]
    .map(([nombre, valor]) => ({ nombre, valor }))
    .sort((a, b) => b.valor - a.valor);
}

// Positivo: esa persona me debe. Negativo: yo le debo.
export function saldosPorPersona(
  deudas: Pick<Deuda, 'acreedor_id' | 'deudor_id' | 'saldo'>[],
  yo: string,
) {
  const saldos = new Map<string, number>();
  for (const { acreedor_id, deudor_id, saldo } of deudas) {
    const otro = acreedor_id === yo ? deudor_id : acreedor_id;
    if (!otro) continue;
    saldos.set(otro, (saldos.get(otro) ?? 0) + (acreedor_id === yo ? saldo : -saldo));
  }
  return [...saldos].filter(([, saldo]) => saldo !== 0).map(([id, saldo]) => ({ id, saldo }));
}

// Dinero que se puede usar ya: es lo que mide el disponible
export const esCorriente = ({ tipo }: Pick<Activo, 'tipo'>) =>
  tipo === 'EFECTIVO' || tipo === 'CUENTA';

// Lo que tengo y me deben, menos lo que debo. Con el disponible calculado,
// el efectivo y las cuentas escritos a mano no se suman: serían el mismo dinero.
export function balanceGeneral(
  activos: Pick<Activo, 'tipo' | 'valor'>[],
  deudas: Pick<Deuda, 'acreedor_id' | 'saldo'>[],
  yo: string,
  disponible: number | null = null,
) {
  let disponibles = disponible ?? 0;
  let otrosActivos = 0;
  let porCobrar = 0;
  let pasivos = 0;
  for (const activo of activos) {
    if (!esCorriente(activo)) otrosActivos += activo.valor;
    else if (disponible === null) disponibles += activo.valor;
  }
  for (const { acreedor_id, saldo } of deudas) {
    if (acreedor_id === yo) porCobrar += saldo;
    else pasivos += saldo;
  }
  const totalActivos = disponibles + otrosActivos + porCobrar;
  return {
    disponibles,
    otrosActivos,
    porCobrar,
    totalActivos,
    pasivos,
    patrimonio: totalActivos - pasivos,
    // Qué porcentaje de lo que tengo está comprometido en deudas
    endeudamiento: totalActivos > 0 ? (pasivos / totalActivos) * 100 : null,
  };
}

export const ambitoDe = ({ tipo, hogar_id }: Pick<Fijo, 'tipo' | 'hogar_id'>): Ambito =>
  tipo === 'INGRESO' ? 'INGRESO' : hogar_id ? 'HOGAR' : 'PERSONAL';

export type FijoPendiente = { fijo: Fijo; mes: string; vence: string };

// En los meses cortos, el día 31 pasa al último día
function vencimiento(fijo: Pick<Fijo, 'dia'>, mes: Date) {
  const ultimoDia = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  return new Date(mes.getFullYear(), mes.getMonth(), Math.min(fijo.dia, ultimoDia));
}

// Todos los meses sin pagar hasta el actual, del más antiguo al más reciente
export function fijosPendientes(fijos: Fijo[], ahora: Date): FijoPendiente[] {
  const pendientes: FijoPendiente[] = [];
  for (const fijo of fijos) {
    const pagados = new Set(fijo.pago_fijo.map(({ mes }) => mes));
    for (let mes = deFechaIso(fijo.desde); mes <= ahora; mes = sumarMeses(mes, 1)) {
      if (pagados.has(aFechaIso(mes))) continue;
      pendientes.push({
        fijo,
        mes: aFechaIso(mes),
        vence: aFechaIso(vencimiento(fijo, mes)),
      });
    }
  }
  return pendientes.sort((a, b) => a.vence.localeCompare(b.vence));
}

// Lo que me tocaría de un gasto del hogar. Sin los datos del reparto, partes iguales.
export function parteEstimada(
  monto: number,
  tipo: TipoReparto,
  miembros: Pick<Miembro, 'perfil_id' | 'porcentaje' | 'ingreso_reparto'>[],
  yo: string,
) {
  const peso = (m: (typeof miembros)[number]) =>
    tipo === 'PORCENTAJE' ? m.porcentaje : tipo === 'PROPORCIONAL' ? m.ingreso_reparto : 1;
  const mio = miembros.find((m) => m.perfil_id === yo);
  const total = miembros.reduce((suma, m) => suma + (peso(m) ?? 0), 0);
  if (!mio) return 0;
  if (total <= 0 || errorDeReparto(tipo, miembros)) return Math.round(monto / miembros.length);
  return Math.round((monto * (peso(mio) ?? 0)) / total);
}

// Con cuánto terminaría el mes si recibo y pago todo lo fijo que falta
export function proyeccionDelMes(
  { disponible, por_venir }: Pick<Disponible, 'disponible' | 'por_venir'>,
  pendientes: FijoPendiente[],
  miParte: (monto: number) => number,
) {
  return pendientes.reduce((total, { fijo }) => {
    if (fijo.tipo === 'INGRESO') return total + fijo.monto;
    return total - (fijo.hogar_id ? miParte(fijo.monto) : fijo.monto);
  }, disponible + por_venir);
}

const MESES_CON_AVISO = 6;

// A las 9:00 a. m., solo de los meses sin registrar: los gastos, el día anterior
// y el día del pago; los ingresos, el día en que deben llegar
export function avisosDeFijos(fijos: Fijo[], ahora: Date) {
  return fijos.flatMap((fijo) => {
    const pagados = new Set(fijo.pago_fijo.map(({ mes }) => mes));
    return Array.from(
      { length: MESES_CON_AVISO },
      (_, i) => new Date(ahora.getFullYear(), ahora.getMonth() + i, 1),
    )
      .filter((mes) => aFechaIso(mes) >= fijo.desde && !pagados.has(aFechaIso(mes)))
      .flatMap((mes) => {
        const pago = vencimiento(fijo, mes);
        pago.setHours(9);
        const delDia = { fijo, esHoy: true, aviso: pago };
        return fijo.tipo === 'INGRESO'
          ? [delDia]
          : [{ fijo, esHoy: false, aviso: sumarDias(pago, -1) }, delDia];
      })
      .filter(({ aviso }) => aviso > ahora);
  });
}

// Divide en cuotas mensuales; la última recoge los pesos que sobran
export function planDeCuotas(total: number, cantidad: number, primera: Date) {
  const base = Math.floor(total / cantidad);
  return Array.from({ length: cantidad }, (_, i) => ({
    numero: i + 1,
    monto: i === cantidad - 1 ? total - base * (cantidad - 1) : base,
    vence: aFechaIso(sumarMeses(primera, i)),
  }));
}

// Los abonos cubren las cuotas en orden
export function cuotasPagadas(cuotas: Pick<Cuota, 'id' | 'numero' | 'monto'>[], abonado: number) {
  const pagadas = new Set<string>();
  let acumulado = 0;
  for (const cuota of [...cuotas].sort((a, b) => a.numero - b.numero)) {
    acumulado += cuota.monto;
    if (acumulado > abonado) break;
    pagadas.add(cuota.id);
  }
  return pagadas;
}

export function errorDeReparto(
  tipo: TipoReparto,
  miembros: Pick<Miembro, 'porcentaje' | 'ingreso_reparto'>[],
) {
  if (tipo === 'PORCENTAJE') {
    if (miembros.some((m) => m.porcentaje === null))
      return 'Escribe el porcentaje de cada miembro.';
    // En centésimas, para no arrastrar errores de decimales
    const suma = miembros.reduce((total, m) => total + Math.round((m.porcentaje ?? 0) * 100), 0);
    if (suma !== 10_000) return 'Los porcentajes deben sumar 100.';
  }
  if (tipo === 'PROPORCIONAL') {
    if (miembros.some((m) => m.ingreso_reparto === null)) {
      return 'Escribe el ingreso de cada miembro.';
    }
    if (miembros.every((m) => m.ingreso_reparto === 0)) {
      return 'Al menos un ingreso debe ser mayor que cero.';
    }
  }
  return null;
}

// Recibe las lecturas de la más reciente a la más antigua.
// Hace la misma cuenta que la vista corte_consumo, para mostrarla antes de guardar.
export function consumoEntre<L extends Pick<Lectura, 'fecha' | 'valor'>>(
  lecturas: L[],
  corteAnterior: string | undefined,
  hasta: string,
) {
  const final = lecturas.find(({ fecha }) => fecha <= hasta);
  if (!final) return null;
  const inicial =
    (corteAnterior && lecturas.find(({ fecha }) => fecha <= corteAnterior)) ||
    lecturas[lecturas.length - 1];
  // En centésimas, para no arrastrar errores de decimales
  const consumo = (Math.round(final.valor * 100) - Math.round(inicial.valor * 100)) / 100;
  return { inicial, final, consumo };
}

const DIAS_CON_LECTURA = 60;

// Las 7:00 p. m. de Colombia, que es medianoche UTC, de los próximos días
export function avisosDeLectura(desde: Date) {
  return Array.from(
    { length: DIAS_CON_LECTURA + 1 },
    (_, i) =>
      new Date(Date.UTC(desde.getUTCFullYear(), desde.getUTCMonth(), desde.getUTCDate() + i)),
  )
    .filter((aviso) => aviso >= desde)
    .slice(0, DIAS_CON_LECTURA);
}

// Un aviso ya entregado sale de la lista del celular. Si su hora pasó hoy y sigue
// en la lista, Android lo tiene atrasado y hay que mostrarlo.
export function avisosAtrasados<A extends { id: string; aviso: Date }>(
  avisos: A[],
  enLista: Set<string>,
  ahora: Date,
) {
  return avisos.filter(({ id, aviso }) => aviso <= ahora && enLista.has(id));
}

const AVISOS_POR_FRECUENCIA: Record<Frecuencia, number> = {
  UNA_VEZ: 1,
  SEMANAL: 8,
  MENSUAL: 6,
  ANUAL: 2,
};

// Momentos en que debe sonar cada aviso, con su fecha de pago
export function avisosDe(
  recordatorio: { proxima_fecha: string; frecuencia: Frecuencia; dias_anticipacion: number },
  ahora: Date,
) {
  const { frecuencia, dias_anticipacion } = recordatorio;
  const base = new Date(recordatorio.proxima_fecha);
  return proximasFechas(base, frecuencia, ahora, AVISOS_POR_FRECUENCIA[frecuencia]).map((pago) => {
    const anticipado = sumarDias(pago, -dias_anticipacion);
    // Si el aviso anticipado ya pasó, se avisa el mismo día del pago
    return { pago, aviso: anticipado > ahora ? anticipado : pago };
  });
}
