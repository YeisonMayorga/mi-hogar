import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useForm } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { CampoMonto } from '@/components/campo-monto';
import { CampoTexto } from '@/components/campo-texto';
import { confirmar } from '@/components/confirmar';
import { CampoOpciones } from '@/components/opciones';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { Nota } from '@/components/tarjeta';
import { borrar, datos, useAccion, useFijos, useHogar } from '@/lib/consultas';
import { mensajeError } from '@/lib/errores';
import { aFechaIso, nombreMes } from '@/lib/fechas';
import { iconoDeCategoria } from '@/lib/iconos';
import { CATEGORIAS } from '@/lib/listas';
import { pedirPermisoDeAvisos } from '@/lib/notificaciones';
import { supabase } from '@/lib/supabase';
import type { Ambito, Fijo, TipoMovimiento } from '@/lib/tipos';
import { esquemaFijo } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

export default function PantallaFijo() {
  const { id, ambito } = useLocalSearchParams<{ id?: string; ambito?: Ambito }>();
  const { data: datosHogar } = useHogar();
  const fijo = useFijos().data?.find((f) => f.id === id);

  if (!datosHogar || (id && !fijo)) return null;
  const hogarId = fijo ? fijo.hogar_id : ambito === 'HOGAR' ? datosHogar.hogar.id : null;
  const tipo = fijo?.tipo ?? (ambito === 'INGRESO' ? 'INGRESO' : 'EGRESO');
  return <FormularioFijo fijo={fijo} hogarId={hogarId} tipo={tipo} />;
}

type Valores = { nombre: string; categoria: string; monto: string; dia: string; desde: string };

type Props = { fijo?: Fijo; hogarId: string | null; tipo: TipoMovimiento };

function FormularioFijo({ fijo, hogarId, tipo }: Props) {
  const esIngreso = tipo === 'INGRESO';
  const volver = useVolver();
  const ahora = new Date();
  const meses = [0, 1].map((i) => new Date(ahora.getFullYear(), ahora.getMonth() + i, 1));
  const { control, handleSubmit, setError } = useForm<Valores>({
    resolver: zodResolver(esquemaFijo),
    defaultValues: {
      nombre: fijo?.nombre ?? '',
      categoria: fijo?.categoria ?? '',
      monto: fijo ? String(fijo.monto) : '',
      dia: fijo ? String(fijo.dia) : '',
      desde: fijo?.desde ?? aFechaIso(meses[0]),
    },
  });
  const guardar = useAccion(async ({ nombre, categoria, monto, dia, desde }: Valores) => {
    const fila = {
      nombre,
      categoria: hogarId ? null : categoria,
      monto: Number(monto),
      dia: Number(dia),
    };
    await datos(
      fijo
        ? supabase.from('gasto_fijo').update(fila).eq('id', fijo.id)
        : supabase.from('gasto_fijo').insert({ ...fila, tipo, hogar_id: hogarId, desde }),
    );
    await pedirPermisoDeAvisos().catch(() => false);
  });
  const eliminar = useAccion((id: string) =>
    borrar('gasto_fijo', id, 'Este registro fijo ya no existe.'),
  );

  const enviar = handleSubmit((valores) => {
    if (!hogarId && !valores.categoria) {
      setError('categoria', { message: 'Elige una categoría' });
      return;
    }
    guardar.mutate(valores, { onSuccess: volver });
  });

  return (
    <PantallaFormulario error={guardar.error ? mensajeError(guardar.error) : undefined}>
      <Nota>
        {esIngreso ? 'Ingreso fijo.' : hogarId ? 'Gasto fijo del hogar.' : 'Gasto fijo personal.'}
      </Nota>
      <CampoTexto
        control={control}
        nombre="nombre"
        etiqueta={
          esIngreso ? '¿Qué recibes? Por ejemplo, salario' : '¿Qué se paga? Por ejemplo, arriendo'
        }
        autoCapitalize="sentences"
      />
      <CampoMonto control={control} nombre="monto" etiqueta="Valor de cada mes" />
      <CampoTexto
        control={control}
        nombre="dia"
        etiqueta={esIngreso ? 'Día en que llega (1 a 31)' : 'Día de pago (1 a 31)'}
        keyboardType="number-pad"
        maxLength={2}
      />
      {!hogarId && (
        <CampoOpciones
          control={control}
          nombre="categoria"
          etiqueta="Categoría"
          opciones={CATEGORIAS[tipo].map((nombre) => ({
            valor: nombre,
            texto: nombre,
            icono: iconoDeCategoria(nombre),
          }))}
        />
      )}
      {!fijo && (
        <CampoOpciones
          control={control}
          nombre="desde"
          etiqueta={esIngreso ? 'Primer mes por recibir' : 'Primer mes por pagar'}
          opciones={meses.map((mes) => ({ valor: aFechaIso(mes), texto: nombreMes(mes) }))}
        />
      )}
      <Nota>
        Si el valor cambia algún mes, lo puedes corregir al {esIngreso ? 'recibirlo' : 'pagarlo'}.
      </Nota>
      <Boton
        titulo="Guardar"
        icono="check"
        onPress={enviar}
        cargando={guardar.isPending || guardar.isSuccess}
      />
      {fijo && (
        <BotonTexto
          titulo={esIngreso ? 'Borrar ingreso fijo' : 'Borrar gasto fijo'}
          icono="delete-outline"
          peligro
          onPress={() =>
            confirmar(
              esIngreso ? '¿Borrar el ingreso fijo?' : '¿Borrar el gasto fijo?',
              'No volverá a aparecer. Lo que ya registraste no se borra.',
              'Borrar',
              async () => {
                await eliminar.mutateAsync(fijo.id);
                volver();
              },
            )
          }
        />
      )}
    </PantallaFormulario>
  );
}
