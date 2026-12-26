import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useForm, useWatch } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { CampoFecha } from '@/components/campo-fecha';
import { CampoTexto } from '@/components/campo-texto';
import { Consulta } from '@/components/consulta';
import { Pantalla } from '@/components/pantalla';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { Dato, Nota, Tarjeta } from '@/components/tarjeta';
import { consumoEntre } from '@/lib/calculos';
import { datos, useAccion, useCortes, useLecturas } from '@/lib/consultas';
import { aDecimal, formatoDecimal, formatoPesos } from '@/lib/dinero';
import { ErrorApp, mensajeError } from '@/lib/errores';
import { formatoFecha, hoy } from '@/lib/fechas';
import { supabase } from '@/lib/supabase';
import type { Corte, Lectura } from '@/lib/tipos';
import { esquemaCorte } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

export default function NuevoCorte() {
  const { contadorId } = useLocalSearchParams<{ contadorId: string }>();
  const lecturas = useLecturas(contadorId);
  const cortes = useCortes(contadorId);

  if (lecturas.data && cortes.data) {
    return (
      <FormularioCorte contadorId={contadorId} lecturas={lecturas.data} cortes={cortes.data} />
    );
  }
  return (
    <Pantalla>
      <Consulta consulta={lecturas}>
        {() => <Consulta consulta={cortes}>{() => null}</Consulta>}
      </Consulta>
    </Pantalla>
  );
}

type Valores = { fecha: string; valorKwh: string };

function FormularioCorte({
  contadorId,
  lecturas,
  cortes,
}: {
  contadorId: string;
  lecturas: Lectura[];
  cortes: Corte[];
}) {
  const volver = useVolver();
  const { control, handleSubmit } = useForm<Valores>({
    resolver: zodResolver(esquemaCorte),
    defaultValues: { fecha: hoy(), valorKwh: '' },
  });
  const [fecha, valorKwh] = useWatch({ control, name: ['fecha', 'valorKwh'] });

  const periodoHasta = (dia: string) =>
    consumoEntre(lecturas, cortes.find((corte) => corte.fecha < dia)?.fecha, dia);
  const periodo = periodoHasta(fecha);
  const valor = aDecimal(valorKwh);

  const guardar = useAccion(async (valores: Valores) => {
    if (cortes.some((corte) => corte.fecha === valores.fecha)) {
      throw new ErrorApp('Ya hay un corte en esa fecha. Bórralo primero si quieres corregirlo.');
    }
    if (!periodoHasta(valores.fecha)?.consumo) {
      throw new ErrorApp('No hay consumo para ese corte. Registra primero la lectura.');
    }
    await datos(
      supabase.from('corte_energia').insert({
        contador_id: contadorId,
        fecha: valores.fecha,
        valor_kwh: aDecimal(valores.valorKwh),
      }),
    );
  });

  return (
    <PantallaFormulario error={guardar.error ? mensajeError(guardar.error) : undefined}>
      <CampoFecha control={control} nombre="fecha" etiqueta="Fecha de corte" maxima={new Date()} />
      <CampoTexto
        control={control}
        nombre="valorKwh"
        etiqueta="Valor del kWh de este mes"
        keyboardType="decimal-pad"
        placeholder="Por ejemplo 850,50"
      />
      <Tarjeta titulo="Así queda el corte" icono="calculate">
        {periodo ? (
          <>
            <Dato
              etiqueta={`Lectura del ${formatoFecha(periodo.inicial.fecha)}`}
              valor={formatoDecimal(periodo.inicial.valor)}
            />
            <Dato
              etiqueta={`Lectura del ${formatoFecha(periodo.final.fecha)}`}
              valor={formatoDecimal(periodo.final.valor)}
            />
            <Dato etiqueta="Consumo" valor={`${formatoDecimal(periodo.consumo)} kWh`} />
            {valor > 0 && (
              <Dato etiqueta="Total a pagar" valor={formatoPesos(periodo.consumo * valor)} />
            )}
            {periodo.final.fecha !== fecha && (
              <Nota>
                No hay lectura del {formatoFecha(fecha)}. Se usa la última anterior, del{' '}
                {formatoFecha(periodo.final.fecha)}.
              </Nota>
            )}
          </>
        ) : (
          <Nota>No hay lecturas hasta esa fecha.</Nota>
        )}
      </Tarjeta>
      <Boton
        titulo="Guardar corte"
        icono="check"
        onPress={handleSubmit((valores) => guardar.mutate(valores, { onSuccess: volver }))}
        cargando={guardar.isPending || guardar.isSuccess}
      />
    </PantallaFormulario>
  );
}
