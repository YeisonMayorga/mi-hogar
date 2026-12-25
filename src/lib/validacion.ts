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
