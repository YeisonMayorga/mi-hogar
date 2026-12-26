import { Linking } from 'react-native';

import { BotonTexto } from '@/components/boton-texto';
import { Nota, Tarjeta } from '@/components/tarjeta';
import { usePermisoDeAvisos } from '@/lib/avisos';
import { useAccion } from '@/lib/consultas';
import { pedirPermisoDeAvisos } from '@/lib/notificaciones';

// Solo aparece si falta el permiso de notificaciones
export function AvisosDesactivados({ texto }: { texto: string }) {
  const permiso = usePermisoDeAvisos();
  const activar = useAccion(async () => {
    // Si Android ya no deja preguntar, solo se puede activar desde los ajustes
    if (!(await pedirPermisoDeAvisos())) await Linking.openSettings();
  });

  if (permiso.data !== false) return null;
  return (
    <Tarjeta titulo="Avisos desactivados" icono="notifications-off">
      <Nota>{texto}</Nota>
      <BotonTexto titulo="Permitir avisos" onPress={() => activar.mutate()} />
    </Tarjeta>
  );
}
