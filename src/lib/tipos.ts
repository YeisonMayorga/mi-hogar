export type TipoReparto = 'IGUAL' | 'PORCENTAJE' | 'PROPORCIONAL';
export type TipoMovimiento = 'INGRESO' | 'EGRESO';
export type Frecuencia = 'UNA_VEZ' | 'SEMANAL' | 'MENSUAL' | 'ANUAL';

export type Perfil = { id: string; nombre: string };

export type Hogar = {
  id: string;
  nombre: string;
  codigo_invitacion: string;
  tipo_reparto: TipoReparto;
};

export type Miembro = {
  id: string;
  hogar_id: string;
  perfil_id: string;
  rol: 'ADMIN' | 'MIEMBRO';
  ingreso_reparto: number | null;
  porcentaje: number | null;
};

export type Movimiento = {
  id: string;
  tipo: TipoMovimiento;
  categoria: string;
  // Solo la tienen los ingresos y gastos fijos
  descripcion: string | null;
  monto: number;
  fecha: string;
};

// Mi parte de un gasto del hogar, tal como entra en mis finanzas
export type MovimientoHogar = {
  id: string;
  descripcion: string;
  fecha: string;
  total: number;
  mi_parte: number;
  pague_yo: boolean;
  deuda_id: string | null;
  pendiente: number;
  te_deben: number;
  saldado: boolean;
};

export type Ambito = 'INGRESO' | 'PERSONAL' | 'HOGAR';

// Las fechas de los meses siempre llevan el día 1
export type Fijo = {
  id: string;
  // Los ingresos siempre son personales
  tipo: TipoMovimiento;
  hogar_id: string | null;
  nombre: string;
  categoria: string | null;
  monto: number;
  dia: number;
  desde: string;
  pago_fijo: { mes: string }[];
};

// Mi dinero al cierre de un mes, o a hoy si es el mes actual
export type Disponible = {
  contado_el: string;
  antes: number;
  ingresos: number;
  egresos: number;
  // Préstamos, abonos y lo que puse por los demás; negativo si salió más de lo que entró
  deudas: number;
  disponible: number;
  // Registrado con fecha de los días que faltan del mes
  por_venir: number;
};

export type Compra = {
  id: string;
  descripcion: string;
  creado_por: string;
  comprada_por: string | null;
};

export type Meta = {
  id: string;
  nombre: string;
  objetivo: number;
  fecha_limite: string | null;
  aporte_meta: { id: string; monto: number; fecha: string }[];
};

export type Gasto = {
  id: string;
  pagado_por: string;
  creado_por: string;
  descripcion: string;
  monto: number;
  fecha: string;
  // Cada uno ya puso su parte: no hay deudas
  saldado: boolean;
  parte_gasto: { miembro_id: string; monto: number }[];
};

export type Deuda = {
  id: string;
  hogar_id: string | null;
  parte_gasto_id: string | null;
  acreedor_id: string | null;
  deudor_id: string | null;
  nombre_externo: string | null;
  creado_por: string;
  concepto: string;
  monto_total: number;
  fecha: string;
  saldo: number;
};

export type Cuota = { id: string; deuda_id: string; numero: number; monto: number; vence: string };
export type Abono = { id: string; creado_por: string; monto: number; fecha: string };

export type Recordatorio = {
  id: string;
  cuota_id: string | null;
  titulo: string;
  proxima_fecha: string;
  frecuencia: Frecuencia;
  dias_anticipacion: number;
  activo: boolean;
};

export type Contador = { id: string; nombre: string; valor_kwh: number };

export type Lectura = {
  id: string;
  fecha: string;
  valor: number;
  dias: number | null;
  consumo_kwh: number | null;
};

// Las lecturas faltan si se borraron después de hacer el corte
export type Corte = {
  id: string;
  fecha: string;
  valor_kwh: number;
  fecha_inicial: string | null;
  lectura_inicial: number | null;
  fecha_final: string | null;
  lectura_final: number | null;
  consumo_kwh: number | null;
  costo: number | null;
};

export type TipoActivo = 'EFECTIVO' | 'CUENTA' | 'INVERSION' | 'VEHICULO' | 'INMUEBLE' | 'OTRO';
export type Activo = { id: string; nombre: string; tipo: TipoActivo; valor: number };
