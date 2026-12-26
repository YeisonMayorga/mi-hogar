import { router } from 'expo-router';
import { useState } from 'react';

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
import { borrar, useAccion, useContadores, useHogar, useLecturas } from '@/lib/consultas';
import { formatoDecimal, formatoPesos } from '@/lib/dinero';
import { formatoFecha, hoy, nombreMes } from '@/lib/fechas';
import type { Lectura } from '@/lib/tipos';

function detalleDe({ fecha, dias, consumo_kwh, costo_estimado }: Lectura) {
  if (consumo_kwh === null) return `${formatoFecha(fecha)}\nPrimera lectura`;
  return [
    `${formatoFecha(fecha)}: ${formatoDecimal(consumo_kwh)} kWh en ${dias} ${dias === 1 ? 'día' : 'días'}`,
    `Costo estimado: ${formatoPesos(costo_estimado ?? 0)}`,
  ].join('\n');
}

const COLUMNAS_VISIBLES = 14;

// Por día, para comparar lecturas que cubren distinta cantidad de días
function consumoDiario(historial: Lectura[]) {
  return historial
    .filter((lectura) => lectura.consumo_kwh !== null && lectura.dias)
    .slice(0, COLUMNAS_VISIBLES)
    .reverse()
    .map(({ id, fecha, dias, consumo_kwh }) => {
      const valor = (consumo_kwh ?? 0) / (dias ?? 1);
      return {
        id,
        valor,
        etiqueta: `${formatoDecimal(valor)} kWh por día`,
        detalle: formatoFecha(fecha),
      };
    });
}

export default function Energia() {
  const { data: datosHogar } = useHogar();
  const contadores = useContadores(datosHogar?.hogar.id);
  const [elegido, setElegido] = useState('');
  const contador = contadores.data?.find((c) => c.id === elegido) ?? contadores.data?.[0];
  const lecturas = useLecturas(contador?.id);
  const eliminar = useAccion((id: string) => borrar('lectura', id, 'Esta lectura ya no existe.'));

  const delMes = lecturas.data?.filter((l) => l.fecha.startsWith(hoy().slice(0, 7)));
  const consumo = delMes?.reduce((suma, l) => suma + (l.consumo_kwh ?? 0), 0);
  const costo = delMes?.reduce((suma, l) => suma + (l.costo_estimado ?? 0), 0);
  const sinContador = contadores.data?.length === 0;

  return (
    <Pantalla
      encabezado={
        <Encabezado
          titulo="Energía"
          subtitulo={contador?.nombre}
          etiqueta={`Consumo: ${nombreMes(new Date())}`}
          valor={sinContador ? 0 : consumo}
          formato={(valor) => `${formatoDecimal(valor)} kWh`}
        >
          {contador && (
            <>
              <Indicador
                icono="payments"
                etiqueta="Costo estimado"
                valor={costo === undefined ? undefined : formatoPesos(costo)}
              />
              <Indicador
                icono="bolt"
                etiqueta="Valor del kWh"
                valor={`$ ${formatoDecimal(contador.valor_kwh)}`}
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
            {!contador && (
              <Tarjeta titulo="Control de energía">
                <Vacio icono="bolt">
                  Agrega tu contador para registrar las lecturas y ver el consumo.
                </Vacio>
              </Tarjeta>
            )}
            {contador && (
              <>
                <Boton
                  titulo="Registrar lectura"
                  icono="add"
                  onPress={() =>
                    router.push({ pathname: '/nueva-lectura', params: { contadorId: contador.id } })
                  }
                />
                <Consulta consulta={lecturas}>
                  {(historial) => {
                    const columnas = consumoDiario(historial);
                    return (
                      <>
                        {columnas.length > 0 && (
                          <Tarjeta titulo="Consumo diario por lectura" icono="bar-chart">
                            <Columnas datos={columnas} />
                            {columnas.length > 1 && (
                              <Nota>Toca una barra para ver su fecha y consumo.</Nota>
                            )}
                          </Tarjeta>
                        )}
                        <Tarjeta titulo="Lecturas de los últimos 2 meses" icono="history" orden={1}>
                          {historial.length === 0 && (
                            <Vacio icono="speed">Aún no hay lecturas.</Vacio>
                          )}
                          {historial.map((lectura) => (
                            <Fila
                              key={lectura.id}
                              icono="speed"
                              titulo={`Lectura: ${formatoDecimal(lectura.valor)}`}
                              detalle={detalleDe(lectura)}
                              onBorrar={() =>
                                confirmar(
                                  '¿Borrar la lectura?',
                                  formatoFecha(lectura.fecha),
                                  'Borrar',
                                  () => eliminar.mutateAsync(lectura.id),
                                )
                              }
                            />
                          ))}
                        </Tarjeta>
                      </>
                    );
                  }}
                </Consulta>
              </>
            )}
            {contador && (
              <BotonTexto
                titulo="Editar contador"
                icono="edit"
                onPress={() => router.push({ pathname: '/contador', params: { id: contador.id } })}
              />
            )}
            <BotonTexto
              titulo="Agregar contador"
              icono="add"
              plano={!!contador}
              onPress={() => router.push('/contador')}
            />
          </>
        )}
      </Consulta>
    </Pantalla>
  );
}
