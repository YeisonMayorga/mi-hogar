import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { CampoFecha } from '@/components/campo-fecha';
import { CampoTexto } from '@/components/campo-texto';
import { CampoOpciones } from '@/components/opciones';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { datos, useAccion } from '@/lib/consultas';
import { mensajeError } from '@/lib/errores';
import { aFechaIso, aLasNueve, sumarDias } from '@/lib/fechas';
import { comoOpciones, NOMBRE_FRECUENCIA } from '@/lib/listas';
import { pedirPermisoDeAvisos } from '@/lib/notificaciones';
import { supabase } from '@/lib/supabase';
import type { Frecuencia } from '@/lib/tipos';
import { esquemaRecordatorio } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

const ANTICIPACION = [
  { valor: '0', texto: 'El mismo día' },
  { valor: '1', texto: '1 día antes' },
  { valor: '3', texto: '3 días antes' },
  { valor: '7', texto: '7 días antes' },
];

type Valores = {
  titulo: string;
  fecha: string;
  frecuencia: Frecuencia;
  anticipacion: '0' | '1' | '3' | '7';
};

export default function NuevoRecordatorio() {
  const volver = useVolver();
  const manana = sumarDias(new Date(), 1);
  const { control, handleSubmit } = useForm<Valores>({
    resolver: zodResolver(esquemaRecordatorio),
    defaultValues: {
      titulo: '',
      fecha: aFechaIso(manana),
      frecuencia: 'MENSUAL',
      anticipacion: '1',
    },
  });
  const guardar = useAccion(async ({ titulo, fecha, frecuencia, anticipacion }: Valores) => {
    await datos(
      supabase.from('recordatorio').insert({
        titulo,
        proxima_fecha: aLasNueve(fecha).toISOString(),
        frecuencia,
        dias_anticipacion: Number(anticipacion),
      }),
    );
    await pedirPermisoDeAvisos().catch(() => false);
  });

  return (
    <PantallaFormulario error={guardar.error ? mensajeError(guardar.error) : undefined}>
      <CampoTexto control={control} nombre="titulo" etiqueta="¿Qué hay que pagar?" />
      <CampoFecha
        control={control}
        nombre="fecha"
        etiqueta="Fecha de pago"
        minima={manana}
      />
      <CampoOpciones
        control={control}
        nombre="frecuencia"
        etiqueta="Se repite"
        opciones={comoOpciones(NOMBRE_FRECUENCIA)}
      />
      <CampoOpciones
        control={control}
        nombre="anticipacion"
        etiqueta="Avisarme"
        opciones={ANTICIPACION}
      />
      <Boton
        titulo="Guardar"
        onPress={handleSubmit((valores) =>
          guardar.mutate(valores, { onSuccess: volver }),
        )}
        cargando={guardar.isPending || guardar.isSuccess}
      />
    </PantallaFormulario>
  );
}
