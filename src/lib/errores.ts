// Error con un mensaje pensado para mostrarse en pantalla
export class ErrorApp extends Error {}

export function mensajeError(error: unknown) {
  if (error instanceof ErrorApp) return error.message;
  const { code, message } = (error ?? {}) as { code?: string; message?: string };
  // P0001: mensajes en español que escriben las funciones de la base de datos
  if (code === 'P0001' && message) return message;
  if (code === '23505') return 'Ya existe un registro igual.';
  if (code === '42501') return 'No tienes permiso para hacer esto.';
  if (message && /network|fetch/i.test(message)) {
    return 'No hay conexión. Revisa tu internet e intenta de nuevo.';
  }
  return 'Algo salió mal. Intenta de nuevo.';
}
