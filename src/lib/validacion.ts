import { z } from 'zod';

const correo = z.string().trim().pipe(z.email('Escribe un correo válido'));

export const esquemaInicio = z.object({
  correo,
  contrasena: z.string().min(1, 'Escribe tu contraseña'),
});

export const esquemaRegistro = z
  .object({
    codigo: z.string().trim().min(6, 'Escribe el código de acceso'),
    nombre: z.string().trim().min(1, 'Escribe tu nombre').max(80, 'Usa máximo 80 caracteres'),
    correo,
    contrasena: z
      .string()
      .min(8, 'Usa mínimo 8 caracteres')
      .max(72, 'Usa máximo 72 caracteres'),
    confirmacion: z.string().min(1, 'Repite tu contraseña'),
  })
  .refine((datos) => datos.contrasena === datos.confirmacion, {
    path: ['confirmacion'],
    message: 'Las contraseñas no coinciden',
  });

export type DatosInicio = z.infer<typeof esquemaInicio>;
export type DatosRegistro = z.infer<typeof esquemaRegistro>;

const pin = z.string().regex(/^\d{4,6}$/, 'Usa de 4 a 6 números');

export const esquemaDesbloqueo = z.object({ pin });

export const esquemaPin = z
  .object({ pin, confirmacion: z.string().min(1, 'Repite el PIN') })
  .refine((datos) => datos.pin === datos.confirmacion, {
    path: ['confirmacion'],
    message: 'Los PIN no coinciden',
  });

export type DatosDesbloqueo = z.infer<typeof esquemaDesbloqueo>;
export type DatosPin = z.infer<typeof esquemaPin>;

const texto = (mensaje: string, maximo = 80) =>
  z.string().trim().min(1, mensaje).max(maximo, `Usa máximo ${maximo} caracteres`);

// Los formularios guardan los números como texto y se convierten al enviar
const monto = z
  .string()
  .regex(/^\d{1,12}$/, 'Escribe un monto')
  .refine((valor) => Number(valor) > 0, 'Debe ser mayor que cero');

const decimal = (mensaje: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,8}([.,]\d{1,2})?$/, mensaje);

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Elige una fecha');

export const esquemaNombre = z.object({ nombre: texto('Escribe un nombre') });

export const esquemaCrearHogar = z.object({ nombre: texto('Escribe el nombre del hogar') });

export const esquemaUnirse = z.object({
  codigo: z.string().trim().length(8, 'El código tiene 8 caracteres'),
});

export const esquemaMovimiento = z.object({
  tipo: z.enum(['INGRESO', 'EGRESO']),
  categoria: z.string().min(1, 'Elige una categoría'),
  monto,
  fecha,
});

export const esquemaMeta = z.object({
  nombre: texto('Escribe el nombre de la meta'),
  objetivo: monto,
  fechaLimite: z.string(),
});

export const esquemaMontoFecha = z.object({ monto, fecha });

const aporte = z.enum(['UNO', 'TODOS']);

export const esquemaGasto = z.object({
  descripcion: texto('Escribe en qué se gastó'),
  monto,
  aporte,
  pagadoPor: z.string().min(1, 'Elige quién pagó'),
  fecha,
});

export const esquemaFijo = z.object({
  nombre: texto('Escribe un nombre'),
  categoria: z.string(),
  monto,
  dia: z.string().regex(/^(0?[1-9]|[12]\d|3[01])$/, 'Escribe un día del 1 al 31'),
  desde: fecha,
});

export const esquemaPagoFijo = z.object({ monto, aporte, pagadoPor: z.string(), fecha });

export const esquemaCompra = z.object({ descripcion: texto('Escribe qué hay que comprar') });

export const esquemaDeuda = z
  .object({
    direccion: z.enum(['DEBO', 'ME_DEBEN']),
    persona: z.string().min(1, 'Elige una persona'),
    nombreExterno: z.string().trim().max(80, 'Usa máximo 80 caracteres'),
    concepto: texto('Escribe el concepto'),
    monto,
    conDinero: z.enum(['SI', 'NO']),
    fecha,
    cuotas: z.string().regex(/^\d{0,2}$/, 'Escribe un número'),
    primeraCuota: fecha,
    recordar: z.enum(['SI', 'NO']),
  })
  .refine((datos) => datos.persona !== 'OTRA' || datos.nombreExterno.length > 0, {
    path: ['nombreExterno'],
    message: 'Escribe el nombre',
  })
  .refine((datos) => Number(datos.cuotas) <= 60, {
    path: ['cuotas'],
    message: 'Usa máximo 60 cuotas',
  })
  .refine((datos) => Number(datos.monto) >= Number(datos.cuotas), {
    path: ['cuotas'],
    message: 'Hay más cuotas que pesos',
  });

export const esquemaRecordatorio = z.object({
  titulo: texto('Escribe qué hay que pagar'),
  fecha,
  frecuencia: z.enum(['UNA_VEZ', 'SEMANAL', 'MENSUAL', 'ANUAL']),
  anticipacion: z.enum(['0', '1', '3', '7']),
});

export const esquemaContador = z.object({
  nombre: texto('Escribe un nombre'),
  valorKwh: decimal('Escribe el valor, por ejemplo 812,50'),
});

export const esquemaCorte = z.object({
  fecha,
  valorKwh: decimal('Escribe el valor, por ejemplo 850,50').refine(
    (valor) => Number(valor.replace(',', '.')) > 0,
    'Debe ser mayor que cero',
  ),
});

export const esquemaLectura = z.object({
  valor: decimal('Escribe la lectura del contador'),
  fecha,
});

export const esquemaActivo = z.object({
  nombre: texto('Escribe un nombre'),
  tipo: z.enum(['EFECTIVO', 'CUENTA', 'INVERSION', 'VEHICULO', 'INMUEBLE', 'OTRO']),
  valor: monto,
});

const montoOpcional = z.string().regex(/^\d{0,12}$/, 'Escribe un monto');

// Vacío significa cero
export const esquemaDisponible = z.object({ monto: montoOpcional });

export const esquemaSimulacion = z.object({
  tipo: z.enum(['TARJETA', 'AVANCE', 'LIBRE', 'VEHICULO', 'VIVIENDA']),
  monto,
  tasa: decimal('Escribe la tasa, por ejemplo 24,5').refine(
    (valor) => Number(valor.replace(',', '.')) <= 200,
    'La tasa es demasiado alta',
  ),
  tipoTasa: z.enum(['EA', 'MENSUAL']),
  meses: z
    .string()
    .regex(/^\d{1,3}$/, 'Escribe el número de meses')
    .refine((valor) => Number(valor) >= 1 && Number(valor) <= 360, 'Usa de 1 a 360 meses'),
  cargoMensual: montoOpcional,
  abonoExtra: montoOpcional,
});
