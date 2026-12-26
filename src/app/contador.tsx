import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useForm } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { CampoTexto } from '@/components/campo-texto';
import { confirmar } from '@/components/confirmar';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { Nota } from '@/components/tarjeta';
import { borrar, datos, useAccion, useContadores, useHogar } from '@/lib/consultas';
import { aDecimal } from '@/lib/dinero';
import { mensajeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';
import type { Contador } from '@/lib/tipos';
import { esquemaContador } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

export default function PantallaContador() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data: datosHogar } = useHogar();
  const { data: contadores } = useContadores(datosHogar?.hogar.id);
  const contador = contadores?.find((c) => c.id === id);

  if (!datosHogar || (id && !contador)) return null;
  return <FormularioContador hogarId={datosHogar.hogar.id} contador={contador} />;
}

type Valores = { nombre: string; valorKwh: string };

function FormularioContador({ hogarId, contador }: { hogarId: string; contador?: Contador }) {
  const volver = useVolver();
  const { control, handleSubmit } = useForm<Valores>({
    resolver: zodResolver(esquemaContador),
    defaultValues: {
      nombre: contador?.nombre ?? 'Casa',
      valorKwh: contador ? String(contador.valor_kwh).replace('.', ',') : '',
    },
  });
  const guardar = useAccion(({ nombre, valorKwh }: Valores) => {
    const fila = { nombre, valor_kwh: aDecimal(valorKwh) };
    return datos(
      contador
        ? supabase.from('contador').update(fila).eq('id', contador.id)
        : supabase.from('contador').insert({ ...fila, hogar_id: hogarId }),
    );
  });
  const eliminar = useAccion((id: string) => borrar('contador', id, 'Este contador ya no existe.'));

  return (
    <PantallaFormulario error={guardar.error ? mensajeError(guardar.error) : undefined}>
      <CampoTexto control={control} nombre="nombre" etiqueta="Nombre" />
      <CampoTexto
        control={control}
        nombre="valorKwh"
        etiqueta="Valor del kWh en pesos"
        keyboardType="decimal-pad"
      />
      <Nota>
        Está en tu factura de energía. Si lo cambias, también se recalculan los costos anteriores.
      </Nota>
      <Boton
        titulo="Guardar"
        icono="check"
        onPress={handleSubmit((valores) => guardar.mutate(valores, { onSuccess: volver }))}
        cargando={guardar.isPending || guardar.isSuccess}
      />
      {contador && (
        <BotonTexto
          titulo="Borrar contador"
          icono="delete-outline"
          peligro
          onPress={() =>
            confirmar(
              '¿Borrar el contador?',
              'Se borrarán todas sus lecturas para todo el hogar.',
              'Borrar',
              async () => {
                await eliminar.mutateAsync(contador.id);
                volver();
              },
            )
          }
        />
      )}
    </PantallaFormulario>
  );
}
