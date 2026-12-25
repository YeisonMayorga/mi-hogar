import { router } from 'expo-router';
import { useState } from 'react';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { confirmar } from '@/components/confirmar';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { Opciones } from '@/components/opciones';
import { Pantalla } from '@/components/pantalla';
import { Dato, Nota, Tarjeta } from '@/components/tarjeta';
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

export default function Energia() {
  const { data: datosHogar } = useHogar();
  const contadores = useContadores(datosHogar?.hogar.id);
  const [elegido, setElegido] = useState('');
  const contador = contadores.data?.find((c) => c.id === elegido) ?? contadores.data?.[0];
  const lecturas = useLecturas(contador?.id);
  const eliminar = useAccion((id: string) =>
    borrar('lectura', id, 'Esta lectura ya no existe.'),
  );

  return (
    <Pantalla>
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
                <Nota>Agrega tu contador para registrar las lecturas y ver el consumo.</Nota>
              </Tarjeta>
            )}
            {contador && (
              <>
                <Boton
                  titulo="Registrar lectura"
                  onPress={() =>
                    router.push({ pathname: '/nueva-lectura', params: { contadorId: contador.id } })
                  }
                />
                <Consulta consulta={lecturas}>
                  {(historial) => {
                    const delMes = historial.filter((l) => l.fecha.startsWith(hoy().slice(0, 7)));
                    const consumo = delMes.reduce((suma, l) => suma + (l.consumo_kwh ?? 0), 0);
                    const costo = delMes.reduce((suma, l) => suma + (l.costo_estimado ?? 0), 0);
                    return (
                      <>
                        <Tarjeta titulo={`${contador.nombre}: ${nombreMes(new Date())}`}>
                          <Dato etiqueta="Consumo" valor={`${formatoDecimal(consumo)} kWh`} />
                          <Dato etiqueta="Costo estimado" valor={formatoPesos(costo)} />
                          <Dato
                            etiqueta="Valor del kWh"
                            valor={`$ ${formatoDecimal(contador.valor_kwh)}`}
                          />
                          <BotonTexto
                            titulo="Editar contador"
                            onPress={() =>
                              router.push({ pathname: '/contador', params: { id: contador.id } })
                            }
                          />
                        </Tarjeta>
                        <Tarjeta titulo="Lecturas de los últimos 2 meses">
                          {historial.length === 0 && <Nota>Aún no hay lecturas.</Nota>}
                          {historial.map((lectura) => (
                            <Fila
                              key={lectura.id}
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
            <BotonTexto titulo="Agregar contador" onPress={() => router.push('/contador')} />
          </>
        )}
      </Consulta>
    </Pantalla>
  );
}
