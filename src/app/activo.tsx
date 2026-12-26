import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useForm } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { CampoMonto } from '@/components/campo-monto';
import { CampoTexto } from '@/components/campo-texto';
import { confirmar } from '@/components/confirmar';
import { CampoOpciones } from '@/components/opciones';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { borrar, datos, useAccion, useActivos } from '@/lib/consultas';
import { mensajeError } from '@/lib/errores';
import { ICONO_ACTIVO } from '@/lib/iconos';
import { comoOpciones, NOMBRE_ACTIVO } from '@/lib/listas';
import { supabase } from '@/lib/supabase';
import type { Activo, TipoActivo } from '@/lib/tipos';
import { esquemaActivo } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

export default function PantallaActivo() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const activo = useActivos().data?.find((a) => a.id === id);

  if (id && !activo) return null;
  return <FormularioActivo activo={activo} />;
}

type Valores = { nombre: string; tipo: TipoActivo; valor: string };

function FormularioActivo({ activo }: { activo?: Activo }) {
  const volver = useVolver();
  const { control, handleSubmit } = useForm<Valores>({
    resolver: zodResolver(esquemaActivo),
    defaultValues: {
      nombre: activo?.nombre ?? '',
      tipo: activo?.tipo ?? 'CUENTA',
      valor: activo ? String(activo.valor) : '',
    },
  });
  const guardar = useAccion(({ nombre, tipo, valor }: Valores) => {
    const fila = { nombre, tipo, valor: Number(valor) };
    return datos(
      activo
        ? supabase.from('activo').update(fila).eq('id', activo.id)
        : supabase.from('activo').insert(fila),
    );
  });
  const eliminar = useAccion((id: string) => borrar('activo', id, 'Este activo ya no existe.'));

  return (
    <PantallaFormulario error={guardar.error ? mensajeError(guardar.error) : undefined}>
      <CampoOpciones
        control={control}
        nombre="tipo"
        etiqueta="Tipo"
        opciones={comoOpciones(NOMBRE_ACTIVO).map((opcion) => ({
          ...opcion,
          icono: ICONO_ACTIVO[opcion.valor],
        }))}
      />
      <CampoTexto control={control} nombre="nombre" etiqueta="Nombre" />
      <CampoMonto control={control} nombre="valor" etiqueta="Valor actual" />
      <Boton
        titulo="Guardar"
        icono="check"
        onPress={handleSubmit((valores) => guardar.mutate(valores, { onSuccess: volver }))}
        cargando={guardar.isPending || guardar.isSuccess}
      />
      {activo && (
        <BotonTexto
          titulo="Borrar activo"
          icono="delete-outline"
          peligro
          onPress={() =>
            confirmar('¿Borrar el activo?', activo.nombre, 'Borrar', async () => {
              await eliminar.mutateAsync(activo.id);
              volver();
            })
          }
        />
      )}
    </PantallaFormulario>
  );
}
