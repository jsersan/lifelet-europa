# lifelet-europa

**Selector geográfico de Europa sobre Leaflet: país → región → ciudad, con marcadores y vuelo de cámara.**

Una app estática de una sola página que pinta un mapa de Europa y permite filtrar la geografía en cascada. Al elegir un país se dibujan sus ciudades y el mapa encuadra sus límites; al elegir una región se sustituyen por las de esa región; al elegir una ciudad queda un único marcador con su popup abierto. Los datos (50 países, 159 regiones y 329 ciudades) viven en un JSON local, así que no hay backend ni claves de API.

- Frontend: HTML5 + CSS + JavaScript vanilla, sin frameworks ni build
- Mapa: Leaflet 1.9.4 desde unpkg, teselas de OpenStreetMap
- Datos: `assets/geodata.json` (100 KB) con `PAISES`, `REGIONES` y `CIUDADES`
- UI: cabecera fija, barra lateral con tres selects, tarjeta de información, leyenda y mapa a pantalla completa
- Estado: demo/ejercicio (un único commit), sin tests

> El nombre del repositorio y el de la interfaz no coinciden: el título de la página y el logo dicen "GeoSelector Europa". No hay ninguna relación con servicios de terceros más allá de Leaflet, las teselas de OSM y Google Fonts.

## Tabla de contenidos

- [Características](#características)
- [Stack y arquitectura](#stack-y-arquitectura)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Datos geográficos](#datos-geográficos)
- [Cómo funciona](#cómo-funciona)
- [Interfaz](#interfaz)
- [Requisitos](#requisitos)
- [Puesta en marcha](#puesta-en-marcha)
- [Uso](#uso)
- [Personalización](#personalización)
- [Pruebas manuales](#pruebas-manuales)
- [Solución de problemas](#solución-de-problemas)
- [Rendimiento y servicios externos](#rendimiento-y-servicios-externos)
- [Seguridad y privacidad](#seguridad-y-privacidad)
- [Accesibilidad](#accesibilidad)
- [Limitaciones y próximos pasos](#limitaciones-y-próximos-pasos)
- [Contribuir](#contribuir)
- [Licencia](#licencia)

## Características

- **Cascada de tres niveles** con selects dependientes: país habilita región, región habilita ciudad; al retroceder se limpian y deshabilitan los inferiores.
- **Marcadores por nivel con color propio**: azul para las ciudades del país, verde para las de la región, rojo para la ciudad elegida.
- **Encuadre automático**: `flyToBounds` con los límites del país o de la región, y `flyTo` a zoom 13 sobre la ciudad.
- **Popup automático**: al seleccionar una ciudad se abre su popup 1,2 s después del vuelo.
- **Contadores**: la cabecera muestra "N pines" y la tarjeta lateral el número de marcadores dibujados en ese momento.
- **Migas de estado en el mapa**: barra inferior con el número de ciudades del ámbito actual o el nombre de la ciudad.
- **Indicador de zoom** en la esquina que se actualiza con `zoomend`.
- **Reset doble**: botón Restablecer y enlace "Inicio" de la cabecera devuelven todo al estado inicial.
- **Iconos SVG propios** generados con `L.divIcon`, sin ficheros de imagen ni plugin de iconos.
- **Sin claves ni backend**: un `fetch` a un JSON estático y nada más.

## Stack y arquitectura

| Capa | Tecnología | Notas |
| --- | --- | --- |
| Marcado | HTML5 | `index.html`, 127 líneas; cabecera, sidebar y contenedor `#map` |
| Estilos | CSS3 con custom properties | `css/styles.css`, 219 líneas; layout fijo con `overflow: hidden` |
| Lógica | JavaScript vanilla | `script/app.js`, 291 líneas; sin módulos |
| Mapa | Leaflet 1.9.4 (unpkg) | `L.map`, `tileLayer`, `layerGroup`, `divIcon`, `flyTo`, `flyToBounds` |
| Teselas | OpenStreetMap estándar | `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`, con atribución |
| Datos | JSON local | `assets/geodata.json`, cargado con `fetch` relativo |
| Fuentes | Google Fonts (Source Sans 3, Source Code Pro) | Requiere red; hay fallback del sistema |

```mermaid
flowchart TD
    A["fetch('assets/geodata.json')"] -->|ok| B["PAISES / REGIONES / CIUDADES"]
    A -->|error| Z["Aviso en #hintBar"]
    B --> C["initApp()"]
    C --> D["Rellena #selPais ordenado por nombre"]
    D --> E["change país"]
    E --> F["Marcadores azules del país + flyToBounds"]
    F --> G["change región"]
    G --> H["Marcadores verdes de la región + flyToBounds"]
    H --> I["change ciudad"]
    I --> J["Marcador rojo + flyTo z13 + popup a 1,2 s"]
    E --> K["Reset: #btnReset o #btnHome"]
    G --> K
    I --> K
    K --> L["Vuelve a [50.5, 10] z4, sin marcadores"]
```

El mapa se crea al evaluar el script, antes de que llegue el JSON: si el `fetch` falla, el mapa y las teselas siguen funcionando y solo se pierde el selector, con el aviso en la barra inferior.

## Estructura del proyecto

```text
lifelet-europa/
├── index.html              # Cabecera, sidebar con selects, tarjeta, leyenda y #map
├── css/
│   └── styles.css          # Variables, header fijo, sidebar de 270 px, popups, overlays
├── script/
│   └── app.js              # Inicialización del mapa, iconos, cascada, vuelos y reset
├── assets/
│   └── geodata.json        # 50 países, 159 regiones, 329 ciudades (100 KB, indentado)
├── .DS_Store               # Artefacto de macOS, no debería estar versionado
└── README.md
```

| Fichero | Líneas | Responsabilidad |
| --- | --- | --- |
| `index.html` | 127 | Estructura y textos fijos; carga Leaflet y `app.js` al final del `body` |
| `css/styles.css` | 219 | Paleta y layout; `html, body` al 100 % con `overflow: hidden` |
| `script/app.js` | 291 | Mapa, iconos, `addMarkers`, `setInfo`, `setHint`, cascada de eventos, reset y `fetch` |
| `assets/geodata.json` | 5615 | Datos: tres arrays con ids de cadena |

Dos restos que conviene saber que están ahí:

- `.DS_Store` está versionado y debería ignorarse.
- `index.html` incluye, después de `</html>`, un bloque `<section class="tech-section leaflet">` con una tarjeta de portfolio que enlaza a `txemaserrano.com` y usa clases (`.projects-grid`, `.project-card`, `.view-button`, `.tech-*`) que no existen en `styles.css`. Como el `body` no hace scroll, no se ve, pero es marcado muerto y contiene la errata "Leafllet".

## Datos geográficos

`assets/geodata.json` es un objeto con tres claves, cada una un array de objetos.

| Clave | Elementos | Campos |
| --- | --- | --- |
| `PAISES` | 50 | `id`, `nombre`, `lat`, `lng`, `zoom`, `bounds` |
| `REGIONES` | 159 | `id`, `pais`, `nombre`, `lat`, `lng`, `bounds` |
| `CIUDADES` | 329 | `id`, `region`, `nombre`, `lat`, `lng` |

Ejemplos reales de cada tipo:

```json
{ "id": "es", "nombre": "España", "lat": 40.4, "lng": -3.7, "zoom": 6,
  "bounds": [[35.9, -9.5], [43.9, 4.5]] }

{ "id": "es-pv", "pais": "es", "nombre": "País Vasco", "lat": 43, "lng": -2.6,
  "bounds": [[42.6, -3.5], [43.5, -1.7]] }

{ "id": "es-bil", "region": "es-pv", "nombre": "Bilbao", "lat": 43.263, "lng": -2.935 }
```

Relaciones y formato:

| Aspecto | Valor |
| --- | --- |
| Jerarquía | `CIUDADES.region` → `REGIONES.id`; `REGIONES.pais` → `PAISES.id` |
| Tipo de los ids | Cadena en los tres arrays (`"es"`, `"es-pv"`, `"es-bil"`) |
| `bounds` | `[[sur, oeste], [norte, este]]`, en grados, presente en los 50 países y las 159 regiones |
| `zoom` | Solo en países; es el nivel de respaldo si faltara `bounds` |
| Coordenadas | Dentro de rango: latitud 34,68–69,65, longitud −21,94–50,15; ningún par vacío ni `0,0` |

Integridad comprobada sobre el fichero actual:

- 0 regiones huérfanas y 0 ciudades huérfanas: todas las referencias apuntan a un id existente.
- 0 países sin regiones y 0 países sin ciudades; 0 regiones sin ciudades. Ningún select se queda vacío por falta de datos.
- 0 ids duplicados en los tres arrays.
- Cobertura desigual: España tiene 20 ciudades, Reino Unido 17, Italia y Francia 13, Grecia y Alemania 11, y el mínimo son 3 por país. El listado de regiones no es exhaustivo ni uniforme: usa abreviaturas ("C. Valenciana") y nombres de país con matices ("Rusia (parte europea)", "Turquía (parte europea)").
- Hay nombres de ciudad repetidos en países distintos (por ejemplo "Brest"); no es un problema porque la clave es el `id`, y la lista de ciudades siempre está acotada por región.

Importante si tocas los datos: la cascada compara con igualdad estricta (`p.id === pid`, `r.pais === pid`, `c.region === rid`), y `select.value` siempre es cadena. Si cambias los ids a números, la comparación falla y los selects quedan sin opciones.

## Cómo funciona

Orden de arranque:

1. Se crea el mapa en `#map` con centro `[50.5, 10.0]` y zoom 4, se añade la capa de teselas OSM y se registra `zoomend` para el indicador.
2. Se declara el `layerGroup` de marcadores y el estado (`currentPais`, `currentRegion`, `currentCiudad`).
3. Se hace `fetch('assets/geodata.json')`; al resolver se asignan los tres arrays y se llama a `initApp()`.
4. `initApp` rellena `#selPais` con los 50 países ordenados con `localeCompare(..., 'es')` y registra los listeners.

Cada nivel de la cascada:

| Nivel | Qué se pinta | Marcadores | Cámara | Textos |
| --- | --- | --- | --- | --- |
| País | Regiones del país en `#selRegion` | Todas las ciudades del país en azul (`#1e9bd7`) | `flyToBounds` de `bounds` del país, padding 30 | `N ciudades en PAÍS — elige una región` |
| Región | Ciudades de la región en `#selCiudad` | Ciudades de la región en verde (`#2ecc71`) | `flyToBounds` de la región, padding 50 | `N ciudades en REGIÓN — elige una ciudad` |
| Ciudad | — | Solo la ciudad en rojo (`#e74c3c`) | `flyTo` a zoom 13 | `📍 CIUDAD` |
| País vacío | Región y ciudad deshabilitadas | Se limpian | `flyTo` al centro inicial z4 | `Selecciona un país para comenzar` |
| Región vacía | Ciudad deshabilitada | Vuelven las del país en azul | `flyToBounds` del país | Como el nivel país |
| Ciudad vacía | — | Vuelven las de la región en verde | No mueve la cámara | `N ciudades en REGIÓN` (sin "elige una ciudad") |

Detalles que no se ven a simple vista:

- **El contador no es "ciudades del país"**: `addMarkers` llama a `updateBadge(cities.length)` con lo que acaba de dibujar, así que al elegir ciudad la cabecera pasa a "1 pin" y `#infoCount` a `1`.
- **El popup se abre con retardo**: `setTimeout(..., 1200)` recorre el `layerGroup` y abre los popups de lo que haya en ese momento; si cambias de selección dentro de ese segundo, se abrirán los popups de la nueva capa.
- **Los `fallbacks` por coordenadas están muertos con los datos actuales**: como todos los países y regiones tienen `bounds`, las ramas `flyTo([lat, lng], zoom)` no se ejecutan; `PAISES.zoom` y `REGIONES.lat/lng` solo se usarían si faltara `bounds`.
- **La leyenda está duplicada respecto al código**: los colores viven como hex en `app.js` y también como variables CSS (`--pin-country`, `--pin-region`, `--pin-city`) que el JS no lee.
- **Los marcadores no sincronizan los selects**: hacer clic en un pin solo abre su popup; no cambia ciudad, ni la tarjeta de información, ni la cámara.
- **Búsquedas lineales**: para listar las ciudades de un país se hace `REGIONES.find` por cada ciudad, y `addMarkers` vuelve a buscar región y país por cada marcador. Con estos volúmenes es irrelevante, pero no escala.
- **Iconos con el mismo id de filtro**: cada SVG generado incluye `<filter id="s">`, así que hay ids repetidos en el DOM; los navegadores lo toleran, pero es HTML inválido en sentido estricto.

Funciones de `app.js`:

| Función | Entrada | Efecto |
| --- | --- | --- |
| `makeIcon(color, size)` | color y tamaño | Devuelve un `L.divIcon` con un pin SVG y sombra |
| `clearMarkers()` | — | Vacía el `layerGroup` |
| `addMarkers(cities, color, labelPrefix)` | lista de ciudades | Crea un marcador por ciudad con popup y actualiza contadores |
| `updateBadge(n)` | número | Escribe "N pin/pines" y `#infoCount` |
| `setInfo(pais, region, ciudad)` | tres textos o `null` | Rellena la tarjeta lateral y aplica la clase `none` |
| `setHint(txt)` | texto | Escribe en la barra inferior del mapa |
| `initApp()` | — | Rellena selects, registra eventos y define `resetAll` |
| `resetAll()` | — | Vuelve al estado inicial y centra el mapa |

## Interfaz

| Zona | Elementos | Contenido |
| --- | --- | --- |
| Cabecera | `.logo`, `#btnHome`, `#pinBadge` | "🌍 GeoSelector Europa", enlace "Inicio", contador de pines |
| Sidebar | `#selPais`, `#selRegion`, `#selCiudad` | Selects de la cascada; los dos últimos arrancan `disabled` |
| Sidebar | `.info-card` | País, región, ciudad (con `—` cuando no hay valor) y número de pines |
| Sidebar | `.legend` | Tres puntos de color con su significado |
| Sidebar | `#btnReset` | "↺ Restablecer", deshabilitado hasta que hay selección |
| Mapa | `#map`, `#zoomIndicator`, `#hintBar` | Leaflet, "Zoom: N" y mensajes de estado |

Textos de la barra inferior, tal cual:

| Situación | Texto |
| --- | --- |
| Inicio, reset o país vacío | `Selecciona un país para comenzar` |
| País elegido | `N ciudades en PAÍS — elige una región` |
| Región elegida | `N ciudades en REGIÓN — elige una ciudad` |
| Ciudad elegida | `📍 CIUDAD` |
| Ciudad vacía | `N ciudades en REGIÓN` |
| Fallo de `fetch` | `⚠️ Error al cargar los datos geográficos. Comprueba que geodata.json está accesible.` |

El layout es fijo: cabecera de 48 px, sidebar de 270 px y mapa ocupando el resto, con `html, body` a `height: 100%` y `overflow: hidden`. No hay media queries ni botón para plegar la sidebar, así que en pantallas estrechas el mapa se queda con muy poco ancho. El indicador de zoom solo se actualiza en `zoomend`: el valor inicial "Zoom: 4" está escrito a mano en el HTML.

## Requisitos

| Componente | Detalle |
| --- | --- |
| Navegador | Cualquiera con `fetch`, `Promise`, `classList` y `Element.remove`; sin soporte para `fetch` no carga el JSON |
| Red | unpkg (Leaflet), teselas de OSM y Google Fonts; sin red el mapa queda en blanco o sin estilos |
| Servidor | Necesario: `fetch` a un fichero local falla con `file://` en la mayoría de navegadores |
| Node, npm, PHP, base de datos | No se necesitan |

No hay `package.json` ni build: lo que hay en el repo es lo que se sirve.

## Puesta en marcha

1. Clona el repositorio:

   ```bash
   git clone https://github.com/jsersan/lifelet-europa.git
   cd lifelet-europa
   ```

2. Sirve la carpeta por HTTP:

   ```bash
   python3 -m http.server 8000
   ```

3. Abre `http://localhost:8000/` y elige un país. Si abres `index.html` con doble clic, el mapa aparece pero los selects se quedan vacíos y la barra inferior muestra el aviso de error, porque el navegador bloquea el `fetch` desde `file://`.

Despliegue: cualquier hosting estático. Las rutas son relativas (`css/styles.css`, `script/app.js`, `assets/geodata.json`), así que funciona también en un subdirectorio.

## Uso

1. La vista arranca centrada en Europa, sin marcadores y con solo el select de país activo.
2. Elige un país: se dibujan sus ciudades en azul, el mapa encuadra el país y aparece el número de ciudades.
3. Elige una región: se sustituyen los marcadores por los verdes de esa región y la cámara se acerca a sus límites.
4. Elige una ciudad: queda un único pin rojo, la cámara vuela a zoom 13 y el popup se abre al cabo de un segundo.
5. Pulsa un pin para ver nombre, región y país en el popup.
6. Usa "↺ Restablecer" o "Inicio" para volver al estado inicial; la selección no se guarda en la URL ni en el almacenamiento.

No hay forma de seleccionar una ciudad desde el mapa ni de buscar por texto: la única entrada es la cascada de selects.

## Personalización

| Qué cambiar | Dónde |
| --- | --- |
| Centro y zoom iniciales | `L.map('map', { center: [50.5, 10.0], zoom: 4 })` y los mismos valores en `resetAll` y en el `flyTo` de país vacío; además el texto "Zoom: 4" del HTML |
| Colores de los pines | Los hex de las llamadas `addMarkers(..., '#1e9bd7' / '#2ecc71' / '#e74c3c')` y, si quieres coherencia, las variables `--pin-*` y la leyenda del HTML |
| Proveedor de teselas | La URL de `L.tileLayer`; cambia también `attribution` y revisa las condiciones del proveedor |
| Zoom de ciudad | El `13` del `flyTo` en el evento de `#selCiudad` |
| Retardo del popup | Los `1200` ms del `setTimeout` |
| Datos | `assets/geodata.json`; mantén ids de cadena, `bounds` en `[[sur, oeste], [norte, este]]` y las referencias `region`/`pais` |
| Tamaño de la sidebar | `--sidebar-w` en `css/styles.css` |

Si añades países o regiones sin `bounds`, se usarán las ramas de respaldo con `lat`, `lng` y `zoom`; en regiones el respaldo usa zoom 9 fijo.

## Pruebas manuales

No hay tests automatizados. Comprobaciones útiles:

| # | Caso | Resultado esperado |
| --- | --- | --- |
| 1 | Cargar la página | Mapa de Europa, 50 países en el select, región y ciudad deshabilitadas, "0 pines" |
| 2 | Elegir España | Pines azules, cámara encuadrando la península, "20 ciudades en España — elige una región" |
| 3 | Elegir una región | Pines verdes solo de esa región, cámara más cerca, ciudad habilitada |
| 4 | Elegir una ciudad | Un pin rojo, zoom 13, popup abierto al segundo, contador a "1 pin" |
| 5 | Volver a "Seleccione Ciudad" | Vuelven los pines verdes de la región; la cámara no se mueve |
| 6 | Volver a "Seleccione Región" | Vuelven los azules del país y el encuadre del país |
| 7 | Volver a "Seleccione País" | Sin pines, cámara a Europa, contador a 0, Restablecer deshabilitado |
| 8 | Pulsar Inicio con selección | Mismo resultado que Restablecer |
| 9 | Hacer zoom manual | El indicador cambia con el nivel |
| 10 | Abrir con `file://` | Mapa visible, selects vacíos y aviso de error en la barra inferior |
| 11 | Renombrar `geodata.json` | Mapa y teselas siguen; aviso de error; sin selects |

Comprobación rápida de los datos sin abrir la app:

```bash
python3 -c "import json;d=json.load(open('assets/geodata.json'));print(len(d['PAISES']),len(d['REGIONES']),len(d['CIUDADES']))"
```

## Solución de problemas

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| El select de país está vacío y sale el aviso de error | `geodata.json` no se sirve (404) o se abrió como `file://` | Sirve por HTTP y comprueba `assets/geodata.json` en la pestaña Network |
| `L is not defined` | Leaflet no cargó (unpkg bloqueado o sin red) | Revisa la petición al CDN; como alternativa, aloja `leaflet.js` y `leaflet.css` en el repo |
| Mapa en gris, sin calles | Teselas de OSM bloqueadas o sin red | Comprueba las peticiones a `tile.openstreetmap.org`; prueba otro proveedor |
| El mapa no se ve, solo la sidebar | Altura del contenedor o CSS no aplicado | `#map` necesita altura; `html, body` y `.map-wrap` la definen al 100 % |
| Al elegir país no aparece ninguna región | Los ids del JSON no son cadenas | Mantén ids de tipo cadena: la comparación es estricta |
| "0 ciudades" en un país | El país no tiene ciudades enlazadas por `region` | Revisa las referencias en `geodata.json` |
| El popup no se abre | Cambiaste de selección antes de 1,2 s, o el marcador no está en la capa actual | Espera al retardo o baja el `setTimeout` |
| El contador marca 1 al elegir ciudad | Es el número de marcadores dibujados, no de ciudades del país | Comportamiento actual; ver próximos pasos |
| La página no hace scroll | `overflow: hidden` en `html, body` | Es intencionado: es un layout de app a pantalla completa |
| En móvil el mapa es muy estrecho | Sidebar fija de 270 px sin media queries | Plegar la sidebar o añadir un breakpoint |

## Rendimiento y servicios externos

- **Teselas de OSM**: se usa el servidor público de OpenStreetMap, pensado para uso ligero y con atribución visible. Para tráfico real hay que usar un proveedor de teselas propio o comercial.
- **Marcadores**: como máximo se dibujan las ciudades de un país (20 en el caso de España). No hay `clustering` ni `canvas`; con muchos más datos convendría un plugin como `Leaflet.markercluster`.
- **Datos en memoria**: 329 ciudades y 159 regiones se cargan de golpe en un JSON de 100 KB, con indentación; minificarlo reduce el peso.
- **Búsquedas lineales repetidas** en cada cambio de select: aceptable a este tamaño, evitable con índices (`Map` por id y por padre).
- **Tres dependencias externas** (unpkg, OSM, Google Fonts): sin red, la app degrada a un mapa vacío y sin tipografías; el selector depende del JSON local, que sí es propio.

## Seguridad y privacidad

| Punto | Situación actual | Recomendación |
| --- | --- | --- |
| Claves y datos personales | No hay claves ni datos de usuario; no se envía nada propio a ningún servidor | Sin cambios |
| Terceros | Las peticiones a OSM, unpkg y Google Fonts exponen IP y `User-Agent` | Valora alojar Leaflet y las fuentes; usa un proveedor de teselas acordado |
| Cadena de suministro | Leaflet se carga desde unpkg sin `integrity` | Fijar versión con SRI o servir los ficheros desde el repo |
| HTML en popups | `bindPopup` recibe HTML construido con los nombres del JSON | Con datos locales es seguro; si el JSON pasa a ser externo o editable, escapa o usa nodos |
| Enlaces salientes | El bloque suelto tras `</html>` enlaza a `txemaserrano.com` con `target="_blank"` | Eliminar el bloque o añadir `rel="noopener"` |
| Contenido embebido | No hay `iframe` ni `eval` | Sin cambios |

No hay cookies, ni analítica, ni almacenamiento local: recargar equivale a empezar de cero.

## Accesibilidad

- Los tres selects tienen `label for` correcto, y los estados `disabled` comunican la dependencia.
- La cabecera usa enlaces sin `href` (`#btnHome`, `.logo` con `#`), que no son accesibles por teclado ni anuncian su función; conviene `<button>`.
- Los pines del mapa son enfocables, pero la app no ofrece una lista alternativa de ciudades ni anuncia la selección; la vía útil sigue siendo la de los selects.
- Los cambios de estado (contador, tarjeta, barra inferior) no se anuncian con `aria-live`.
- El contraste de los textos sobre la cabecera azul y de la leyenda no se ha auditado.
- Los mensajes usan emoji (📍, ⚠️, 🌍) dentro del texto, lo que algunos lectores de pantalla leen de forma literal.

## Limitaciones y próximos pasos

Limitaciones conocidas:

- Sin `LICENSE`, sin tests, sin lint y sin build; un único commit.
- `.DS_Store` versionado y bloque `<section>` muerto al final de `index.html`.
- Sin media queries ni sidebar plegable: en móvil el mapa queda muy estrecho.
- El contador de pines mide marcadores dibujados, no el ámbito seleccionado; al elegir ciudad baja a 1.
- Hacer clic en un marcador no actualiza selects, tarjeta ni cámara.
- Los `fallbacks` por `lat/lng/zoom` son código muerto con los datos actuales.
- Colores de pin duplicados entre JS y CSS, y leyenda escrita a mano.
- Popup con retardo fijo y posible carrera si se cambia de selección rápido.
- Búsquedas lineales en cada interacción y sin índices.
- Datos no exhaustivos ni homogéneos (abreviaturas, partes de país, cobertura de 3 a 20 ciudades).
- Sin persistencia de la selección ni enlaces profundos (`?pais=es&region=es-pv`).
- Dependencia de tres servicios externos sin copia local.

Ideas para continuar:

1. Construir índices `Map` por `id`, por `pais` y por `region` al cargar y eliminar los `find` repetidos.
2. Separar el render en una función única (`renderLevel`) para no repetir bloques entre país, región y ciudad.
3. Sincronizar mapa y selects: clic en marcador selecciona la ciudad y actualiza tarjeta y cámara.
4. Contador real del ámbito (ciudades del país o de la región) además del número de pines.
5. Sidebar plegable y media queries; versión móvil usable.
6. Estado en la URL y opción de compartir una selección.
7. Cargar Leaflet y las fuentes en local, y añadir `integrity` si se mantiene el CDN.
8. Limpiar el marcado muerto, borrar `.DS_Store`, añadir `.gitignore` y `LICENSE`.
9. Tests de las funciones puras (filtrado por país y región) y un test de humo con Playwright.

## Contribuir

1. Haz fork y crea una rama descriptiva (`feat/sidebar-movil`, `fix/indices`).
2. Si tocas datos, mantén los ids de cadena y comprueba que no quedan referencias huérfanas.
3. Prueba los casos de [Pruebas manuales](#pruebas-manuales) que afecten a tu cambio.
4. Abre el PR contra `main` explicando el qué y el porqué.

Los issues del repositorio están habilitados para dudas y propuestas.

## Licencia

El repositorio no incluye un archivo de licencia propio, así que el código de la aplicación no concede permiso explícito de uso, modificación ni redistribución más allá de lo que permita la plataforma. Las piezas de terceros conservan la suya: Leaflet 1.9.4 se distribuye bajo licencia BSD-2-Clause, y los datos y teselas de OpenStreetMap requieren atribución (la capa la incluye como "© OpenStreetMap contributors") y respetar su política de uso de teselas. Si vas a reutilizar el proyecto, contacta con el autor o añade una licencia propia; MIT encaja con el tamaño del código.

Autor: [jsersan](https://github.com/jsersan) · Repositorio: [github.com/jsersan/lifelet-europa](https://github.com/jsersan/lifelet-europa)
