import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { queryClient, useRecordatorios, useUsuarioId } from '@/lib/consultas';
import { cancelarAvisos, hayPermisoDeAvisos, programarAvisos } from '@/lib/notificaciones';

export function usePermisoDeAvisos() {
  // staleTime 0: el permiso puede cambiar en los ajustes de Android
  return useQuery({ queryKey: ['permiso-avisos'], queryFn: hayPermisoDeAvisos, staleTime: 0 });
}

// Al cerrar sesión no deben quedar datos ni avisos de la cuenta en el celular
export function useDatosDeLaCuenta() {
  const usuarioId = useUsuarioId();
  const { data: recordatorios } = useRecordatorios();
  const { data: conPermiso } = usePermisoDeAvisos();

  useEffect(() => {
    if (!usuarioId) return;
    return () => {
      queryClient.clear();
      cancelarAvisos().catch(() => {});
    };
  }, [usuarioId]);

  useEffect(() => {
    if (!usuarioId || !recordatorios || !conPermiso) return;
    programarAvisos(recordatorios).catch((error) => {
      console.warn('No se pudieron programar los avisos', error);
    });
  }, [usuarioId, recordatorios, conPermiso]);
}
