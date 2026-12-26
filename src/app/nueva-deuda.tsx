import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { CampoFecha } from '@/components/campo-fecha';
import { CampoMonto } from '@/components/campo-monto';
import { CampoTexto } from '@/components/campo-texto';
import { CampoOpciones } from '@/components/opciones';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { Nota } from '@/components/tarjeta';
import { planDeCuotas } from '@/lib/calculos';
import {
  datos,
  useAccion,
  useHogar,
  usePerfiles,
  useUsuarioId,
  type DatosHogar,
} from '@/lib/consultas';
import { mensajeError } from '@/lib/errores';
import { aFechaIso, aLasNueve, deFechaIso, hoy, sumarMeses } from '@/lib/fechas';
import { pedirPermisoDeAvisos } from '@/lib/notificaciones';
import { supabase } from '@/lib/supabase';
import type { Cuota } from '@/lib/tipos';
import { esquemaDeuda } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

const DIRECCIONES = [
  { valor: 'DEBO', texto: 'Yo debo' },
  { valor: 'ME_DEBEN', texto: 'Me deben' },
];
const SI_NO = [
  { valor: 'SI', texto: 'Sí' },
  { valor: 'NO', texto: 'No' },
];
const OTRA = 'OTRA';

type Valores = {
  direccion: 'DEBO' | 'ME_DEBEN';
  persona: string;
  nombreExterno: string;
  concepto: string;
  monto: string;
  conDinero: 'SI' | 'NO';
  fecha: string;
  cuotas: string;
  primeraCuota: string;
  recordar: 'SI' | 'NO';
};

export default function NuevaDeuda() {
  const { data } = useHogar();
  return data ? <FormularioDeuda {...data} /> : null;
}

function FormularioDeuda({ hogar, miembros }: DatosHogar) {
  const volver = useVolver();
  const usuarioId = useUsuarioId();
  const { nombreDe } = usePerfiles();
  const { control, handleSubmit } = useForm<Valores>({
    resolver: zodResolver(esquemaDeuda),
    defaultValues: {
      direccion: 'DEBO',
      persona: OTRA,
      nombreExterno: '',
      concepto: '',
      monto: '',
      conDinero: 'SI',
      fecha: hoy(),
      cuotas: '',
      primeraCuota: aFechaIso(sumarMeses(new Date(), 1)),
      recordar: 'SI',
    },
  });
  const debo = useWatch({ control, name: 'direccion' }) === 'DEBO';
  const persona = useWatch({ control, name: 'persona' });
  const conCuotas = Number(useWatch({ control, name: 'cuotas' })) > 0;

  const guardar = useAccion(async (valores: Valores) => {
    const externa = valores.persona === OTRA;
    const otro = externa ? null : valores.persona;
    const debo = valores.direccion === 'DEBO';
    const total = Number(valores.monto);
    const cantidad = Number(valores.cuotas);

    const deuda = await datos<{ id: string }>(
      supabase
        .from('deuda')
        .insert({
          hogar_id: externa ? null : hogar.id,
          acreedor_id: debo ? otro : usuarioId,
          deudor_id: debo ? usuarioId : otro,
          nombre_externo: externa ? valores.nombreExterno : null,
          concepto: valores.concepto,
          monto_total: total,
          con_dinero: valores.conDinero === 'SI',
          fecha: valores.fecha,
        })
        .select('id')
        .single(),
    );
    if (cantidad === 0) return;

    try {
      const cuotas = await datos<Cuota[]>(
        supabase
          .from('cuota')
          .insert(
            planDeCuotas(total, cantidad, deFechaIso(valores.primeraCuota)).map((cuota) => ({
              ...cuota,
              deuda_id: deuda.id,
            })),
          )
          .select('*'),
      );
      if (valores.recordar === 'SI') {
        await datos(
          supabase.from('recordatorio').insert(
            cuotas.map((cuota) => ({
              cuota_id: cuota.id,
              titulo: `${valores.concepto}: cuota ${cuota.numero} de ${cantidad}`,
              proxima_fecha: aLasNueve(cuota.vence).toISOString(),
              dias_anticipacion: 1,
            })),
          ),
        );
      }
    } catch (error) {
      // Sin el plan completo no se guarda nada, para no dejar la deuda a medias
      await supabase.from('deuda').delete().eq('id', deuda.id);
      throw error;
    }
    if (valores.recordar === 'SI') await pedirPermisoDeAvisos().catch(() => false);
  });

  const personas = [
    ...miembros
      .filter((m) => m.perfil_id !== usuarioId)
      .map((m) => ({ valor: m.perfil_id, texto: nombreDe(m.perfil_id) })),
    { valor: OTRA, texto: 'Otra persona o banco' },
  ];

  return (
    <PantallaFormulario error={guardar.error ? mensajeError(guardar.error) : undefined}>
      <CampoOpciones
        control={control}
        nombre="direccion"
        etiqueta="¿Quién debe?"
        opciones={DIRECCIONES}
        segmentado
      />
      <CampoOpciones
        control={control}
        nombre="persona"
        etiqueta="¿Con quién?"
        opciones={personas}
      />
      {persona === OTRA && (
        <CampoTexto control={control} nombre="nombreExterno" etiqueta="Nombre" />
      )}
      <CampoTexto control={control} nombre="concepto" etiqueta="Concepto" />
      <CampoMonto control={control} nombre="monto" etiqueta="Monto total" />
      <CampoOpciones
        control={control}
        nombre="conDinero"
        etiqueta={debo ? '¿Te entregaron ese dinero?' : '¿Entregaste ese dinero?'}
        opciones={SI_NO}
        segmentado
      />
      <Nota>
        {debo
          ? 'Elige No si compraste a crédito o si ya tenías la deuda: tu disponible bajará solo con cada abono. No registres esa compra también como egreso.'
          : 'Elige No si ya te lo debían o si no salió de tu dinero.'}
      </Nota>
      <CampoFecha control={control} nombre="fecha" etiqueta="Fecha" />
      <CampoTexto
        control={control}
        nombre="cuotas"
        etiqueta="Cuotas mensuales (opcional)"
        keyboardType="number-pad"
        maxLength={2}
      />
      {conCuotas && (
        <>
          <CampoFecha
            control={control}
            nombre="primeraCuota"
            etiqueta="Fecha de la primera cuota"
          />
          <CampoOpciones
            control={control}
            nombre="recordar"
            etiqueta="¿Recordarme cada cuota un día antes?"
            opciones={SI_NO}
            segmentado
          />
        </>
      )}
      <Boton
        titulo="Guardar"
        icono="check"
        onPress={handleSubmit((valores) => guardar.mutate(valores, { onSuccess: volver }))}
        cargando={guardar.isPending || guardar.isSuccess}
      />
    </PantallaFormulario>
  );
}
