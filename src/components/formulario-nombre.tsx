import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { CampoTexto } from '@/components/campo-texto';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { datos, useAccion } from '@/lib/consultas';
import { ErrorApp, mensajeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';
import { esquemaNombre } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

type Props = {
  tabla: 'perfil' | 'hogar';
  id: string;
  nombre: string;
  etiqueta: string;
  autoCapitalize: 'words' | 'sentences';
  siNoSePuede: string;
};

export function FormularioNombre({
  tabla,
  id,
  nombre,
  etiqueta,
  autoCapitalize,
  siNoSePuede,
}: Props) {
  const volver = useVolver();
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(esquemaNombre),
    defaultValues: { nombre },
  });
  // Las reglas de la base de datos no dan error al editar algo no permitido: cambian 0 filas
  const guardar = useAccion(async (nuevo: string) => {
    const filas = await datos<{ id: string }[]>(
      supabase.from(tabla).update({ nombre: nuevo }).eq('id', id).select('id'),
    );
    if (filas.length === 0) throw new ErrorApp(siNoSePuede);
  });

  return (
    <PantallaFormulario error={guardar.error ? mensajeError(guardar.error) : undefined}>
      <CampoTexto
        control={control}
        nombre="nombre"
        etiqueta={etiqueta}
        autoCapitalize={autoCapitalize}
      />
      <Boton
        titulo="Guardar"
        icono="check"
        onPress={handleSubmit((valores) => guardar.mutate(valores.nombre, { onSuccess: volver }))}
        cargando={guardar.isPending || guardar.isSuccess}
      />
    </PantallaFormulario>
  );
}
