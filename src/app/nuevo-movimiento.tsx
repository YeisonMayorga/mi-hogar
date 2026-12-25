import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm, useWatch } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { CampoFecha } from '@/components/campo-fecha';
import { CampoMonto } from '@/components/campo-monto';
import { CampoOpciones } from '@/components/opciones';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { datos, useAccion } from '@/lib/consultas';
import { mensajeError } from '@/lib/errores';
import { hoy } from '@/lib/fechas';
import { CATEGORIAS } from '@/lib/listas';
import { supabase } from '@/lib/supabase';
import type { TipoMovimiento } from '@/lib/tipos';
import { esquemaMovimiento } from '@/lib/validacion';

const TIPOS = [
  { valor: 'EGRESO', texto: 'Egreso' },
  { valor: 'INGRESO', texto: 'Ingreso' },
];

type Valores = { tipo: TipoMovimiento; categoria: string; monto: string; fecha: string };

export default function NuevoMovimiento() {
  const { control, handleSubmit, setError } = useForm<Valores>({
    resolver: zodResolver(esquemaMovimiento),
    defaultValues: { tipo: 'EGRESO', categoria: '', monto: '', fecha: hoy() },
  });
  const tipo = useWatch({ control, name: 'tipo' });
  const guardar = useAccion(({ monto, ...resto }: Valores) =>
    datos(supabase.from('movimiento').insert({ ...resto, monto: Number(monto) })),
  );

  const enviar = handleSubmit((valores) => {
    // La categoría elegida puede ser del otro tipo si cambió después
    if (!CATEGORIAS[valores.tipo].includes(valores.categoria)) {
      setError('categoria', { message: 'Elige una categoría' });
      return;
    }
    guardar.mutate(valores, { onSuccess: () => router.back() });
  });

  return (
    <PantallaFormulario error={guardar.error ? mensajeError(guardar.error) : undefined}>
      <CampoOpciones control={control} nombre="tipo" etiqueta="Tipo" opciones={TIPOS} />
      <CampoMonto control={control} nombre="monto" etiqueta="Monto" />
      <CampoOpciones
        control={control}
        nombre="categoria"
        etiqueta="Categoría"
        opciones={CATEGORIAS[tipo].map((nombre) => ({ valor: nombre, texto: nombre }))}
      />
      <CampoFecha control={control} nombre="fecha" etiqueta="Fecha" />
      <Boton titulo="Guardar" onPress={enviar} cargando={guardar.isPending} />
    </PantallaFormulario>
  );
}
