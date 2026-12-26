import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useForm, useWatch } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { CampoAporte } from '@/components/campo-aporte';
import { CampoFecha } from '@/components/campo-fecha';
import { CampoMonto } from '@/components/campo-monto';
import { CampoOpciones } from '@/components/opciones';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { Dato, Nota, Tarjeta } from '@/components/tarjeta';
import { datos, useAccion, useFijos, useHogar, usePerfiles, useUsuarioId } from '@/lib/consultas';
import { mensajeError } from '@/lib/errores';
import { deFechaIso, hoy, nombreMes } from '@/lib/fechas';
import { NOMBRE_REPARTO } from '@/lib/listas';
import { supabase } from '@/lib/supabase';
import type { Fijo, Hogar, Miembro } from '@/lib/tipos';
import { esquemaPagoFijo } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

export default function PagarFijo() {
  const { id, mes } = useLocalSearchParams<{ id: string; mes: string }>();
  const { data: datosHogar } = useHogar();
  const fijo = useFijos().data?.find((f) => f.id === id);
  return fijo && datosHogar ? <FormularioPago fijo={fijo} mes={mes} {...datosHogar} /> : null;
}

type Valores = { monto: string; aporte: 'UNO' | 'TODOS'; pagadoPor: string; fecha: string };
type Props = { fijo: Fijo; mes: string; hogar: Hogar; miembros: Miembro[] };

function FormularioPago({ fijo, mes, hogar, miembros }: Props) {
  const volver = useVolver();
  const usuarioId = useUsuarioId();
  const { nombreDe } = usePerfiles();
  const esIngreso = fijo.tipo === 'INGRESO';
  const { control, handleSubmit } = useForm<Valores>({
    resolver: zodResolver(esquemaPagoFijo),
    defaultValues: {
      monto: String(fijo.monto),
      aporte: 'UNO',
      pagadoPor: miembros.find((m) => m.perfil_id === usuarioId)?.id ?? '',
      fecha: hoy(),
    },
  });
  const saldado = useWatch({ control, name: 'aporte' }) === 'TODOS';
  const pagar = useAccion(({ monto, aporte, pagadoPor, fecha }: Valores) =>
    datos(
      supabase.rpc('pagar_gasto_fijo', {
        p_fijo: fijo.id,
        p_mes: mes,
        p_monto: Number(monto),
        p_fecha: fecha,
        p_pagado_por: fijo.hogar_id ? pagadoPor : null,
        p_saldado: aporte === 'TODOS',
      }),
    ),
  );

  return (
    <PantallaFormulario error={pagar.error ? mensajeError(pagar.error) : undefined}>
      <Tarjeta titulo={fijo.nombre} icono="event">
        <Dato etiqueta="Mes" valor={nombreMes(deFechaIso(mes))} />
      </Tarjeta>
      <CampoMonto control={control} nombre="monto" etiqueta={esIngreso ? 'Valor recibido' : 'Valor pagado'} />
      {fijo.hogar_id && miembros.length > 1 && <CampoAporte control={control} nombre="aporte" />}
      {fijo.hogar_id && !saldado && (
        <CampoOpciones
          control={control}
          nombre="pagadoPor"
          etiqueta="¿Quién pagó?"
          opciones={miembros.map((m) => ({ valor: m.id, texto: nombreDe(m.perfil_id) }))}
        />
      )}
      <CampoFecha
        control={control}
        nombre="fecha"
        etiqueta={esIngreso ? '¿Cuándo llegó?' : 'Fecha de pago'}
      />
      <Nota>
        {fijo.hogar_id
          ? `Reparto: ${NOMBRE_REPARTO[hogar.tipo_reparto].toLowerCase()}. La parte de cada uno aparece en sus finanzas.`
          : `Se registra como ${esIngreso ? 'ingreso' : 'egreso'} en tus finanzas.`}
      </Nota>
      {saldado && <Nota>Queda pagado: nadie le debe nada a nadie.</Nota>}
      <Boton
        titulo={esIngreso ? 'Recibido' : 'Pagado'}
        icono="check"
        onPress={handleSubmit((valores) => pagar.mutate(valores, { onSuccess: volver }))}
        cargando={pagar.isPending || pagar.isSuccess}
      />
    </PantallaFormulario>
  );
}
