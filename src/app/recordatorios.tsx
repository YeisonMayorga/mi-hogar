import { router } from 'expo-router';
import { Linking } from 'react-native';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { confirmar } from '@/components/confirmar';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { Pantalla } from '@/components/pantalla';
import { Nota, Tarjeta, Vacio } from '@/components/tarjeta';
import { usePermisoDeAvisos } from '@/lib/avisos';
import { borrar, datos, useAccion, useRecordatorios } from '@/lib/consultas';
import { aFechaIso, formatoFecha, proximasFechas } from '@/lib/fechas';
import { NOMBRE_FRECUENCIA } from '@/lib/listas';
import { pedirPermisoDeAvisos } from '@/lib/notificaciones';
import { supabase } from '@/lib/supabase';
import type { Recordatorio } from '@/lib/tipos';

function detalleDe({ activo, proxima_fecha, frecuencia, dias_anticipacion }: Recordatorio) {
  const base = new Date(proxima_fecha);
  const [proxima] = proximasFechas(base, frecuencia, new Date(), 1);
  const aviso =
    dias_anticipacion === 0
      ? 'aviso el mismo día'
      : `aviso ${dias_anticipacion} ${dias_anticipacion === 1 ? 'día' : 'días'} antes`;
  return [
    proxima
      ? `Próximo pago: ${formatoFecha(aFechaIso(proxima))}`
      : `Venció el ${formatoFecha(aFechaIso(base))}`,
    `${NOMBRE_FRECUENCIA[frecuencia]}, ${aviso}`,
    `${activo ? 'Activo' : 'Pausado'}. Toca para ${activo ? 'pausar' : 'activar'}.`,
  ].join('\n');
}

export default function Recordatorios() {
  const recordatorios = useRecordatorios();
  const permiso = usePermisoDeAvisos();
  const activarAvisos = useAccion(async () => {
    // Si Android ya no deja preguntar, solo se puede activar desde los ajustes
    if (!(await pedirPermisoDeAvisos())) await Linking.openSettings();
  });
  const alternar = useAccion(({ id, activo }: Recordatorio) =>
    datos(supabase.from('recordatorio').update({ activo: !activo }).eq('id', id)),
  );
  const eliminar = useAccion((id: string) =>
    borrar('recordatorio', id, 'Este recordatorio ya no existe.'),
  );

  return (
    <Pantalla>
      {permiso.data === false && (
        <Tarjeta titulo="Avisos desactivados" icono="notifications-off">
          <Nota>El celular no mostrará los recordatorios hasta que des permiso.</Nota>
          <BotonTexto titulo="Permitir avisos" onPress={() => activarAvisos.mutate()} />
        </Tarjeta>
      )}
      <Boton
        titulo="Nuevo recordatorio"
        icono="add"
        onPress={() => router.push('/nuevo-recordatorio')}
      />
      <Tarjeta titulo="Tus recordatorios" icono="event">
        <Consulta consulta={recordatorios}>
          {(lista) =>
            lista.length === 0 ? (
              <Vacio icono="notifications">Aún no tienes recordatorios.</Vacio>
            ) : (
              lista.map((recordatorio) => (
                <Fila
                  key={recordatorio.id}
                  icono={recordatorio.activo ? 'notifications-active' : 'notifications-off'}
                  titulo={recordatorio.titulo}
                  detalle={detalleDe(recordatorio)}
                  onPress={() => alternar.mutate(recordatorio)}
                  onBorrar={() =>
                    confirmar('¿Borrar el recordatorio?', recordatorio.titulo, 'Borrar', () =>
                      eliminar.mutateAsync(recordatorio.id),
                    )
                  }
                />
              ))
            )
          }
        </Consulta>
      </Tarjeta>
      <Nota>Los avisos llegan hacia las 9:00 a. m.</Nota>
    </Pantalla>
  );
}
