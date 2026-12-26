// Cada nombre corresponde a un archivo de assets/sonidos, que también debe estar en app.json
export const SONIDOS = {
  gota: { nombre: 'Gota', archivo: require('../../assets/sonidos/gota.wav') },
  campana: { nombre: 'Campana', archivo: require('../../assets/sonidos/campana.wav') },
  marimba: { nombre: 'Marimba', archivo: require('../../assets/sonidos/marimba.wav') },
  xilofono: { nombre: 'Xilófono', archivo: require('../../assets/sonidos/xilofono.wav') },
  arpa: { nombre: 'Arpa', archivo: require('../../assets/sonidos/arpa.wav') },
  moneda: { nombre: 'Moneda', archivo: require('../../assets/sonidos/moneda.wav') },
  burbuja: { nombre: 'Burbujas', archivo: require('../../assets/sonidos/burbuja.wav') },
  cristal: { nombre: 'Cristal', archivo: require('../../assets/sonidos/cristal.wav') },
  guitarra: { nombre: 'Guitarra', archivo: require('../../assets/sonidos/guitarra.wav') },
  piano: { nombre: 'Piano', archivo: require('../../assets/sonidos/piano.wav') },
  flauta: { nombre: 'Flauta', archivo: require('../../assets/sonidos/flauta.wav') },
  cajita: { nombre: 'Cajita musical', archivo: require('../../assets/sonidos/cajita.wav') },
  arcade: { nombre: 'Arcade', archivo: require('../../assets/sonidos/arcade.wav') },
  laser: { nombre: 'Láser', archivo: require('../../assets/sonidos/laser.wav') },
  grillo: { nombre: 'Grillo', archivo: require('../../assets/sonidos/grillo.wav') },
  pajarito: { nombre: 'Pajarito', archivo: require('../../assets/sonidos/pajarito.wav') },
  tambor: { nombre: 'Tambor', archivo: require('../../assets/sonidos/tambor.wav') },
  digital: { nombre: 'Digital', archivo: require('../../assets/sonidos/digital.wav') },
  magia: { nombre: 'Magia', archivo: require('../../assets/sonidos/magia.wav') },
  gong: { nombre: 'Gong', archivo: require('../../assets/sonidos/gong.wav') },
  trompeta: { nombre: 'Trompeta', archivo: require('../../assets/sonidos/trompeta.wav') },
} as const;

export const PREDETERMINADO = 'predeterminado';
export type Sonido = keyof typeof SONIDOS | typeof PREDETERMINADO;

export const nombreDeSonido = (sonido: Sonido) =>
  sonido === PREDETERMINADO ? 'El del celular' : SONIDOS[sonido].nombre;

const CLAVE = 'sonido_avisos';

// Se guarda en el celular: cada quien puede tener uno distinto en cada equipo
export function sonidoElegido(): Sonido {
  const guardado = localStorage.getItem(CLAVE);
  return guardado && guardado in SONIDOS ? (guardado as Sonido) : PREDETERMINADO;
}

export function guardarSonido(sonido: Sonido) {
  localStorage.setItem(CLAVE, sonido);
}
