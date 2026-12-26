import { router } from 'expo-router';

import { Acciones } from '@/components/acciones';
import { AvisosDesactivados } from '@/components/avisos-desactivados';
import { BotonTexto } from '@/components/boton-texto';
import { Consulta } from '@/components/consulta';
import { Encabezado, Indicador } from '@/components/encabezado';
import { Fila } from '@/components/fila';
import { ListaGastos } from '@/components/lista-gastos';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta, Vacio } from '@/components/tarjeta';
import { saldosPorPersona } from '@/lib/calculos';
import { useDeudas, useGastos, useHogar, usePerfiles, useUsuarioId } from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';
import { hoy, nombreMes } from '@/lib/fechas';

const GASTOS_VISIBLES = 5;

const ACCIONES = [
  { titulo: 'Nuevo gasto', icono: 'add-shopping-cart', onPress: () => router.push('/nuevo-gasto') },
  {
    titulo: 'Compras pendientes',
    icono: 'shopping-cart',
    onPress: () => router.push('/compras'),
  },
  {
    titulo: 'Gastos fijos',
    icono: 'event-repeat',
    onPress: () => router.push({ pathname: '/fijos', params: { ambito: 'HOGAR' } }),
  },
  { titulo: 'Movimientos', icono: 'receipt-long', onPress: () => router.push('/gastos') },
  { titulo: 'Energía', icono: 'bolt', onPress: () => router.push('/energia') },
  { titulo: 'Miembros e invitar', icono: 'group-add', onPress: () => router.push('/miembros') },
] as const;

export default function Hogar() {
  const usuarioId = useUsuarioId();
  const { data: datosHogar } = useHogar();
  const { nombreDe } = usePerfiles();
  const gastos = useGastos(datosHogar?.hogar.id);
  const deudas = useDeudas();

  const miMiembro = datosHogar?.miembros.find(({ perfil_id }) => perfil_id === usuarioId)?.id;
  const delMes = gastos.data?.filter(({ fecha }) => fecha.startsWith(hoy().slice(0, 7)));
  const total = delMes?.reduce((suma, { monto }) => suma + monto, 0);
  const miTotal = delMes
    ?.flatMap((gasto) => gasto.parte_gasto)
    .filter((parte) => parte.miembro_id === miMiembro)
    .reduce((suma, { monto }) => suma + monto, 0);

  return (
    <Pantalla
      encabezado={
        <Encabezado
          titulo="Mi hogar"
          subtitulo={datosHogar?.hogar.nombre}
          etiqueta={`Gastos del hogar: ${nombreMes(new Date())}`}
          valor={total}
        >
          <Indicador
            icono="person"
            etiqueta="Tu parte"
            valor={miTotal === undefined ? undefined : formatoPesos(miTotal)}
          />
          <Indicador
            icono="receipt-long"
            etiqueta="Gastos"
            valor={delMes && String(delMes.length)}
          />
        </Encabezado>
      }
    >
      <Acciones acciones={ACCIONES} />
      <AvisosDesactivados texto="Da permiso para enterarte cuando alguien registre un gasto del hogar." />

      <Tarjeta titulo="Cuentas con mi hogar" icono="groups" orden={1}>
        <Consulta consulta={deudas}>
          {(lista) => {
            const saldos = saldosPorPersona(lista, usuarioId);
            if (saldos.length === 0) return <Vacio icono="verified">Estás a paz y salvo.</Vacio>;
            return saldos.map(({ id, saldo }) => (
              <Fila
                key={id}
                persona={nombreDe(id)}
                titulo={saldo > 0 ? `${nombreDe(id)} te debe` : `Le debes a ${nombreDe(id)}`}
                valor={formatoPesos(Math.abs(saldo))}
                tono={saldo > 0 ? 'positivo' : 'negativo'}
                onPress={() => router.navigate('/deudas')}
              />
            ));
          }}
        </Consulta>
      </Tarjeta>

      <Tarjeta titulo="Últimos movimientos" icono="receipt-long" orden={2}>
        <Consulta consulta={gastos}>
          {(lista) => (
            <>
              <ListaGastos gastos={lista.slice(0, GASTOS_VISIBLES)} />
              {lista.length > GASTOS_VISIBLES && (
                <BotonTexto titulo="Ver todos" onPress={() => router.push('/gastos')} />
              )}
            </>
          )}
        </Consulta>
      </Tarjeta>
    </Pantalla>
  );
}
