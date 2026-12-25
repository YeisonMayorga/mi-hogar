import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { CampoMonto } from '@/components/campo-monto';
import { CampoTexto } from '@/components/campo-texto';
import { Fila } from '@/components/fila';
import { CampoOpciones } from '@/components/opciones';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { Dato, Nota, Tarjeta } from '@/components/tarjeta';
import { simularCredito, tasasEquivalentes, type TipoTasa } from '@/lib/credito';
import { aDecimal, formatoDecimal, formatoPesos } from '@/lib/dinero';
import { comoOpciones } from '@/lib/listas';
import { esquemaSimulacion } from '@/lib/validacion';

const NOMBRE_CREDITO = {
  TARJETA: 'Compra con tarjeta',
  AVANCE: 'Avance con tarjeta',
  LIBRE: 'Libre inversión',
  VEHICULO: 'Vehículo',
  VIVIENDA: 'Vivienda en pesos',
};
type TipoCredito = keyof typeof NOMBRE_CREDITO;

const TASAS = [
  { valor: 'EA', texto: 'Efectiva anual (E.A.)' },
  { valor: 'MENSUAL', texto: 'Mensual' },
];

const PAGOS_VISIBLES = 12;

type Valores = {
  tipo: TipoCredito;
  monto: string;
  tasa: string;
  tipoTasa: TipoTasa;
  meses: string;
  cargoMensual: string;
  abonoExtra: string;
};

const esTarjeta = (tipo: TipoCredito) => tipo === 'TARJETA' || tipo === 'AVANCE';

function calcular(valores: Valores) {
  const tasas = tasasEquivalentes(aDecimal(valores.tasa), valores.tipoTasa);
  const meses = Number(valores.meses);
  const sinIntereses = valores.tipo === 'TARJETA' && meses === 1;
  const entrada = {
    monto: Number(valores.monto),
    tasaMensual: sinIntereses ? 0 : tasas.mensual,
    meses,
    sistema: esTarjeta(valores.tipo) ? ('CAPITAL_FIJO' as const) : ('CUOTA_FIJA' as const),
    cargoMensual: Number(valores.cargoMensual),
  };
  const abonoExtra = Number(valores.abonoExtra);
  return {
    tasas,
    sinIntereses,
    monto: entrada.monto,
    abonoExtra,
    normal: simularCredito(entrada),
    conAbono: abonoExtra > 0 ? simularCredito({ ...entrada, abonoExtra }) : null,
  };
}

export default function Simulador() {
  const [resultado, setResultado] = useState<ReturnType<typeof calcular> | null>(null);
  const { control, handleSubmit } = useForm<Valores>({
    resolver: zodResolver(esquemaSimulacion),
    defaultValues: {
      tipo: 'TARJETA',
      monto: '',
      tasa: '',
      tipoTasa: 'EA',
      meses: '',
      cargoMensual: '',
      abonoExtra: '',
    },
  });
  const tipo = useWatch({ control, name: 'tipo' });

  return (
    <PantallaFormulario>
      <CampoOpciones
        control={control}
        nombre="tipo"
        etiqueta="Tipo de crédito"
        opciones={comoOpciones(NOMBRE_CREDITO)}
      />
      <Nota>
        {esTarjeta(tipo)
          ? 'Se calcula con abono fijo a capital: la cuota baja cada mes.'
          : 'Se calcula con cuota fija durante todo el plazo.'}
      </Nota>
      <CampoMonto control={control} nombre="monto" etiqueta="Monto" />
      <CampoTexto
        control={control}
        nombre="tasa"
        etiqueta="Tasa de interés (%)"
        keyboardType="decimal-pad"
      />
      <CampoOpciones control={control} nombre="tipoTasa" etiqueta="La tasa es" opciones={TASAS} />
      <CampoTexto
        control={control}
        nombre="meses"
        etiqueta="Plazo en meses"
        keyboardType="number-pad"
        maxLength={3}
      />
      <CampoMonto
        control={control}
        nombre="cargoMensual"
        etiqueta="Seguro o cuota de manejo al mes (opcional)"
      />
      <CampoMonto
        control={control}
        nombre="abonoExtra"
        etiqueta="Abono extra a capital cada mes (opcional)"
      />
      <Boton
        titulo="Simular"
        onPress={handleSubmit((valores) => setResultado(calcular(valores)))}
      />
      {resultado && <Resultado {...resultado} />}
    </PantallaFormulario>
  );
}

function Resultado({
  tasas,
  sinIntereses,
  monto,
  abonoExtra,
  normal,
  conAbono,
}: ReturnType<typeof calcular>) {
  const [verTodo, setVerTodo] = useState(false);
  const { pagos } = conAbono ?? normal;
  const primera = normal.pagos[0].total;
  const ultima = normal.pagos[normal.pagos.length - 1].total;
  const visibles = verTodo ? pagos : pagos.slice(0, PAGOS_VISIBLES);

  return (
    <>
      <Tarjeta titulo="Resultado">
        <Dato etiqueta="Primera cuota" valor={formatoPesos(primera)} />
        <Dato etiqueta="Última cuota" valor={formatoPesos(ultima)} />
        <Dato etiqueta="Monto" valor={formatoPesos(monto)} />
        <Dato etiqueta="Intereses" valor={formatoPesos(normal.intereses)} tono="negativo" />
        {normal.cargos > 0 && (
          <Dato etiqueta="Seguros y manejo" valor={formatoPesos(normal.cargos)} tono="negativo" />
        )}
        <Dato etiqueta="Total que pagas" valor={formatoPesos(normal.total)} />
        <Nota>
          {sinIntereses
            ? 'Las compras a 1 cuota normalmente no cobran intereses. Confírmalo con tu banco.'
            : `Tasa: ${formatoDecimal(tasas.anual)} % E.A., equivale a ${formatoDecimal(tasas.mensual)} % mensual.`}
        </Nota>
      </Tarjeta>

      {conAbono && (
        <Tarjeta titulo={`Con ${formatoPesos(abonoExtra)} extra al mes`}>
          <Dato
            etiqueta="Terminas en"
            valor={`${conAbono.pagos.length} de ${normal.pagos.length} meses`}
          />
          <Dato
            etiqueta="Ahorras"
            valor={formatoPesos(normal.total - conAbono.total)}
            tono="positivo"
          />
          <Dato etiqueta="Total que pagas" valor={formatoPesos(conAbono.total)} />
        </Tarjeta>
      )}

      <Tarjeta titulo={conAbono ? 'Plan de pagos con abono extra' : 'Plan de pagos'}>
        {visibles.map((pago) => (
          <Fila
            key={pago.numero}
            titulo={`Cuota ${pago.numero}`}
            detalle={`Capital ${formatoPesos(pago.capital)}, interés ${formatoPesos(pago.interes)}\nSaldo ${formatoPesos(pago.saldo)}`}
            valor={formatoPesos(pago.total)}
          />
        ))}
        {pagos.length > PAGOS_VISIBLES && (
          <BotonTexto
            titulo={verTodo ? 'Ver menos' : `Ver las ${pagos.length} cuotas`}
            onPress={() => setVerTodo((previo) => !previo)}
          />
        )}
      </Tarjeta>
      <Nota>
        Es un cálculo aproximado. El banco puede cobrar otros seguros, comisiones o cambiar la tasa.
      </Nota>
    </>
  );
}
