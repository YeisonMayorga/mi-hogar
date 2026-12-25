import { z } from 'zod';

const correo = z.string().trim().pipe(z.email('Escribe un correo válido'));

export const esquemaInicio = z.object({
  correo,
  contrasena: z.string().min(1, 'Escribe tu contraseña'),
});

export const esquemaRegistro = z
  .object({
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
