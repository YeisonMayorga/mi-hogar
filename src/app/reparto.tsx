import { useState } from 'react';
import { TextInput } from 'react-native';

import { Boton } from '@/components/boton';
import { Campo, estilosEntrada } from '@/components/campo';
import { Opciones } from '@/components/opciones';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { Nota } from '@/components/tarjeta';
import { errorDeReparto } from '@/lib/calculos';
import { datos, useAccion, useHogar, usePerfiles, type DatosHogar } from '@/lib/consultas';
import { aDecimal, conMiles } from '@/lib/dinero';
import { ErrorApp, mensajeError } from '@/lib/errores';
import { comoOpciones, NOMBRE_REPARTO } from '@/lib/listas';
import { supabase } from '@/lib/supabase';
import type { TipoReparto } from '@/lib/tipos';
import { useVolver } from '@/lib/volver';

export default function Reparto() {
  const { data } = useHogar();
  return data ? <FormularioReparto {...data} /> : null;
}

const aTexto = (valor: number | null) => (valor === null ? '' : String(valor));

function FormularioReparto({ hogar, miembros }: DatosHogar) {
  const volver = useVolver();
  const { nombreDe } = usePerfiles();
  const [tipo, setTipo] = useState<TipoReparto>(hogar.tipo_reparto);
  const [porcentajes, setPorcentajes] = useState<Record<string, string>>(() =>
    Object.fromEntries(miembros.map((m) => [m.id, aTexto(m.porcentaje).replace('.', ',')])),
  );
  const [ingresos, setIngresos] = useState<Record<string, string>>(() =>
    Object.fromEntries(miembros.map((m) => [m.id, aTexto(m.ingreso_reparto)])),
  );

  const guardar = useAccion(async () => {
    const nuevos = miembros.map((m) => {
      const porcentaje = porcentajes[m.id] ?? '';
      const ingreso = ingresos[m.id] ?? '';
      return {
        id: m.id,
        porcentaje: /^\d{1,3}([.,]\d{1,2})?$/.test(porcentaje) ? aDecimal(porcentaje) : null,
        ingreso_reparto: ingreso ? Number(ingreso) : null,
      };
    });
    const error = errorDeReparto(tipo, nuevos);
    if (error) throw new ErrorApp(error);

    if (tipo !== 'IGUAL') {
      await Promise.all(
        nuevos.map(({ id, porcentaje, ingreso_reparto }) =>
          datos(
            supabase
              .from('miembro')
              .update(tipo === 'PORCENTAJE' ? { porcentaje } : { ingreso_reparto })
              .eq('id', id),
          ),
        ),
      );
    }
    await datos(supabase.from('hogar').update({ tipo_reparto: tipo }).eq('id', hogar.id));
  });

  return (
    <PantallaFormulario error={guardar.error ? mensajeError(guardar.error) : undefined}>
      <Opciones opciones={comoOpciones(NOMBRE_REPARTO)} valor={tipo} onCambio={setTipo} />
      <Nota>El cambio se aplica a los gastos nuevos. Los anteriores no se modifican.</Nota>
      {tipo === 'PORCENTAJE' &&
        miembros.map((m) => (
          <Campo key={m.id} etiqueta={`Porcentaje: ${nombreDe(m.perfil_id)}`}>
            <TextInput
              accessibilityLabel={`Porcentaje: ${nombreDe(m.perfil_id)}`}
              keyboardType="decimal-pad"
              maxLength={6}
              value={porcentajes[m.id] ?? ''}
              onChangeText={(texto) => setPorcentajes((previo) => ({ ...previo, [m.id]: texto }))}
              style={estilosEntrada.entrada}
            />
          </Campo>
        ))}
      {tipo === 'PROPORCIONAL' && (
        <>
          <Nota>Todos los miembros del hogar pueden ver estos ingresos.</Nota>
          {miembros.map((m) => (
            <Campo key={m.id} etiqueta={`Ingreso: ${nombreDe(m.perfil_id)}`}>
              <TextInput
                accessibilityLabel={`Ingreso: ${nombreDe(m.perfil_id)}`}
                keyboardType="number-pad"
                value={ingresos[m.id] ? `$ ${conMiles(ingresos[m.id])}` : ''}
                onChangeText={(texto) =>
                  setIngresos((previo) => ({
                    ...previo,
                    [m.id]: texto.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 12),
                  }))
                }
                style={estilosEntrada.entrada}
              />
            </Campo>
          ))}
        </>
      )}
      <Boton
        titulo="Guardar reparto"
        onPress={() => guardar.mutate(undefined, { onSuccess: volver })}
        cargando={guardar.isPending || guardar.isSuccess}
      />
    </PantallaFormulario>
  );
}
