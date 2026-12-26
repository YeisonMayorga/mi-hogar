import { FormularioNombre } from '@/components/formulario-nombre';
import { useHogar } from '@/lib/consultas';

export default function EditarNombreDelHogar() {
  const { data } = useHogar();
  return data ? (
    <FormularioNombre
      tabla="hogar"
      id={data.hogar.id}
      nombre={data.hogar.nombre}
      etiqueta="Nombre del hogar"
      autoCapitalize="sentences"
      siNoSePuede="Solo el administrador puede cambiar el nombre."
    />
  ) : null;
}
