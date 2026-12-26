import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { CampoTexto } from '@/components/campo-texto';
import { confirmar } from '@/components/confirmar';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { Nota, Tarjeta, Vacio } from '@/components/tarjeta';
import {
  borrar,
  datos,
  useAccion,
  useCompras,
  useHogar,
  usePerfiles,
  useUsuarioId,
} from '@/lib/consultas';
import { mensajeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';
import type { Compra } from '@/lib/tipos';
import { esquemaCompra } from '@/lib/validacion';

const MAXIMO_DESCRIPCION = 80;

export default function Compras() {
  const usuarioId = useUsuarioId();
  const { data: datosHogar } = useHogar();
  const hogarId = datosHogar?.hogar.id;
  const compras = useCompras(hogarId);
  const { nombreDe } = usePerfiles();
  const { control, handleSubmit, reset } = useForm({
    resolver: zodResolver(esquemaCompra),
    defaultValues: { descripcion: '' },
  });

  const anotar = useAccion((descripcion: string) =>
    datos(supabase.from('compra_pendiente').insert({ hogar_id: hogarId, descripcion })),
  );
  const marcar = useAccion(({ id, comprada_por }: Compra) =>
    datos(
      supabase
        .from('compra_pendiente')
        .update({ comprada_por: comprada_por ? null : usuarioId })
        .eq('id', id),
    ),
  );
  const eliminar = useAccion((id: string) =>
    borrar('compra_pendiente', id, 'Esta compra ya no está en la lista.'),
  );
  const limpiar = useAccion((ids: string[]) =>
    datos(supabase.from('compra_pendiente').delete().in('id', ids)),
  );

  const agregar = handleSubmit(({ descripcion }) =>
    anotar.mutate(descripcion, { onSuccess: () => reset() }),
  );
  const error = anotar.error ?? marcar.error;

  function registrarGasto(compradas: Compra[]) {
    const nombres = compradas.map(({ descripcion }) => descripcion).join(', ');
    router.push({
      pathname: '/nuevo-gasto',
      params: {
        descripcion: nombres.length <= MAXIMO_DESCRIPCION ? nombres : 'Compras del hogar',
      },
    });
  }

  function fila(compra: Compra) {
    const { id, descripcion, creado_por, comprada_por } = compra;
    return (
      <Fila
        key={id}
        icono={comprada_por ? 'check-circle' : 'radio-button-unchecked'}
        tono={comprada_por ? 'positivo' : 'normal'}
        titulo={descripcion}
        detalle={
          comprada_por ? `Compró: ${nombreDe(comprada_por)}` : `Anotó: ${nombreDe(creado_por)}`
        }
        onPress={() => {
          if (!marcar.isPending) marcar.mutate(compra);
        }}
        onBorrar={() =>
          confirmar('¿Borrar de la lista?', descripcion, 'Borrar', () => eliminar.mutateAsync(id))
        }
      />
    );
  }

  return (
    <PantallaFormulario error={error ? mensajeError(error) : undefined}>
      <CampoTexto
        control={control}
        nombre="descripcion"
        etiqueta="¿Qué hace falta comprar?"
        autoCapitalize="sentences"
        maxLength={MAXIMO_DESCRIPCION}
        returnKeyType="done"
        submitBehavior="submit"
        onSubmitEditing={() => {
          if (!anotar.isPending) agregar();
        }}
      />
      <Boton titulo="Agregar a la lista" icono="add" onPress={agregar} cargando={anotar.isPending} />
      <Consulta consulta={compras}>
        {(lista) => {
          const pendientes = lista.filter(({ comprada_por }) => !comprada_por);
          const compradas = lista.filter(({ comprada_por }) => comprada_por);
          return (
            <>
              <Tarjeta titulo="Por comprar" icono="shopping-cart">
                {pendientes.length === 0 ? (
                  <Vacio icono="task-alt">No hay compras pendientes.</Vacio>
                ) : (
                  <Nota>Toca una compra para marcarla como comprada.</Nota>
                )}
                {pendientes.map(fila)}
              </Tarjeta>
              {compradas.length > 0 && (
                <Tarjeta titulo="Comprado" icono="check-circle" orden={1}>
                  {compradas.map(fila)}
                  <BotonTexto
                    titulo="Registrar como gasto"
                    icono="receipt-long"
                    onPress={() => registrarGasto(compradas)}
                  />
                  <BotonTexto
                    titulo="Limpiar lo comprado"
                    plano
                    onPress={() =>
                      confirmar(
                        '¿Limpiar lo comprado?',
                        'Se quita de la lista. Los gastos ya registrados no se borran.',
                        'Limpiar',
                        () => limpiar.mutateAsync(compradas.map(({ id }) => id)),
                      )
                    }
                  />
                </Tarjeta>
              )}
            </>
          );
        }}
      </Consulta>
    </PantallaFormulario>
  );
}
