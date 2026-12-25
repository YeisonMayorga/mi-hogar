// Pesos colombianos enteros: 1250000 -> "$ 1.250.000"
export function conMiles(digitos: string) {
  return digitos.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatoPesos(valor: number) {
  const signo = valor < 0 ? '-' : '';
  return `${signo}$ ${conMiles(String(Math.abs(Math.round(valor))))}`;
}

// Acepta coma o punto decimal: "812,50" -> 812.5
export function aDecimal(texto: string) {
  return Number(texto.trim().replace(',', '.'));
}

export function formatoDecimal(valor: number) {
  const [entero, decimales] = String(Math.round(Math.abs(valor) * 100) / 100).split('.');
  return `${valor < 0 ? '-' : ''}${conMiles(entero)}${decimales ? `,${decimales}` : ''}`;
}
