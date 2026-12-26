import { aFechaIso, deFechaIso, proximasFechas, sumarDias, sumarMeses } from './fechas';
import type {
  Activo,
  Cuota,
  Deuda,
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

const CORRIENTES: Activo['tipo'][] = ['EFECTIVO', 'CUENTA'];

// Lo que tengo y me deben, menos lo que debo
export function balanceGeneral(
  activos: Pick<Activo, 'tipo' | 'valor'>[],
  deudas: Pick<Deuda, 'acreedor_id' | 'saldo'>[],
  yo: string,
) {
  let disponibles = 0;
  let otrosActivos = 0;
  let porCobrar = 0;
  let pasivos = 0;
  for (const { tipo, valor } of activos) {
    if (CORRIENTES.includes(tipo)) disponibles += valor;
    else otrosActivos += valor;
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

const MESES_CON_AVISO = 6;

// A las 9:00 a. m. del día anterior y del día del pago, solo de los meses sin pagar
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
        return [
          { fijo, esHoy: false, aviso: sumarDias(pago, -1) },
          { fijo, esHoy: true, aviso: pago },
        ];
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
