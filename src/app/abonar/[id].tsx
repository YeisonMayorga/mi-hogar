import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useForm } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { CampoFecha } from '@/components/campo-fecha';
import { CampoMonto } from '@/components/campo-monto';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { Dato, Tarjeta } from '@/components/tarjeta';
import { datos, useAccion, useDeuda } from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';
import { ErrorApp, mensajeError } from '@/lib/errores';
import { hoy } from '@/lib/fechas';
import { supabase } from '@/lib/supabase';
import { esquemaMontoFecha } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

type Valores = { monto: string; fecha: string };

export default function Abonar() {
  const volver = useVolver();
  const { id } = useLocalSearchParams<{ id: string }>();
  const saldo = useDeuda(id).data?.deuda.saldo;
  const { control, handleSubmit, setValue } = useForm<Valores>({
    resolver: zodResolver(esquemaMontoFecha),
    defaultValues: { monto: '', fecha: hoy() },
  });
  const guardar = useAccion(async ({ monto, fecha }: Valores) => {
    if (saldo !== undefined && Number(monto) > saldo) {
      throw new ErrorApp(`El abono supera el saldo pendiente (${formatoPesos(saldo)}).`);
    }
    await datos(supabase.from('abono').insert({ deuda_id: id, monto: Number(monto), fecha }));
  });

  return (
    <PantallaFormulario error={guardar.error ? mensajeError(guardar.error) : undefined}>
      {saldo !== undefined && (
        <Tarjeta>
          <Dato etiqueta="Saldo pendiente" valor={formatoPesos(saldo)} />
          <BotonTexto
            titulo="Pagar todo el saldo"
            onPress={() => setValue('monto', String(saldo), { shouldValidate: true })}
          />
        </Tarjeta>
      )}
      <CampoMonto control={control} nombre="monto" etiqueta="Abono" />
      <CampoFecha control={control} nombre="fecha" etiqueta="Fecha" />
      <Boton
        titulo="Guardar abono"
        icono="check"
        onPress={handleSubmit((valores) => guardar.mutate(valores, { onSuccess: volver }))}
        cargando={guardar.isPending || guardar.isSuccess}
      />
    </PantallaFormulario>
  );
}
