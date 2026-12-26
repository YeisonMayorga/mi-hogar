import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useForm } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { CampoFecha } from '@/components/campo-fecha';
import { CampoTexto } from '@/components/campo-texto';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { Nota } from '@/components/tarjeta';
import { datos, useAccion, useLecturas } from '@/lib/consultas';
import { aDecimal, formatoDecimal } from '@/lib/dinero';
import { ErrorApp, mensajeError } from '@/lib/errores';
import { formatoFecha, hoy } from '@/lib/fechas';
import { supabase } from '@/lib/supabase';
import { esquemaLectura } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

type Valores = { valor: string; fecha: string };

export default function NuevaLectura() {
  const volver = useVolver();
  const { contadorId } = useLocalSearchParams<{ contadorId: string }>();
  const { data: lecturas } = useLecturas(contadorId);
  const ultima = lecturas?.[0];
  const { control, handleSubmit } = useForm<Valores>({
    resolver: zodResolver(esquemaLectura),
    defaultValues: { valor: '', fecha: hoy() },
  });
  const guardar = useAccion(async ({ valor, fecha }: Valores) => {
    if (lecturas?.some((lectura) => lectura.fecha === fecha)) {
      throw new ErrorApp(
        'Ya hay una lectura para esa fecha. Bórrala primero si quieres corregirla.',
      );
    }
    await datos(
      supabase.from('lectura').insert({ contador_id: contadorId, valor: aDecimal(valor), fecha }),
    );
  });

  return (
    <PantallaFormulario error={guardar.error ? mensajeError(guardar.error) : undefined}>
      {ultima && (
        <Nota>
          Última lectura: {formatoDecimal(ultima.valor)} ({formatoFecha(ultima.fecha)})
        </Nota>
      )}
      <CampoTexto
        control={control}
        nombre="valor"
        etiqueta="Número que marca el contador"
        keyboardType="decimal-pad"
      />
      <CampoFecha control={control} nombre="fecha" etiqueta="Fecha" maxima={new Date()} />
      <Boton
        titulo="Guardar"
        icono="check"
        onPress={handleSubmit((valores) => guardar.mutate(valores, { onSuccess: volver }))}
        cargando={guardar.isPending || guardar.isSuccess}
      />
    </PantallaFormulario>
  );
}
