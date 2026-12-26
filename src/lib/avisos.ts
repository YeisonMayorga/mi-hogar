import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import {
  queryClient,
  useContadores,
  useFijos,
  useHogar,
  useRecordatorios,
  useUsuarioId,
} from '@/lib/consultas';
import {
  cancelarAvisos,
  hayPermisoDeAvisos,
  programarAvisos,
  recibirAvisosDelHogar,
} from '@/lib/notificaciones';
import { sonidoElegido } from '@/lib/sonidos';

export function usePermisoDeAvisos() {
  // staleTime 0: el permiso puede cambiar en los ajustes de Android
  return useQuery({ queryKey: ['permiso-avisos'], queryFn: hayPermisoDeAvisos, staleTime: 0 });
}

export function useSonido() {
  return useQuery({ queryKey: ['sonido'], queryFn: async () => sonidoElegido() });
}

// Al cerrar sesión no deben quedar datos ni avisos de la cuenta en el celular
export function useDatosDeLaCuenta() {
  const usuarioId = useUsuarioId();
  const { data: recordatorios } = useRecordatorios();
  const { data: fijos } = useFijos();
  const { data: conPermiso } = usePermisoDeAvisos();
  const { data: sonido } = useSonido();
  const { data: datosHogar } = useHogar();
  const conHogar = !!datosHogar;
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
    if (!usuarioId || !conPermiso) return;
    if (!recordatorios || !fijos || conContador === undefined || !sonido) return;
    programarAvisos(recordatorios, fijos, conContador, sonido).catch((error) => {
      console.warn('No se pudieron programar los avisos', error);
    });
  }, [usuarioId, recordatorios, fijos, conPermiso, conContador, sonido]);

  useEffect(() => {
    if (!usuarioId || !conPermiso || !conHogar || !sonido) return;
    recibirAvisosDelHogar(sonido).catch((error) => {
      console.warn('Este celular no recibirá avisos del hogar', error);
    });
  }, [usuarioId, conPermiso, conHogar, sonido]);
}
