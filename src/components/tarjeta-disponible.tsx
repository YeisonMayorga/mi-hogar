import { router } from 'expo-router';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { Consulta } from '@/components/consulta';
import { Dato, Nota, Tarjeta } from '@/components/tarjeta';
import { fijosPendientes, parteEstimada, proyeccionDelMes } from '@/lib/calculos';
import { useDisponible, useFijos, useHogar, useMetas, useUsuarioId } from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';
import { aFechaIso, formatoFecha, hoy, nombreMes, sumarMeses } from '@/lib/fechas';
import type { Disponible } from '@/lib/tipos';

const tonoDe = (valor: number) => (valor < 0 ? 'negativo' : 'normal');

export function TarjetaDisponible({ mes }: { mes: Date }) {
  const dinero = useDisponible(mes);
  const inicio = aFechaIso(new Date(mes.getFullYear(), mes.getMonth(), 1));
  const esActual = inicio.slice(0, 7) === hoy().slice(0, 7);

  // Antes de contar el dinero no se sabe cuánto había, y los meses futuros no tienen cierre
  if (dinero.data === null && !esActual) return null;

  return (
    <Tarjeta
      titulo={esActual ? 'Mi disponible' : 'Con cuánto cerraste el mes'}
      icono="account-balance-wallet"
    >
      <Consulta consulta={dinero}>
        {(datos) =>
          datos ? (
            <>
              <Cuentas datos={datos} mes={mes} inicio={inicio} esActual={esActual} />
              {esActual && <Proyeccion datos={datos} />}
              {esActual && (
                <BotonTexto
                  titulo="Corregir mi disponible"
                  icono="edit"
                  onPress={() => router.push('/disponible')}
                />
              )}
            </>
          ) : (
            <>
              <Nota>
                Escribe una sola vez cuánto dinero tienes hoy. Desde ahí, la app suma lo que entra y
                resta lo que sale, y lo que te sobre pasa al mes siguiente.
              </Nota>
              <Boton
                titulo="Escribir cuánto tengo"
                icono="edit"
                onPress={() => router.push('/disponible')}
              />
            </>
          )
        }
      </Consulta>
    </Tarjeta>
  );
}

type PropsCuentas = { datos: Disponible; mes: Date; inicio: string; esActual: boolean };

function Cuentas({ datos, mes, inicio, esActual }: PropsCuentas) {
  const { contado_el, antes, ingresos, egresos, deudas, disponible } = datos;
  const contadoEsteMes = contado_el >= inicio;
  return (
    <>
      <Dato
        etiqueta={
          contadoEsteMes
            ? `Tenías el ${formatoFecha(contado_el)}`
            : `Quedó de ${nombreMes(sumarMeses(mes, -1)).toLowerCase()}`
        }
        valor={formatoPesos(antes)}
        tono={tonoDe(antes)}
      />
      <Dato etiqueta="Ingresos" valor={`+ ${formatoPesos(ingresos)}`} />
      <Dato etiqueta="Egresos" valor={`− ${formatoPesos(egresos)}`} />
      {deudas !== 0 && (
        <Dato
          etiqueta="Préstamos y deudas"
          valor={`${deudas > 0 ? '+' : '−'} ${formatoPesos(Math.abs(deudas))}`}
        />
      )}
      <Dato
        etiqueta={esActual ? 'Disponible hoy' : 'Al cierre del mes'}
        valor={formatoPesos(disponible)}
        tono={disponible < 0 ? 'negativo' : 'positivo'}
      />
      {contadoEsteMes && (
        <Nota>Cuenta lo que registras después de escribir cuánto tenías, no lo de antes.</Nota>
      )}
    </>
  );
}

function Proyeccion({ datos }: { datos: Disponible }) {
  const usuarioId = useUsuarioId();
  const { data: fijos } = useFijos();
  const { data: datosHogar } = useHogar();
  const { data: metas } = useMetas();

  const apartado = (metas ?? [])
    .flatMap(({ aporte_meta }) => aporte_meta)
    .reduce((suma, { monto }) => suma + monto, 0);
  const pendientes = fijosPendientes(fijos ?? [], new Date());
  const proyeccion =
    datosHogar &&
    proyeccionDelMes(datos, pendientes, (monto) =>
      parteEstimada(monto, datosHogar.hogar.tipo_reparto, datosHogar.miembros, usuarioId),
    );

  return (
    <>
      {apartado > 0 && (
        <>
          <Dato etiqueta="Apartado en metas" valor={formatoPesos(apartado)} />
          <Dato
            etiqueta="Libre, sin tocar tus metas"
            valor={formatoPesos(datos.disponible - apartado)}
            tono={tonoDe(datos.disponible - apartado)}
          />
        </>
      )}
      {typeof proyeccion === 'number' && (pendientes.length > 0 || datos.por_venir !== 0) && (
        <>
          <Dato
            etiqueta="Terminarías el mes con"
            valor={formatoPesos(proyeccion)}
            tono={tonoDe(proyeccion)}
          />
          <Nota>
            Es un cálculo: si recibes y pagas todo lo fijo que falta. De los gastos del hogar cuenta
            solo tu parte.
          </Nota>
        </>
      )}
    </>
  );
}
