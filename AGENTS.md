This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md



# Mi Hogar

App móvil Android de finanzas propias y compartidas del hogar, con control diario de kWh.

## Cómo trabajar conmigo
- Responde en español y de forma concisa.
- Guíame un paso a la vez y espera mi confirmación antes del siguiente.
- Antes de cambios grandes o en lote, explica qué entendiste.
- Uso Windows.

## Stack
- React Native + Expo SDK 58 + TypeScript
- Expo Router, TanStack Query, React Hook Form + Zod
- Supabase (Auth, Postgres, RLS)
- `expo-secure-store`, `expo-local-authentication`, `expo-notifications`
- GitHub para control de versiones

## Estado actual
- Hecho: proyecto en blanco, repo en GitHub, diagramas UML, base de datos, conexión a Supabase (`src/lib/supabase.ts`), EAS configurado para generar el APK (perfil `preview`), navegación con Expo Router, registro e inicio de sesión con Supabase (`src/lib/sesion.tsx`), PIN y huella (`src/lib/bloqueo.tsx`), y las pantallas de hogar, reparto, finanzas propias, metas, gastos compartidos, deudas, energía, recordatorios, compras pendientes, ingresos y gastos fijos, disponible, balance general y simulador de créditos.
- Pendiente, en este orden:
  1. Probar en el celular las pantallas nuevas y el rediseño visual
  2. Generar el APK con EAS (perfil `preview`), con las variables `EXPO_PUBLIC_` en ese entorno
  3. SMTP propio, confirmación de correo y recuperar contraseña
  4. Salir del hogar, expulsar miembros y cambiar el código (requiere migración)

## Decisiones
- Ingreso con correo y contraseña; Google queda para después. El nombre se envía en los metadatos del registro (`nombre`) y un trigger crea el `perfil`.
- "Confirm email" está desactivado en Supabase hasta configurar un SMTP propio; recuperar la contraseña también queda para entonces.
- Para crear una cuenta hace falta un código: el maestro (`private.codigo_acceso`, solo visible en Supabase) o el de invitación de un hogar. Lo exige un trigger en `auth.users`, así que también aplica a la app Mi Casa, que comparte las cuentas. No escribas el código maestro en el repositorio.
- PIN opcional de 4 a 6 dígitos, solo en el celular (SecureStore), con huella como alternativa. Tras 5 intentos fallidos se cierra la sesión y se borra el PIN. Se pide al abrir la app y al volver después de más de 15 minutos en segundo plano.
- Pestañas: Inicio, Finanzas, Hogar y Deudas. Todo lo compartido (movimientos, cuentas, compras pendientes, gastos fijos, energía, miembros) se abre desde Hogar.
- La interfaz maneja un hogar; las tablas admiten varios.
- Solo el administrador configura el reparto: igual, porcentaje o proporcional al ingreso.
- Dinero en pesos colombianos enteros (`bigint`).
- Los recordatorios se notifican con notificaciones locales, a las 9:00 a. m. Se reprograman al abrir la app (`src/lib/avisos.ts`). Si el hogar tiene contador, todos los días a las 7:00 p. m. de Colombia se avisa que falta la lectura (quedan programados 60 días). Al reprogramar se muestran los de hoy que Android tenga atrasados, en lugar de borrarlos: por eso cada aviso tiene fecha e identificador fijo; no uses avisos repetitivos. La hora exacta necesita los permisos de alarmas exactas de `app.json`.
- Los gastos del hogar entran solos en las finanzas de cada miembro por la vista `movimiento_hogar`; no copies filas a `movimiento`. Quien pagó registra solo su parte; quien debe, su parte a medida que la abona, con la fecha del gasto. Lo pendiente se muestra, pero no suma. Los gastos anteriores a la vista no entran (`gasto_hogar.en_finanzas`).
- Ingresos y gastos fijos (`gasto_fijo`, según `tipo`): mensuales, personales si `hogar_id` es nulo; los ingresos siempre son personales. Cada mes aparecen pendientes y se pagan con la función `pagar_gasto_fijo`, que crea el movimiento o el gasto del hogar. Borrar ese movimiento o gasto deja el mes pendiente de nuevo. Avisan con notificaciones locales a las 9:00 a. m., un día antes y el día del pago; los ingresos, solo el día en que llegan.
- Un gasto con `saldado` no crea deudas: cada uno ya puso su parte.
- Avisos de gastos a los demás miembros: `registrar_gasto` llama a `private.avisar_gasto`, que envía con `pg_net` al servicio de Expo. Cada celular se registra en `dispositivo` al abrir la app. Necesita el APK (no sirve en Expo Go) y las credenciales de Firebase.
- Sonidos de los avisos: `assets/sonidos/`, hechos con `scripts/generar-sonidos.py`. Para agregar uno hay que ponerlo también en `src/lib/sonidos.ts` y en `app.json`, y generar el APK. Android fija el sonido por canal, así que hay un canal por sonido.
- Disponible: un solo saldo por persona. Se escribe una vez cuánto dinero hay (`fijar_disponible`, tabla `saldo_inicial`) y desde ese momento la función `disponible_del_mes` suma y resta la vista `flujo_dinero`: movimientos, lo pagado del hogar, préstamos y abonos. No guardes el saldo ni copies filas. Una deuda con `con_dinero` en falso (compra a crédito, deuda vieja) no lo mueve al registrarla; sus abonos sí. Las metas son dinero apartado dentro del disponible.
- El balance general es personal: suma el disponible, la tabla `activo` y las deudas por cobrar, y resta las deudas pendientes. Con el disponible escrito, los activos `EFECTIVO` y `CUENTA` no se suman, para no contarlos dos veces; tampoco las metas de ahorro.
- El simulador (`src/lib/credito.ts`) no guarda datos: tarjetas con abono fijo a capital, los demás créditos con cuota fija.
- `react-dom`, `react-native-worklets` y `react-native-gesture-handler` no se usan en `src/`, y `react-native-reanimated` sí (animaciones), pero todas están fijadas en `package.json`: sin eso, npm instala versiones incompatibles con el SDK y falla la instalación o el APK.
- La pantalla de arranque usa el logo sobre azul oscuro (`expo-splash-screen` en `app.json`). No la quites: Expo pondría su imagen de relleno.
- Diseño: colores, fuentes (Manrope), radios y sombras salen de `src/lib/tema.ts`; no escribas colores sueltos ni `fontWeight`. Usa los componentes de `src/components/` (`Pantalla` con `Encabezado`, `Tarjeta`, `Fila`, `Boton`, `graficas.tsx`). Para preguntar o avisar, `confirmar` y `avisar` (`src/components/confirmar.ts`), nunca `Alert`; para otras ventanas, `Ventana`. Para tocar, `Presionable` (animación y vibración). El contenido tiene un ancho máximo de 720 y las animaciones respetan el ajuste de reducir movimiento del celular.
- Energía: un solo subcontador, el del hogar. Se toma la lectura cada día y en cada corte (`corte_energia`) se escribe el valor del kWh de ese mes, que no cambia los cortes anteriores. `contador.valor_kwh` solo estima el costo hasta el primer corte; no uses `costo_estimado` de `lectura_consumo`.
- Las consultas y mutaciones pasan por `src/lib/consultas.ts`; los cálculos puros van en `src/lib/calculos.ts`.

## Publicar una actualización
Los celulares se actualizan desde la app (`src/lib/actualizaciones.ts`). Publica solo cuando te lo pida.
- `version` es el número que ve la gente y sube en cada publicación. `runtimeVersion` es la versión del último APK con cambios nativos: una actualización solo llega a los APK con ese mismo valor.
- **Sin cambios nativos** (pantallas, textos, cálculos): sube `version` y no toques `runtimeVersion`. Escribe las novedades en `extra.novedades` de `app.json` y corre `npx eas-cli@latest update --channel preview --environment preview --message "..."`.
- **Con cambios nativos** (librerías nativas, plugins, permisos, ícono, sonidos de avisos, SDK): sube `version` y pon ese mismo número en `runtimeVersion`; si no, el cambio llegaría a un APK que no lo soporta. Genera el APK con el perfil `preview`, pruébalo, y sube una etiqueta anotada `v<version>` con las novedades y la línea `apk: <enlace de EAS>`. `.github/workflows/publicar-apk.yml` lo publica.
- Si una versión necesita una migración, súbela antes, y que la versión anterior de la app siga funcionando con ella.
- Enlace fijo para instalar: https://github.com/YeisonMayorga/mi-hogar/releases/latest/download/mi-hogar.apk

## Base de datos
- Diagramas en `docs/`, esquema en `supabase/migrations/`.
- Usa las funciones `crear_hogar`, `unirse_a_hogar`, `registrar_gasto` y `pagar_gasto_fijo`; no insertes directamente en esas tablas.
- Saldos en la vista `deuda_saldo`; consumo en las vistas `lectura_consumo` (por lectura) y `corte_consumo` (por corte).
- Un push a `main` aplica las migraciones a producción: no edites migraciones ya aplicadas, crea una nueva y avísame antes de subirla.

## Seguridad
- El repositorio es público. `google-services.json` está en `.gitignore` y llega a EAS por `.easignore`, que reemplaza a `.gitignore` al generar el APK: lo que agregues a uno, agrégalo al otro.
- Claves en `.env` con prefijo `EXPO_PUBLIC_`; agrega `.env` a `.gitignore` antes de crearlo.
- En la app solo va la clave publicable de Supabase, nunca la `service_role` ni la clave de la base de datos.