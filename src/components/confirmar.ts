import { Alert } from 'react-native';

import { mensajeError } from '@/lib/errores';

export function confirmar(
  titulo: string,
  detalle: string,
  accion: string,
  alConfirmar: () => Promise<unknown>,
) {
  Alert.alert(titulo, detalle, [
    { text: 'Cancelar', style: 'cancel' },
    {
      text: accion,
      style: 'destructive',
      onPress: () => {
        alConfirmar().catch((error) => Alert.alert('No se pudo completar', mensajeError(error)));
      },
    },
  ]);
}
