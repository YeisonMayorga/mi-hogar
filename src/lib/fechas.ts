import type { Frecuencia } from './tipos';

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

// Las fechas sin hora viajan como 'AAAA-MM-DD' en la hora local del celular
export function aFechaIso(fecha: Date) {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

export function deFechaIso(iso: string) {
  const [anio, mes, dia] = iso.slice(0, 10).split('-').map(Number);
  return new Date(anio, mes - 1, dia);
}

export const hoy = () => aFechaIso(new Date());

export function formatoFecha(iso: string) {
  const fecha = deFechaIso(iso);
  return `${fecha.getDate()} ${MESES[fecha.getMonth()].slice(0, 3)} ${fecha.getFullYear()}`;
}

export function nombreMes(fecha: Date) {
  const mes = MESES[fecha.getMonth()];
  return `${mes[0].toUpperCase()}${mes.slice(1)} ${fecha.getFullYear()}`;
}

// Suma meses sin pasarse: 31 de enero + 1 mes = 28 o 29 de febrero
export function sumarMeses(fecha: Date, meses: number) {
  const ultimoDia = new Date(fecha.getFullYear(), fecha.getMonth() + meses + 1, 0).getDate();
  return new Date(
    fecha.getFullYear(),
    fecha.getMonth() + meses,
    Math.min(fecha.getDate(), ultimoDia),
    fecha.getHours(),
    fecha.getMinutes(),
  );
}

export function sumarDias(fecha: Date, dias: number) {
  return new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    fecha.getDate() + dias,
    fecha.getHours(),
    fecha.getMinutes(),
  );
}

function ocurrencia(base: Date, frecuencia: Frecuencia, indice: number) {
  if (frecuencia === 'SEMANAL') return sumarDias(base, 7 * indice);
  if (frecuencia === 'MENSUAL') return sumarMeses(base, indice);
  if (frecuencia === 'ANUAL') return sumarMeses(base, 12 * indice);
  return base;
}

export function proximasFechas(
  base: Date,
  frecuencia: Frecuencia,
  desde: Date,
  cantidad: number,
): Date[] {
  if (frecuencia === 'UNA_VEZ') return base > desde ? [base] : [];
  const fechas: Date[] = [];
  for (let i = 0; fechas.length < cantidad; i++) {
    const fecha = ocurrencia(base, frecuencia, i);
    if (fecha > desde) fechas.push(fecha);
  }
  return fechas;
}

// Los recordatorios avisan a las 9:00 de la mañana
export function aLasNueve(iso: string) {
  const fecha = deFechaIso(iso);
  fecha.setHours(9);
  return fecha;
}
