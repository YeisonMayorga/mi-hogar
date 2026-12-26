import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useForm } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { CampoFecha } from '@/components/campo-fecha';
import { CampoMonto } from '@/components/campo-monto';
import { CampoTexto } from '@/components/campo-texto';
import { CampoOpciones } from '@/components/opciones';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { Nota } from '@/components/tarjeta';
import {
  datos,
  useAccion,
  useHogar,
  usePerfiles,
  useUsuarioId,
  type DatosHogar,
} from '@/lib/consultas';
import { mensajeError } from '@/lib/errores';
import { hoy } from '@/lib/fechas';
import { NOMBRE_REPARTO } from '@/lib/listas';
import { supabase } from '@/lib/supabase';
import { esquemaGasto } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

export default function NuevoGasto() {
  const { data } = useHogar();
  return data ? <FormularioGasto {...data} /> : null;
}

type Valores = { descripcion: string; monto: string; pagadoPor: string; fecha: string };

function FormularioGasto({ hogar, miembros }: DatosHogar) {
  const volver = useVolver();
  const usuarioId = useUsuarioId();
  // Llega escrita desde la lista de compras
  const { descripcion = '' } = useLocalSearchParams<{ descripcion?: string }>();
  const { nombreDe } = usePerfiles();
  const { control, handleSubmit } = useForm<Valores>({
    resolver: zodResolver(esquemaGasto),
    defaultValues: {
      descripcion,
      monto: '',
      pagadoPor: miembros.find((m) => m.perfil_id === usuarioId)?.id ?? '',
      fecha: hoy(),
    },
  });
  const guardar = useAccion(({ descripcion, monto, pagadoPor, fecha }: Valores) =>
    datos(
      supabase.rpc('registrar_gasto', {
        p_hogar: hogar.id,
        p_descripcion: descripcion,
        p_monto: Number(monto),
        p_pagado_por: pagadoPor,
        p_fecha: fecha,
      }),
    ),
  );

  return (
    <PantallaFormulario error={guardar.error ? mensajeError(guardar.error) : undefined}>
      <CampoTexto control={control} nombre="descripcion" etiqueta="¿En qué se gastó?" />
      <CampoMonto control={control} nombre="monto" etiqueta="Monto total" />
      <CampoOpciones
        control={control}
        nombre="pagadoPor"
        etiqueta="¿Quién pagó?"
        opciones={miembros.map((m) => ({ valor: m.id, texto: nombreDe(m.perfil_id) }))}
      />
      <CampoFecha control={control} nombre="fecha" etiqueta="Fecha" />
      <Nota>Reparto: {NOMBRE_REPARTO[hogar.tipo_reparto].toLowerCase()}. La parte de cada uno aparece en sus finanzas.</Nota>
      <Boton
        titulo="Guardar"
        icono="check"
        onPress={handleSubmit((valores) => guardar.mutate(valores, { onSuccess: volver }))}
        cargando={guardar.isPending || guardar.isSuccess}
      />
    </PantallaFormulario>
  );
}
