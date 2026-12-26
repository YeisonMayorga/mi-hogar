import { BotonTexto } from '@/components/boton-texto';
import { avisar } from '@/components/confirmar';
import { cerrarSesion } from '@/lib/sesion';

export function BotonSalir() {
  function salir() {
    cerrarSesion().catch(() => avisar('No se pudo cerrar la sesión', 'Intenta de nuevo.'));
  }

  return <BotonTexto titulo="Cerrar sesión" icono="logout" peligro plano onPress={salir} />;
}
