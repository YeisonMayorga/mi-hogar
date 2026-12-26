import { router } from 'expo-router';

import { Boton } from '@/components/boton';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { BarraAvance } from '@/components/graficas';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta, Vacio } from '@/components/tarjeta';
import { useMetas } from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';

export default function Metas() {
  const metas = useMetas();

  return (
    <Pantalla>
      <Boton titulo="Nueva meta" icono="add" onPress={() => router.push('/nueva-meta')} />
      <Tarjeta titulo="Tus metas" icono="flag">
        <Consulta consulta={metas}>
          {(lista) =>
            lista.length === 0 ? (
              <Vacio icono="savings">Aún no tienes metas de ahorro.</Vacio>
            ) : (
              lista.map((meta) => {
                const ahorrado = meta.aporte_meta.reduce((suma, { monto }) => suma + monto, 0);
                return (
                  <Fila
                    key={meta.id}
                    icono="savings"
                    titulo={meta.nombre}
                    detalle={`${formatoPesos(ahorrado)} de ${formatoPesos(meta.objetivo)}`}
                    valor={`${Math.floor((ahorrado / meta.objetivo) * 100)} %`}
                    onPress={() => router.push({ pathname: '/meta/[id]', params: { id: meta.id } })}
                  >
                    <BarraAvance proporcion={ahorrado / meta.objetivo} />
                  </Fila>
                );
              })
            )
          }
        </Consulta>
      </Tarjeta>
    </Pantalla>
  );
}
