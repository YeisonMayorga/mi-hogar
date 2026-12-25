import { isAuthRetryableFetchError, type AuthError } from '@supabase/supabase-js';

export function mensajeErrorAuth(error: AuthError) {
  if (isAuthRetryableFetchError(error)) {
    return 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.';
  }
  switch (error.code) {
    case 'invalid_credentials':
      return 'El correo o la contraseña no son correctos.';
    case 'user_already_exists':
    case 'email_exists':
      return 'Ya existe una cuenta con ese correo.';
    case 'email_address_invalid':
      return 'Ese correo no es válido.';
    case 'weak_password':
      return 'La contraseña es muy débil. Usa una más larga o difícil de adivinar.';
    case 'over_request_rate_limit':
      return 'Hiciste muchos intentos. Espera unos minutos.';
    default:
      return 'Algo salió mal. Intenta de nuevo.';
  }
}
