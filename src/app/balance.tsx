import { router } from 'expo-router';
import { Share } from 'react-native';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { BarraPartes } from '@/components/graficas';
import { Pantalla } from '@/components/pantalla';
import { Dato, Nota, Tarjeta } from '@/components/tarjeta';
import { balanceGeneral } from '@/lib/calculos';
import { useActivos, useDeudas, usePerfiles, useUsuarioId } from '@/lib/consultas';
import { formatoDecimal, formatoPesos } from '@/lib/dinero';
import { formatoFecha, hoy } from '@/lib/fechas';
import { ICONO_ACTIVO } from '@/lib/iconos';
import { NOMBRE_ACTIVO } from '@/lib/listas';
import type { Activo, Deuda } from '@/lib/tipos';

export default function BalanceGeneral() {
  const activos = useActivos();
  const deudas = useDeudas();

  return (
    <Pantalla>
      <Consulta consulta={activos}>
        {(listaActivos) => (
          <Consulta consulta={deudas}>
            {(listaDeudas) => (
              <Reporte
                activos={listaActivos}
                deudas={listaDeudas.filter(({ saldo }) => saldo > 0)}
              />
            )}
          </Consulta>
        )}
      </Consulta>
    </Pantalla>
  );
}

function Reporte({ activos, deudas }: { activos: Activo[]; deudas: Deuda[] }) {
  const usuarioId = useUsuarioId();
  const { nombreDe } = usePerfiles();
  const resumen = balanceGeneral(activos, deudas, usuarioId);
  const { totalActivos, pasivos, patrimonio, endeudamiento } = resumen;
  const porCobrar = deudas.filter((d) => d.acreedor_id === usuarioId);
  const porPagar = deudas.filter((d) => d.acreedor_id !== usuarioId);

  function filaDeuda(deuda: Deuda) {
    const otro =
      deuda.nombre_externo ??
      nombreDe(deuda.acreedor_id === usuarioId ? deuda.deudor_id : deuda.acreedor_id);
    return (
      <Fila
        key={deuda.id}
        persona={otro}
        titulo={otro}
        detalle={deuda.concepto}
        valor={formatoPesos(deuda.saldo)}
        onPress={() => router.push({ pathname: '/deuda/[id]', params: { id: deuda.id } })}
      />
    );
  }

  function compartir() {
    const lineas = [
      `Balance general al ${formatoFecha(hoy())}`,
      `Efectivo y cuentas: ${formatoPesos(resumen.disponibles)}`,
      `Otros activos: ${formatoPesos(resumen.otrosActivos)}`,
      `Me deben: ${formatoPesos(resumen.porCobrar)}`,
      `Total activos: ${formatoPesos(totalActivos)}`,
      `Total pasivos: ${formatoPesos(pasivos)}`,
      `Patrimonio neto: ${formatoPesos(patrimonio)}`,
    ];
    Share.share({ message: lineas.join('\n') }).catch(() => {});
  }

  return (
    <>
      <Tarjeta titulo={`Resumen al ${formatoFecha(hoy())}`} icono="pie-chart">
        <Dato etiqueta="Total activos" valor={formatoPesos(totalActivos)} />
        <Dato etiqueta="Total pasivos" valor={formatoPesos(pasivos)} />
        <Dato
          etiqueta="Patrimonio neto"
          valor={formatoPesos(patrimonio)}
          tono={patrimonio < 0 ? 'negativo' : 'positivo'}
        />
        {endeudamiento !== null && (
          <>
            <Dato etiqueta="Endeudamiento" valor={`${formatoDecimal(endeudamiento)} %`} />
            <Nota>Es la parte de tus activos que equivale a tus deudas.</Nota>
          </>
        )}
        <BotonTexto titulo="Compartir resumen" icono="share" onPress={compartir} />
      </Tarjeta>

      <Boton titulo="Agregar activo" icono="add" onPress={() => router.push('/activo')} />

      {totalActivos > 0 && (
        <Tarjeta titulo="Cómo se reparten tus activos" icono="donut-large">
          <BarraPartes
            partes={[
              { nombre: 'Efectivo y cuentas', valor: resumen.disponibles },
              { nombre: 'Otros activos', valor: resumen.otrosActivos },
              { nombre: 'Me deben', valor: resumen.porCobrar },
            ]}
          />
        </Tarjeta>
      )}

      <Tarjeta titulo="Activos: lo que tienes" icono="account-balance-wallet">
        {activos.length === 0 && <Nota>Aún no has agregado activos.</Nota>}
        {activos.map((activo) => (
          <Fila
            key={activo.id}
            icono={ICONO_ACTIVO[activo.tipo]}
            titulo={activo.nombre}
            detalle={`${NOMBRE_ACTIVO[activo.tipo]}. Toca para editar.`}
            valor={formatoPesos(activo.valor)}
            onPress={() => router.push({ pathname: '/activo', params: { id: activo.id } })}
          />
        ))}
        <Nota>
          Tus metas de ahorro no se suman, porque ese dinero suele estar en una cuenta. Si no lo
          está, agrégalo como activo.
        </Nota>
      </Tarjeta>

      <Tarjeta titulo="Activos: lo que te deben" icono="south-west">
        <Dato etiqueta="Total" valor={formatoPesos(resumen.porCobrar)} />
        {porCobrar.map(filaDeuda)}
      </Tarjeta>

      <Tarjeta titulo="Pasivos: lo que debes" icono="north-east">
        <Dato etiqueta="Total" valor={formatoPesos(pasivos)} />
        {porPagar.map(filaDeuda)}
        <Nota>Registra aquí también tarjetas y créditos con bancos.</Nota>
        <BotonTexto
          titulo="Registrar deuda o crédito"
          onPress={() => router.push('/nueva-deuda')}
        />
      </Tarjeta>
    </>
  );
}
