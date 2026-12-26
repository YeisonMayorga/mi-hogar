import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { CampoFecha } from '@/components/campo-fecha';
import { CampoMonto } from '@/components/campo-monto';
import { CampoTexto } from '@/components/campo-texto';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { datos, useAccion } from '@/lib/consultas';
import { mensajeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';
import { esquemaMeta } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

type Valores = { nombre: string; objetivo: string; fechaLimite: string };

export default function NuevaMeta() {
  const volver = useVolver();
  const { control, handleSubmit } = useForm<Valores>({
    resolver: zodResolver(esquemaMeta),
    defaultValues: { nombre: '', objetivo: '', fechaLimite: '' },
  });
  const guardar = useAccion(({ nombre, objetivo, fechaLimite }: Valores) =>
    datos(
      supabase
        .from('meta_ahorro')
        .insert({ nombre, objetivo: Number(objetivo), fecha_limite: fechaLimite || null }),
    ),
  );

  return (
    <PantallaFormulario error={guardar.error ? mensajeError(guardar.error) : undefined}>
      <CampoTexto control={control} nombre="nombre" etiqueta="¿Para qué ahorras?" />
      <CampoMonto control={control} nombre="objetivo" etiqueta="Objetivo" />
      <CampoFecha
        control={control}
        nombre="fechaLimite"
        etiqueta="Fecha límite (opcional)"
        minima={new Date()}
      />
      <Boton
        titulo="Guardar"
        icono="check"
        onPress={handleSubmit((valores) => guardar.mutate(valores, { onSuccess: volver }))}
        cargando={guardar.isPending || guardar.isSuccess}
      />
    </PantallaFormulario>
  );
}
