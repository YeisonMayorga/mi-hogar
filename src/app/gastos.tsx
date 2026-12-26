import { Consulta } from '@/components/consulta';
import { ListaGastos } from '@/components/lista-gastos';
import { Pantalla } from '@/components/pantalla';
import { Nota, Tarjeta } from '@/components/tarjeta';
import { LIMITE_GASTOS, useGastos, useHogar } from '@/lib/consultas';

export default function Gastos() {
  const { data: datosHogar } = useHogar();
  const gastos = useGastos(datosHogar?.hogar.id);

  return (
    <Pantalla>
      <Tarjeta titulo="Historial" icono="receipt-long">
        <Consulta consulta={gastos}>
          {(lista) => (
            <>
              <ListaGastos gastos={lista} />
              {lista.length === LIMITE_GASTOS && (
                <Nota>Se muestran los últimos {LIMITE_GASTOS} gastos.</Nota>
              )}
            </>
          )}
        </Consulta>
      </Tarjeta>
    </Pantalla>
  );
}
