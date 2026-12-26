import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { CampoMonto } from '@/components/campo-monto';
import { Consulta } from '@/components/consulta';
import { Pantalla } from '@/components/pantalla';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { Nota } from '@/components/tarjeta';
import { esCorriente } from '@/lib/calculos';
import { datos, useAccion, useActivos, useDisponible } from '@/lib/consultas';
import { mensajeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';
import { esquemaDisponible } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

export default function PantallaDisponible() {
  const consultaActivos = useActivos();
  const consultaDinero = useDisponible(new Date());
  const activos = consultaActivos.data;
  const actual = consultaDinero.data;

  if (activos === undefined || actual === undefined) {
    return (
      <Pantalla>
        <Consulta consulta={consultaActivos}>
          {() => <Consulta consulta={consultaDinero}>{() => null}</Consulta>}
        </Consulta>
      </Pantalla>
    );
  }
  const enCuentas = activos.filter(esCorriente).reduce((suma, { valor }) => suma + valor, 0);
  return (
    <FormularioDisponible
      esCorreccion={actual !== null}
      sugerido={actual ? Math.max(actual.disponible, 0) : enCuentas}
      deLasCuentas={!actual && enCuentas > 0}
    />
  );
}

type Valores = { monto: string };
type Props = { esCorreccion: boolean; sugerido: number; deLasCuentas: boolean };

function FormularioDisponible({ esCorreccion, sugerido, deLasCuentas }: Props) {
  const volver = useVolver();
  const { control, handleSubmit } = useForm<Valores>({
    resolver: zodResolver(esquemaDisponible),
    defaultValues: { monto: sugerido > 0 ? String(sugerido) : '' },
  });
  const guardar = useAccion(({ monto }: Valores) =>
    datos(supabase.rpc('fijar_disponible', { p_monto: Number(monto) })),
  );

  return (
    <PantallaFormulario error={guardar.error ? mensajeError(guardar.error) : undefined}>
      <Nota>
        Suma todo el dinero que tienes en este momento: efectivo, bancos, Nequi y lo que guardas para
        tus metas. No incluyas el cupo de las tarjetas de crédito ni lo que te deben.
      </Nota>
      <CampoMonto control={control} nombre="monto" etiqueta="¿Cuánto dinero tienes hoy?" />
      {deLasCuentas && (
        <Nota>Lo llenamos con el efectivo y las cuentas de tu balance general. Corrígelo si cambió.</Nota>
      )}
      <Nota>Si empiezas en cero, déjalo vacío.</Nota>
      <Nota>
        {esCorreccion
          ? 'La cuenta empieza de nuevo desde ahora. Tus movimientos no se borran, pero ya no verás con cuánto cerraste los meses anteriores.'
          : 'Lo que ya registraste no se vuelve a sumar ni a restar: la cuenta empieza desde ahora.'}
      </Nota>
      <Boton
        titulo="Guardar"
        icono="check"
        onPress={handleSubmit((valores) => guardar.mutate(valores, { onSuccess: volver }))}
        cargando={guardar.isPending || guardar.isSuccess}
      />
    </PantallaFormulario>
  );
}
