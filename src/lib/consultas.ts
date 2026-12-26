import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { cuotasPagadas } from '@/lib/calculos';
import { ErrorApp } from '@/lib/errores';
import { aFechaIso } from '@/lib/fechas';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';
import type {
  Abono,
  Activo,
  Compra,
  Contador,
  Corte,
  Cuota,
  Deuda,
  Disponible,
  Fijo,
  Gasto,
  Hogar,
  Lectura,
  Meta,
  Miembro,
  Movimiento,
  MovimientoHogar,
  Perfil,
  Recordatorio,
} from '@/lib/tipos';

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

type Respuesta = PromiseLike<{ data: unknown; error: unknown }>;

export async function datos<T>(respuesta: Respuesta): Promise<T> {
  const { data, error } = await respuesta;
  if (error) throw error;
  return data as T;
}

// Las reglas de la base de datos no dan error al borrar algo no permitido: borran 0 filas
export async function borrar(tabla: string, id: string, siNoSePuede: string) {
  const filas = await datos<{ id: string }[]>(
    supabase.from(tabla).delete().eq('id', id).select('id'),
  );
  if (filas.length === 0) throw new ErrorApp(siNoSePuede);
}

// Un cambio puede afectar varias pantallas (un gasto crea deudas), así que se refresca todo
export function useAccion<T = void>(accion: (valor: T) => Promise<unknown>) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: accion,
    onSuccess: () => {
      cliente.invalidateQueries();
    },
  });
}

export function useUsuarioId() {
  return useSesion().sesion?.user.id ?? '';
}

export type DatosHogar = { hogar: Hogar; miembros: Miembro[] };

export function useHogar() {
  const usuarioId = useUsuarioId();
  return useQuery({
    queryKey: ['hogar', usuarioId],
    enabled: !!usuarioId,
    queryFn: async (): Promise<DatosHogar | null> => {
      const [propio] = await datos<Miembro[]>(
        supabase
          .from('miembro')
          .select('*')
          .eq('perfil_id', usuarioId)
          .order('creado_en')
          .limit(1),
      );
      if (!propio) return null;
      const [hogar, miembros] = await Promise.all([
        datos<Hogar>(supabase.from('hogar').select('*').eq('id', propio.hogar_id).single()),
        datos<Miembro[]>(
          supabase.from('miembro').select('*').eq('hogar_id', propio.hogar_id).order('creado_en'),
        ),
      ]);
      return { hogar, miembros };
    },
  });
}

export function usePerfiles() {
  const usuarioId = useUsuarioId();
  const consulta = useQuery({
    queryKey: ['perfiles', usuarioId],
    enabled: !!usuarioId,
    queryFn: () => datos<Perfil[]>(supabase.from('perfil').select('id, nombre')),
  });
  function nombreDe(perfilId: string | null | undefined) {
    if (perfilId === usuarioId) return 'Tú';
    return consulta.data?.find((perfil) => perfil.id === perfilId)?.nombre ?? 'Alguien';
  }
  return { ...consulta, nombreDe };
}

export function useMovimientos(mes: Date) {
  const inicio = aFechaIso(new Date(mes.getFullYear(), mes.getMonth(), 1));
  const fin = aFechaIso(new Date(mes.getFullYear(), mes.getMonth() + 1, 1));
  return useQuery({
    queryKey: ['movimientos', inicio],
    queryFn: () =>
      datos<Movimiento[]>(
        supabase
          .from('movimiento')
          .select('*')
          .gte('fecha', inicio)
          .lt('fecha', fin)
          .order('fecha', { ascending: false })
          .order('creado_en', { ascending: false }),
      ),
  });
}

// Mi parte de los gastos del hogar; se calcula en la base de datos y no se edita aquí
export function useMovimientosHogar(mes: Date) {
  const inicio = aFechaIso(new Date(mes.getFullYear(), mes.getMonth(), 1));
  const fin = aFechaIso(new Date(mes.getFullYear(), mes.getMonth() + 1, 1));
  return useQuery({
    queryKey: ['movimientos-hogar', inicio],
    queryFn: () =>
      datos<MovimientoHogar[]>(
        supabase
          .from('movimiento_hogar')
          .select('*')
          .gte('fecha', inicio)
          .lt('fecha', fin)
          .order('fecha', { ascending: false })
          .order('creado_en', { ascending: false }),
      ),
  });
}

// null: aún no se ha escrito cuánto dinero hay, o el mes es anterior a ese día
export function useDisponible(mes: Date) {
  const usuarioId = useUsuarioId();
  const inicio = aFechaIso(new Date(mes.getFullYear(), mes.getMonth(), 1));
  return useQuery({
    queryKey: ['disponible', usuarioId, inicio],
    enabled: !!usuarioId,
    queryFn: async () => {
      const filas = await datos<Disponible[]>(
        supabase.rpc('disponible_del_mes', { p_mes: inicio }),
      );
      return filas[0] ?? null;
    },
  });
}

export function useMetas() {
  return useQuery({
    queryKey: ['metas'],
    queryFn: () =>
      datos<Meta[]>(
        supabase
          .from('meta_ahorro')
          .select('id, nombre, objetivo, fecha_limite, aporte_meta(id, monto, fecha)')
          .order('creado_en'),
      ),
  });
}

export const LIMITE_GASTOS = 100;

export function useGastos(hogarId: string | undefined) {
  return useQuery({
    queryKey: ['gastos', hogarId],
    enabled: !!hogarId,
    queryFn: () =>
      datos<Gasto[]>(
        supabase
          .from('gasto_hogar')
          .select('*, parte_gasto(miembro_id, monto)')
          .eq('hogar_id', hogarId)
          .order('fecha', { ascending: false })
          .order('creado_en', { ascending: false })
          .limit(LIMITE_GASTOS),
      ),
  });
}

// Mis ingresos y gastos fijos, y los gastos fijos del hogar
export function useFijos() {
  const usuarioId = useUsuarioId();
  return useQuery({
    queryKey: ['fijos', usuarioId],
    enabled: !!usuarioId,
    queryFn: () =>
      datos<Fijo[]>(
        supabase
          .from('gasto_fijo')
          .select('id, tipo, hogar_id, nombre, categoria, monto, dia, desde, pago_fijo(mes)')
          .order('dia')
          .order('nombre'),
      ),
  });
}

export function useCompras(hogarId: string | undefined) {
  return useQuery({
    queryKey: ['compras', hogarId],
    enabled: !!hogarId,
    // Otros miembros la cambian mientras alguien compra
    staleTime: 0,
    queryFn: () =>
      datos<Compra[]>(
        supabase
          .from('compra_pendiente')
          .select('id, descripcion, creado_por, comprada_por')
          .eq('hogar_id', hogarId)
          .order('creado_en'),
      ),
  });
}

export function useDeudas() {
  return useQuery({
    queryKey: ['deudas'],
    queryFn: () =>
      datos<Deuda[]>(
        supabase.from('deuda_saldo').select('*').order('fecha', { ascending: false }),
      ),
  });
}

export function useActivos() {
  return useQuery({
    queryKey: ['activos'],
    queryFn: () =>
      datos<Activo[]>(
        supabase
          .from('activo')
          .select('id, nombre, tipo, valor')
          .order('valor', { ascending: false }),
      ),
  });
}

export type DetalleDeuda = { deuda: Deuda; cuotas: Cuota[]; abonos: Abono[] };

export function useDeuda(id: string) {
  return useQuery({
    queryKey: ['deuda', id],
    queryFn: async (): Promise<DetalleDeuda | null> => {
      const [deuda, cuotas, abonos] = await Promise.all([
        datos<Deuda | null>(supabase.from('deuda_saldo').select('*').eq('id', id).maybeSingle()),
        datos<Cuota[]>(supabase.from('cuota').select('*').eq('deuda_id', id).order('numero')),
        datos<Abono[]>(
          supabase.from('abono').select('*').eq('deuda_id', id).order('fecha', { ascending: false }),
        ),
      ]);
      return deuda && { deuda, cuotas, abonos };
    },
  });
}

export function useRecordatorios() {
  const usuarioId = useUsuarioId();
  return useQuery({
    queryKey: ['recordatorios', usuarioId],
    enabled: !!usuarioId,
    queryFn: async () => {
      const recordatorios = await datos<Recordatorio[]>(
        supabase.from('recordatorio').select('*').order('proxima_fecha'),
      );
      if (!recordatorios.some((r) => r.cuota_id)) return recordatorios;

      // Los recordatorios de cuotas ya pagadas no se muestran ni avisan
      const [cuotas, deudas] = await Promise.all([
        datos<Cuota[]>(supabase.from('cuota').select('*')),
        datos<Deuda[]>(supabase.from('deuda_saldo').select('*')),
      ]);
      const pagadas = new Set(
        deudas.flatMap((deuda) => [
          ...cuotasPagadas(
            cuotas.filter((cuota) => cuota.deuda_id === deuda.id),
            deuda.monto_total - deuda.saldo,
          ),
        ]),
      );
      return recordatorios.filter((r) => !r.cuota_id || !pagadas.has(r.cuota_id));
    },
  });
}

export function useContadores(hogarId: string | undefined) {
  return useQuery({
    queryKey: ['contadores', hogarId],
    enabled: !!hogarId,
    queryFn: () =>
      datos<Contador[]>(
        supabase.from('contador').select('*').eq('hogar_id', hogarId).order('creado_en'),
      ),
  });
}

// Casi tres años de lecturas diarias; es el máximo que entrega Supabase por consulta
const LIMITE_LECTURAS = 1000;

export function useLecturas(contadorId: string | undefined) {
  return useQuery({
    queryKey: ['lecturas', contadorId],
    enabled: !!contadorId,
    queryFn: () =>
      datos<Lectura[]>(
        supabase
          .from('lectura_consumo')
          .select('*')
          .eq('contador_id', contadorId)
          .order('fecha', { ascending: false })
          .limit(LIMITE_LECTURAS),
      ),
  });
}

export function useCortes(contadorId: string | undefined) {
  return useQuery({
    queryKey: ['cortes', contadorId],
    enabled: !!contadorId,
    queryFn: () =>
      datos<Corte[]>(
        supabase
          .from('corte_consumo')
          .select('*')
          .eq('contador_id', contadorId)
          .order('fecha', { ascending: false }),
      ),
  });
}
