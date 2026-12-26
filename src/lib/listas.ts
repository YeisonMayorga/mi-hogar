import type { Ambito, Frecuencia, TipoActivo, TipoMovimiento, TipoReparto } from '@/lib/tipos';

export const NOMBRE_REPARTO: Record<TipoReparto, string> = {
  IGUAL: 'Partes iguales',
  PORCENTAJE: 'Por porcentaje',
  PROPORCIONAL: 'Proporcional al ingreso',
};

export const AMBITOS: { valor: Ambito; texto: string }[] = [
  { valor: 'INGRESO', texto: 'Ingresos' },
  { valor: 'PERSONAL', texto: 'Mis gastos' },
  { valor: 'HOGAR', texto: 'Del hogar' },
];

export const NOMBRE_FRECUENCIA: Record<Frecuencia, string> = {
  UNA_VEZ: 'Una vez',
  SEMANAL: 'Cada semana',
  MENSUAL: 'Cada mes',
  ANUAL: 'Cada año',
};

export const NOMBRE_ACTIVO: Record<TipoActivo, string> = {
  EFECTIVO: 'Efectivo',
  CUENTA: 'Cuenta bancaria',
  INVERSION: 'Inversión',
  VEHICULO: 'Vehículo',
  INMUEBLE: 'Inmueble',
  OTRO: 'Otro',
};

export const CATEGORIAS: Record<TipoMovimiento, string[]> = {
  INGRESO: ['Salario', 'Negocio', 'Regalo', 'Otros'],
  EGRESO: [
    'Mercado',
    'Transporte',
    'Arriendo',
    'Servicios',
    'Salud',
    'Educación',
    'Ocio',
    'Ropa',
    'Otros',
  ],
};

export function comoOpciones<V extends string>(nombres: Record<V, string>) {
  return (Object.keys(nombres) as V[]).map((valor) => ({ valor, texto: nombres[valor] }));
}
