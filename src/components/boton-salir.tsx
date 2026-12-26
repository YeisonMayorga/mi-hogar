import { Alert } from 'react-native';

import { BotonTexto } from '@/components/boton-texto';
import { cerrarSesion } from '@/lib/sesion';

export function BotonSalir() {
  function salir() {
    cerrarSesion().catch(() => Alert.alert('No se pudo cerrar la sesión', 'Intenta de nuevo.'));
  }

  return <BotonTexto titulo="Cerrar sesión" icono="logout" peligro plano onPress={salir} />;
}
