export type TipoTasa = 'EA' | 'MENSUAL';
export type Sistema = 'CUOTA_FIJA' | 'CAPITAL_FIJO';

// Recibe y devuelve porcentajes: 26,82 % E.A. equivale a 2 % mensual
export function tasasEquivalentes(tasa: number, tipo: TipoTasa) {
  return tipo === 'EA'
    ? { anual: tasa, mensual: ((1 + tasa / 100) ** (1 / 12) - 1) * 100 }
    : { anual: ((1 + tasa / 100) ** 12 - 1) * 100, mensual: tasa };
}

type Entrada = {
  monto: number;
  tasaMensual: number; // en porcentaje
  meses: number;
  sistema: Sistema;
  cargoMensual?: number;
  abonoExtra?: number;
};

export type Pago = {
  numero: number;
  interes: number;
  capital: number;
  total: number;
  saldo: number;
};

export function simularCredito({
  monto,
  tasaMensual,
  meses,
  sistema,
  cargoMensual = 0,
  abonoExtra = 0,
}: Entrada) {
  const i = tasaMensual / 100;
  const cuotaFija = Math.round(i === 0 ? monto / meses : (monto * i) / (1 - (1 + i) ** -meses));
  const capitalFijo = Math.round(monto / meses);

  const pagos: Pago[] = [];
  let saldo = monto;
  for (let numero = 1; numero <= meses && saldo > 0; numero++) {
    const interes = Math.round(saldo * i);
    const previsto = (sistema === 'CUOTA_FIJA' ? cuotaFija - interes : capitalFijo) + abonoExtra;
    // La última cuota salda lo que falte por los redondeos
    const capital = numero === meses ? saldo : Math.min(previsto, saldo);
    saldo -= capital;
    pagos.push({ numero, interes, capital, total: capital + interes + cargoMensual, saldo });
  }

  const intereses = pagos.reduce((suma, pago) => suma + pago.interes, 0);
  const cargos = cargoMensual * pagos.length;
  return { pagos, intereses, cargos, total: monto + intereses + cargos };
}
