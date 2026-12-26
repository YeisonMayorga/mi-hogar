import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useForm } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { CampoFecha } from '@/components/campo-fecha';
import { CampoMonto } from '@/components/campo-monto';
import { confirmar } from '@/components/confirmar';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { BarraAvance } from '@/components/graficas';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { Dato, Nota, Tarjeta, Vacio } from '@/components/tarjeta';
import { borrar, datos, useAccion, useMetas } from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';
import { mensajeError } from '@/lib/errores';
import { formatoFecha, hoy } from '@/lib/fechas';
import { supabase } from '@/lib/supabase';
import { esquemaMontoFecha } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

type Valores = { monto: string; fecha: string };

export default function DetalleMeta() {
  const volver = useVolver();
  const { id } = useLocalSearchParams<{ id: string }>();
  const metas = useMetas();
  const { control, handleSubmit, reset } = useForm<Valores>({
    resolver: zodResolver(esquemaMontoFecha),
    defaultValues: { monto: '', fecha: hoy() },
  });
  const aportar = useAccion(({ monto, fecha }: Valores) =>
    datos(supabase.from('aporte_meta').insert({ meta_id: id, monto: Number(monto), fecha })),
  );
  const borrarAporte = useAccion((aporteId: string) =>
    borrar('aporte_meta', aporteId, 'Este aporte ya no existe.'),
  );
  const borrarMeta = useAccion(() => borrar('meta_ahorro', id, 'Esta meta ya no existe.'));

  return (
    <PantallaFormulario error={aportar.error ? mensajeError(aportar.error) : undefined}>
      <Consulta consulta={metas}>
        {(lista) => {
          const meta = lista.find((m) => m.id === id);
          if (!meta) return <Nota>Esta meta ya no existe.</Nota>;
          const ahorrado = meta.aporte_meta.reduce((suma, { monto }) => suma + monto, 0);
          const falta = Math.max(meta.objetivo - ahorrado, 0);
          const aportes = [...meta.aporte_meta].sort((a, b) => b.fecha.localeCompare(a.fecha));
          return (
            <>
              <Tarjeta titulo={meta.nombre} icono="savings">
                <BarraAvance proporcion={ahorrado / meta.objetivo} />
                <Dato
                  etiqueta="Avance"
                  valor={`${Math.floor((ahorrado / meta.objetivo) * 100)} %`}
                />
                <Dato etiqueta="Objetivo" valor={formatoPesos(meta.objetivo)} />
                <Dato etiqueta="Ahorrado" valor={formatoPesos(ahorrado)} tono="positivo" />
                <Dato etiqueta="Falta" valor={formatoPesos(falta)} />
                {meta.fecha_limite && (
                  <Dato etiqueta="Fecha límite" valor={formatoFecha(meta.fecha_limite)} />
                )}
              </Tarjeta>
              <CampoMonto control={control} nombre="monto" etiqueta="Aporte" />
              <CampoFecha control={control} nombre="fecha" etiqueta="Fecha" />
              <Boton
                titulo="Aportar"
                icono="add"
                onPress={handleSubmit((valores) =>
                  aportar.mutate(valores, { onSuccess: () => reset() }),
                )}
                cargando={aportar.isPending}
              />
              <Tarjeta titulo="Aportes" icono="history" orden={1}>
                {aportes.length === 0 && <Vacio icono="savings">Aún no hay aportes.</Vacio>}
                {aportes.map((aporte) => (
                  <Fila
                    key={aporte.id}
                    titulo={formatoPesos(aporte.monto)}
                    detalle={formatoFecha(aporte.fecha)}
                    onBorrar={() =>
                      confirmar('¿Borrar el aporte?', formatoPesos(aporte.monto), 'Borrar', () =>
                        borrarAporte.mutateAsync(aporte.id),
                      )
                    }
                  />
                ))}
              </Tarjeta>
              <BotonTexto
                titulo="Borrar meta"
                icono="delete-outline"
                peligro
                onPress={() =>
                  confirmar(
                    '¿Borrar la meta?',
                    'También se borrarán sus aportes.',
                    'Borrar',
                    async () => {
                      await borrarMeta.mutateAsync();
                      volver();
                    },
                  )
                }
              />
            </>
          );
        }}
      </Consulta>
    </PantallaFormulario>
  );
}
