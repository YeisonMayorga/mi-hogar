import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { CampoFecha } from '@/components/campo-fecha';
import { CampoMonto } from '@/components/campo-monto';
import { CampoOpciones } from '@/components/opciones';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { datos, useAccion } from '@/lib/consultas';
import { mensajeError } from '@/lib/errores';
import { hoy } from '@/lib/fechas';
import { iconoDeCategoria } from '@/lib/iconos';
import { CATEGORIAS } from '@/lib/listas';
import { supabase } from '@/lib/supabase';
import type { TipoMovimiento } from '@/lib/tipos';
import { esquemaMovimiento } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

const TIPOS = [
  { valor: 'EGRESO', texto: 'Egreso' },
  { valor: 'INGRESO', texto: 'Ingreso' },
];

type Valores = { tipo: TipoMovimiento; categoria: string; monto: string; fecha: string };

export default function NuevoMovimiento() {
  const volver = useVolver();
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
    guardar.mutate(valores, { onSuccess: volver });
  });

  return (
    <PantallaFormulario error={guardar.error ? mensajeError(guardar.error) : undefined}>
      <CampoOpciones control={control} nombre="tipo" etiqueta="Tipo" opciones={TIPOS} segmentado />
      <CampoMonto control={control} nombre="monto" etiqueta="Monto" />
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
      <CampoFecha control={control} nombre="fecha" etiqueta="Fecha" />
      <Boton
        titulo="Guardar"
        icono="check"
        onPress={enviar}
        cargando={guardar.isPending || guardar.isSuccess}
      />
    </PantallaFormulario>
  );
}
