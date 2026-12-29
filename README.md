# Beefy 3.0 — Tu música, a tu ritmo

**Código MIT · Recursos originales CC BY 4.0**

![Identidad visual de Beefy](dist/assets/hero.png)

Un reproductor web estático en español que rescata la idea original de Beefy.
Sin dependencias de compilación, sin anuncios propios y sin servidor para datos del usuario.

## Ejecutar localmente

Necesitas Node.js 20+ (recomendado 22) y Python 3, o cualquier servidor estático. No hay paquetes que instalar. Desde la raíz:

```bash
npm start
```

Abre http://localhost:8080. También puedes usar `python3 -m http.server 8080 --directory dist`. No abras index.html mediante file://: los módulos ES requieren HTTP/HTTPS. Para GitHub Pages u otro hosting estático, publica el contenido de `dist/`.

## Publicar gratis en GitHub Pages

1. Crea un repositorio público llamado `beefy` en GitHub, sin README ni licencia adicionales.
2. Descomprime el ZIP y sube **el contenido** de la carpeta, incluidos los archivos ocultos, mediante Git:

   ```bash
   git init -b main
   git add .
   git commit -m "Beefy 3.0 — primera versión pública"
   git remote add origin https://github.com/TU_USUARIO/beefy.git
   git push -u origin main
   ```

3. En **Settings → Pages → Build and deployment → Source**, selecciona **GitHub Actions**.
4. En **Actions**, ejecuta el workflow `Test and deploy Beefy` si la primera ejecución falló antes de configurar Pages. El sitio quedará disponible en la URL que Pages indique (normalmente `https://TU_USUARIO.github.io/beefy/`).

El workflow verifica el código y publica solo `dist/`. Todos los recursos internos usan rutas relativas. No se necesita introducir ninguna clave en GitHub.

## Funciones

- Exploración de tendencias semanales y búsqueda en la API REST oficial de Audius.
- YouTube: selección editorial de videoclips, enlaces públicos de vídeo y playlists sin API key, reproductor visible y búsqueda opcional con YouTube Data API v3. Colección propia de enlaces, sin modificar la biblioteca existente.
- SoundCloud: selección de éxitos de artistas oficiales, reproductor incrustado oficial, búsqueda externa, importación de enlaces mediante oEmbed y colección local de enlaces separados. Sin credenciales de API adicionales.
- Filtros de género, información y enlace de cada canción a su página oficial.
- Reproducción HTML5 (pausa, anterior/siguiente, progreso, volumen, silencio, aleatorio, repetición y cola).
- Importación y arrastre de archivos locales; compatibilidad según códecs del navegador.
- Favoritos, historial, playlists: crear, renombrar, añadir/quitar canciones y eliminar.
- Metadatos de biblioteca en localStorage; archivos de audio del usuario en IndexedDB, sin subirlos.
- Diseño responsive, navegación móvil, atajo Ctrl/Cmd+K y espacio para reproducir/pausar.

## Arquitectura

- `dist/provider.js`: consultas a Audius y normalización de resultados. La reproducción siempre usa el endpoint oficial /tracks/{id}/stream. Excluye contenido que el proveedor identifica como privado, restringido o no reproducible. No intenta forzar acceso.
- `dist/youtube.js`: validación de enlaces, embeds oficiales de vídeos y playlists, controles nativos, consentimiento y configuración de clave durante la sesión. Se desmonta el iframe al cambiar de fuente, ocultar la pestaña o salir de la vista.
- `dist/youtube-catalog.json`: selección editorial de once enlaces públicos, con etiquetas breves; no contiene respuestas de APIs ni miniaturas.
- `dist/soundcloud.js`: interfaz opcional para SoundCloud; preserva el widget oficial y pausa el reproductor propio al abrirlo. Solo carga el iframe al seleccionar un enlace.
- `dist/soundcloud-catalog.json`: 12 enlaces públicos con etiquetas editoriales. El widget se resuelve en vivo mediante oEmbed al abrir cada enlace; no contiene archivos de sonido ni respuestas de oEmbed.
- `dist/player.js`: reproducción HTMLAudioElement, estado, cola y Media Session.
- `dist/storage.js`: persistencia local.
- `dist/state.js`: estado de la aplicación.
- `dist/app.js`: vistas y acciones.
- El catálogo Audius se consulta en directo; esta edición pública no distribuye la instantánea de metadatos anterior. Si Audius no responde, puedes seguir utilizando las fuentes restantes.
- `dist/assets/hero.png`: fotografía editorial generada para la identidad de Beefy, no una foto de un artista real.

## Configuración de YouTube (opcional)

1. En Beefy, abre YouTube y revisa la información de privacidad. Los enlaces públicos y el catálogo de selección funcionan sin credenciales.
2. Para buscar dentro de Beefy, habilita YouTube Data API v3 en https://console.cloud.google.com/apis/library/youtube.googleapis.com y crea una clave de API.
3. Restringe la clave a YouTube Data API v3 y a las webs autorizadas (por ejemplo, https://TU_USUARIO.github.io/* para GitHub Pages, sustituyendo TU_USUARIO por tu cuenta). No uses secretos OAuth.
4. Pega la clave en Configurar búsqueda integrada. Se conserva en sessionStorage, solo para la sesión de la pestaña, y las consultas se realizan directamente a Google. Los resultados de la API se mantienen en memoria. Puedes quitar la clave en cualquier momento.
5. Sin clave, el buscador abre YouTube en otra pestaña; copia un enlace de vídeo o playlist en Beefy.

## Fuentes y límites

Audius: https://docs.audius.co/api/ — la lectura pública y streaming dependen de sus condiciones, disponibilidad y límites. No se incluye una API key privada. Si el servicio la exige en el futuro, configura una aplicación propia siguiendo su documentación. Las pistas restringidas, de pago o no disponibles no forman parte del catálogo reproducible.
SoundCloud: https://developers.soundcloud.com/docs/oembed y https://developers.soundcloud.com/docs/api/html5-widget. El widget se ejecuta en una sección separada, con sus controles propios. La consulta abre el buscador oficial; no se utiliza una API de búsqueda no autorizada. SoundCloud puede ofrecer únicamente una vista previa, bloquear una pista o presentar publicidad, según el contenido y la región. La colección de enlaces se conserva localmente, separada de las listas nativas de Beefy; salir de la sección detiene el widget. Para una integración completa de búsqueda, SoundCloud requiere registrar una aplicación y una suscripción Artist Pro para las credenciales de desarrollador (https://developers.soundcloud.com/docs/api/register-app).

YouTube: https://developers.google.com/youtube/player_parameters y https://developers.google.com/youtube/terms/developer-policies/. Solo se usa el reproductor oficial visible, sin extraer audio, descargar vídeos, bloquear publicidad ni reproducir en segundo plano. Los anuncios, vídeos privados, bloqueos regionales, edades y permisos de reproducción externa dependen de YouTube. No se garantiza el catálogo de YouTube Music.

No prometemos acceso al catálogo de Spotify ni de otros servicios de pago. Spotify Web Playback SDK requiere una cuenta Premium para streaming; la Web API de metadatos no es una fuente de canciones completas (https://developer.spotify.com/documentation/web-playback-sdk/tutorials/getting-started). Por ello se retiró la antigua integración de Spotify, incluido el ID de ejemplo del proyecto original.

La biblioteca y las listas son por navegador y origen; no existe cuenta, sincronización entre dispositivos ni reproducción offline de Audius. Si se borran los datos del navegador, se pierde esa biblioteca. Los archivos originales del usuario nunca se eliminan del disco. Para distribución comercial, revisa las condiciones aplicables del proveedor y los derechos de contenido.

## Verificación

```bash
npm run check
npm test
```

Comprueba sintaxis y lógica de normalización de la API. Para las pruebas de audio, se necesita una red que permita acceder a Audius y un navegador compatible.

## Licencias y contribuciones

- Código: [MIT](LICENSE).
- Documentación y recursos originales: [CC BY 4.0](LICENSE-CC-BY-4.0.md), cuando existan derechos licenciables.
- [Avisos de terceros](THIRD_PARTY_NOTICES.md): las licencias de Beefy no se extienden a contenidos musicales, datos de API ni marcas de proveedores.
- [Privacidad](dist/privacy.html) y [cómo contribuir](CONTRIBUTING.md).

Antes de publicar, verifica que tienes derecho a licenciar las aportaciones originales y, si lo deseas, cambia la atribución genérica «Beefy contributors» por tu nombre o el de tu organización.
