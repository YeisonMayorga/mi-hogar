import { router } from 'expo-router';
import { useState } from 'react';
import { Share } from 'react-native';

import { AvisosDesactivados } from '@/components/avisos-desactivados';
import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { confirmar } from '@/components/confirmar';
import { Consulta } from '@/components/consulta';
import { Encabezado, Indicador } from '@/components/encabezado';
import { Fila } from '@/components/fila';
import { Columnas } from '@/components/graficas';
import { Opciones } from '@/components/opciones';
import { Pantalla } from '@/components/pantalla';
import { Nota, Tarjeta, Vacio } from '@/components/tarjeta';
import { consumoEntre } from '@/lib/calculos';
import {
  borrar,
  useAccion,
  useContadores,
  useCortes,
  useHogar,
  useLecturas,
} from '@/lib/consultas';
import { formatoDecimal, formatoPesos } from '@/lib/dinero';
import { formatoFecha, hoy } from '@/lib/fechas';
import type { Contador, Corte, Lectura } from '@/lib/tipos';
import { useVolver } from '@/lib/volver';

const COLUMNAS_VISIBLES = 14;
const LECTURAS_VISIBLES = 31;

const kwh = (valor: number) => `${formatoDecimal(valor)} kWh`;

function detalleDe({ valor, dias }: Lectura) {
  const lectura = `Lectura: ${formatoDecimal(valor)}`;
  if (dias === null) return `${lectura}\nPrimera lectura`;
  return dias > 1 ? `${lectura}\nConsumo de ${dias} días` : lectura;
}

// Por día, para comparar lecturas que cubren distinta cantidad de días
function consumoDiario(historial: Lectura[]) {
  return historial
    .filter((lectura) => lectura.consumo_kwh !== null && lectura.dias)
    .slice(0, COLUMNAS_VISIBLES)
    .reverse()
    .map(({ id, fecha, dias, consumo_kwh }) => {
      const valor = (consumo_kwh ?? 0) / (dias ?? 1);
      return { id, valor, etiqueta: `${kwh(valor)} por día`, detalle: formatoFecha(fecha) };
    });
}

export default function Energia() {
  const volver = useVolver();
  const { data: datosHogar } = useHogar();
  const contadores = useContadores(datosHogar?.hogar.id);
  const [elegido, setElegido] = useState('');
  const contador = contadores.data?.find((c) => c.id === elegido) ?? contadores.data?.[0];
  const lecturas = useLecturas(contador?.id);
  const cortes = useCortes(contador?.id);

  const ultimo = cortes.data?.[0];
  const listo = lecturas.data && cortes.data;
  const consumo = listo && (consumoEntre(lecturas.data, ultimo?.fecha, hoy())?.consumo ?? 0);
  // El mes abierto se estima con el valor del último corte
  const valorKwh = ultimo?.valor_kwh ?? contador?.valor_kwh ?? 0;
  const sinContador = contadores.data?.length === 0;

  return (
    <Pantalla
      sinPestanas
      encabezado={
        <Encabezado
          titulo="Energía"
          onVolver={volver}
          subtitulo={contador?.nombre}
          etiqueta={
            ultimo
              ? `Consumo desde el corte del ${formatoFecha(ultimo.fecha)}`
              : 'Consumo desde la primera lectura'
          }
          valor={sinContador ? 0 : consumo}
          formato={kwh}
        >
          {contador && (
            <>
              <Indicador
                icono="payments"
                etiqueta="Costo estimado"
                valor={consumo === undefined ? undefined : formatoPesos(consumo * valorKwh)}
              />
              <Indicador
                icono="bolt"
                etiqueta="Valor del kWh"
                valor={cortes.data && `$ ${formatoDecimal(valorKwh)}`}
              />
            </>
          )}
        </Encabezado>
      }
    >
      <Consulta consulta={contadores}>
        {(lista) => (
          <>
            {lista.length > 1 && (
              <Opciones
                opciones={lista.map(({ id, nombre }) => ({ valor: id, texto: nombre }))}
                valor={contador?.id ?? ''}
                onCambio={setElegido}
              />
            )}
            {contador ? (
              <>
                <Boton
                  titulo="Registrar lectura"
                  icono="add"
                  onPress={() =>
                    router.push({ pathname: '/nueva-lectura', params: { contadorId: contador.id } })
                  }
                />
                <BotonTexto
                  titulo="Hacer corte del mes"
                  icono="event-available"
                  onPress={() =>
                    router.push({ pathname: '/nuevo-corte', params: { contadorId: contador.id } })
                  }
                />
                <AvisosDesactivados texto="Da permiso para recordarte la lectura todos los días a las 7:00 p. m." />
                <Consulta consulta={lecturas}>
                  {(historial) => (
                    <Lecturas key={contador.id} historial={historial} ultimoCorte={ultimo?.fecha} />
                  )}
                </Consulta>
                <Tarjeta titulo="Cortes" icono="receipt-long" orden={2}>
                  <Consulta consulta={cortes}>
                    {(listaCortes) => <Cortes contador={contador} cortes={listaCortes} />}
                  </Consulta>
                </Tarjeta>
                <BotonTexto
                  titulo="Editar contador"
                  icono="edit"
                  plano
                  onPress={() =>
                    router.push({ pathname: '/contador', params: { id: contador.id } })
                  }
                />
              </>
            ) : (
              <>
                <Tarjeta titulo="Control de energía">
                  <Vacio icono="bolt">
                    Agrega tu contador para registrar las lecturas y ver el consumo.
                  </Vacio>
                </Tarjeta>
                <Boton
                  titulo="Agregar contador"
                  icono="add"
                  onPress={() => router.push('/contador')}
                />
              </>
            )}
          </>
        )}
      </Consulta>
    </Pantalla>
  );
}

function Lecturas({ historial, ultimoCorte }: { historial: Lectura[]; ultimoCorte?: string }) {
  const [verTodas, setVerTodas] = useState(false);
  const eliminar = useAccion((id: string) => borrar('lectura', id, 'Esta lectura ya no existe.'));
  const columnas = consumoDiario(historial);
  const visibles = verTodas ? historial : historial.slice(0, LECTURAS_VISIBLES);

  return (
    <>
      {columnas.length > 0 && (
        <Tarjeta titulo="Consumo diario" icono="bar-chart">
          <Columnas datos={columnas} />
          {columnas.length > 1 && <Nota>Toca una barra para ver su fecha y consumo.</Nota>}
        </Tarjeta>
      )}
      <Tarjeta titulo="Lecturas" icono="history" orden={1}>
        {historial.length === 0 && <Vacio icono="speed">Aún no hay lecturas.</Vacio>}
        {visibles.map((lectura) => (
          <Fila
            key={lectura.id}
            icono="speed"
            titulo={formatoFecha(lectura.fecha)}
            detalle={detalleDe(lectura)}
            valor={lectura.consumo_kwh === null ? undefined : kwh(lectura.consumo_kwh)}
            onBorrar={() =>
              confirmar(
                '¿Borrar la lectura?',
                ultimoCorte && lectura.fecha <= ultimoCorte
                  ? `${formatoFecha(lectura.fecha)}. Puede cambiar el total de un corte ya hecho.`
                  : formatoFecha(lectura.fecha),
                'Borrar',
                () => eliminar.mutateAsync(lectura.id),
              )
            }
          />
        ))}
        {historial.length > LECTURAS_VISIBLES && (
          <BotonTexto
            titulo={verTodas ? 'Ver menos' : `Ver las ${historial.length} lecturas`}
            onPress={() => setVerTodas((previo) => !previo)}
          />
        )}
      </Tarjeta>
    </>
  );
}

function Cortes({ contador, cortes }: { contador: Contador; cortes: Corte[] }) {
  const eliminar = useAccion((id: string) =>
    borrar('corte_energia', id, 'Este corte ya no existe.'),
  );

  if (cortes.length === 0) {
    return (
      <Vacio icono="receipt-long">
        Cuando llegue la factura, haz el corte con el valor del kWh de ese mes.
      </Vacio>
    );
  }

  function compartir(corte: Corte) {
    const lineas = [
      `Energía de ${contador.nombre}: corte del ${formatoFecha(corte.fecha)}`,
      `Lectura del ${formatoFecha(corte.fecha_inicial ?? corte.fecha)}: ${formatoDecimal(corte.lectura_inicial ?? 0)}`,
      `Lectura del ${formatoFecha(corte.fecha_final ?? corte.fecha)}: ${formatoDecimal(corte.lectura_final ?? 0)}`,
      `Consumo: ${kwh(corte.consumo_kwh ?? 0)}`,
      `Valor del kWh: $ ${formatoDecimal(corte.valor_kwh)}`,
      `Total: ${formatoPesos(corte.costo ?? 0)}`,
    ];
    Share.share({ message: lineas.join('\n') }).catch(() => {});
  }

  return (
    <>
      {cortes.map((corte) => (
        <Fila
          key={corte.id}
          icono="receipt-long"
          titulo={formatoFecha(corte.fecha)}
          detalle={
            corte.consumo_kwh === null
              ? 'Sin lecturas'
              : `${kwh(corte.consumo_kwh)} × $ ${formatoDecimal(corte.valor_kwh)}`
          }
          valor={corte.costo === null ? undefined : formatoPesos(corte.costo)}
          onBorrar={() =>
            confirmar(
              '¿Borrar el corte?',
              `${formatoFecha(corte.fecha)}. Las lecturas no se borran.`,
              'Borrar',
              () => eliminar.mutateAsync(corte.id),
            )
          }
        />
      ))}
      <BotonTexto
        titulo="Compartir último corte"
        icono="share"
        onPress={() => compartir(cortes[0])}
      />
    </>
  );
}
