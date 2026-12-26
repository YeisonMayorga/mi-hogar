import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import {
  queryClient,
  useContadores,
  useHogar,
  useRecordatorios,
  useUsuarioId,
} from '@/lib/consultas';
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
  const { data: datosHogar } = useHogar();
  const { data: contadores } = useContadores(datosHogar?.hogar.id);
  // Sin definir mientras carga: así no se borra el aviso diario ya programado
  const conContador = datosHogar === null ? false : contadores && contadores.length > 0;

  useEffect(() => {
    if (!usuarioId) return;
    return () => {
      queryClient.clear();
      cancelarAvisos().catch(() => {});
    };
  }, [usuarioId]);

  useEffect(() => {
    if (!usuarioId || !recordatorios || !conPermiso || conContador === undefined) return;
    programarAvisos(recordatorios, conContador).catch((error) => {
      console.warn('No se pudieron programar los avisos', error);
    });
  }, [usuarioId, recordatorios, conPermiso, conContador]);
}
