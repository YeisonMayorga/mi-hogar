import { FormularioNombre } from '@/components/formulario-nombre';
import { usePerfiles, useUsuarioId } from '@/lib/consultas';

export default function EditarPerfil() {
  const usuarioId = useUsuarioId();
  const { data } = usePerfiles();
  const perfil = data?.find(({ id }) => id === usuarioId);
  return perfil ? (
    <FormularioNombre
      tabla="perfil"
      id={perfil.id}
      nombre={perfil.nombre}
      etiqueta="Tu nombre"
      autoCapitalize="words"
      siNoSePuede="No se pudo cambiar tu nombre."
    />
  ) : null;
}
