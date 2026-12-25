import { router } from 'expo-router';

import { Boton } from '@/components/boton';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { Pantalla } from '@/components/pantalla';
import { Nota, Tarjeta } from '@/components/tarjeta';
import { useMetas } from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';

export default function Metas() {
  const metas = useMetas();

  return (
    <Pantalla>
      <Boton titulo="Nueva meta" onPress={() => router.push('/nueva-meta')} />
      <Tarjeta>
        <Consulta consulta={metas}>
          {(lista) =>
            lista.length === 0 ? (
              <Nota>Aún no tienes metas de ahorro.</Nota>
            ) : (
              lista.map((meta) => {
                const ahorrado = meta.aporte_meta.reduce((suma, { monto }) => suma + monto, 0);
                return (
                  <Fila
                    key={meta.id}
                    titulo={meta.nombre}
                    detalle={`${formatoPesos(ahorrado)} de ${formatoPesos(meta.objetivo)}`}
                    valor={`${Math.floor((ahorrado / meta.objetivo) * 100)} %`}
                    onPress={() => router.push({ pathname: '/meta/[id]', params: { id: meta.id } })}
                  />
                );
              })
            )
          }
        </Consulta>
      </Tarjeta>
    </Pantalla>
  );
}
