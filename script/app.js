// ═══════════════════════════════════════════════════════════════
//  MAP INIT  (se inicializa de inmediato, no depende del JSON)
// ═══════════════════════════════════════════════════════════════
const map = L.map('map', {
    center: [50.5, 10.0],
    zoom: 4,
    zoomControl: true,
    attributionControl: true,
});

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

map.on('zoomend', () => {
    document.getElementById('zoomIndicator').textContent = `Zoom: ${map.getZoom()}`;
});

// ═══════════════════════════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════════════════════════
let markersLayer = L.layerGroup().addTo(map);
let currentPais   = null;
let currentRegion = null;
let currentCiudad = null;

// Referencias globales a los datos (se rellenan tras el fetch)
let PAISES   = [];
let REGIONES = [];
let CIUDADES = [];

// ═══════════════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════════════
function makeIcon(color, size = 10) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 32" width="${size * 2.2}" height="${size * 3}">
      <filter id="s"><feDropShadow dx="0" dy="1.5" stdDeviation="1.5" flood-opacity=".3"/></filter>
      <g filter="url(#s)">
        <path d="M12 0C6.48 0 2 4.48 2 10c0 7.5 10 20 10 20S22 17.5 22 10C22 4.48 17.52 0 12 0z" fill="${color}"/>
        <circle cx="12" cy="10" r="4.5" fill="white" opacity=".9"/>
      </g>
    </svg>`;
    return L.divIcon({
        html: svg,
        className: '',
        iconSize: [size * 2.2, size * 3],
        iconAnchor: [size * 1.1, size * 3],
        popupAnchor: [0, -size * 3],
    });
}

function clearMarkers() {
    markersLayer.clearLayers();
}

function addMarkers(cities, color, labelPrefix = '') {
    cities.forEach(c => {
        const icon   = makeIcon(color);
        const region = REGIONES.find(r => r.id === c.region);
        const pais   = PAISES.find(p => p.id === region?.pais);
        const popupHtml = `
        <div class="popup-inner">
          <h3>${c.nombre}</h3>
          <p>${region ? region.nombre : ''} · ${pais ? pais.nombre : ''}</p>
          <span class="pop-tag" style="background:${color}">${labelPrefix || pais?.nombre || ''}</span>
        </div>`;
        L.marker([c.lat, c.lng], { icon })
            .addTo(markersLayer)
            .bindPopup(popupHtml, { maxWidth: 280 });
    });
    updateBadge(cities.length);
}

function updateBadge(n) {
    document.getElementById('pinBadge').textContent = `${n} ${n === 1 ? 'pin' : 'pines'}`;
    document.getElementById('infoCount').textContent = n;
}

function setInfo(pais, region, ciudad) {
    const setVal = (id, val) => {
        const el = document.getElementById(id);
        el.textContent = val || '—';
        el.className = val ? 'info-val' : 'info-val none';
    };
    setVal('infoPais',   pais);
    setVal('infoRegion', region);
    setVal('infoCiudad', ciudad);
}

function setHint(txt) {
    document.getElementById('hintBar').textContent = txt;
}

// ═══════════════════════════════════════════════════════════════
//  INIT APP  (se llama tras cargar el JSON)
// ═══════════════════════════════════════════════════════════════
function initApp() {

    // ── POPULATE SELECTS ─────────────────────────────────────
    const selPais   = document.getElementById('selPais');
    const selRegion = document.getElementById('selRegion');
    const selCiudad = document.getElementById('selCiudad');
    const btnReset  = document.getElementById('btnReset');

    [...PAISES]
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
        .forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.textContent = p.nombre;
            selPais.appendChild(opt);
        });

    // ── EVENTS – PAÍS ────────────────────────────────────────
    selPais.addEventListener('change', () => {
        const pid = selPais.value;
        currentPais = PAISES.find(p => p.id === pid) || null;

        selRegion.innerHTML = '<option value="">Seleccione Región</option>';
        selRegion.disabled  = !currentPais;
        selCiudad.innerHTML = '<option value="">Seleccione Ciudad</option>';
        selCiudad.disabled  = true;
        currentRegion = null;
        currentCiudad = null;
        clearMarkers();

        if (!currentPais) {
            setInfo(null, null, null);
            updateBadge(0);
            map.flyTo([50.5, 10.0], 4, { duration: 1.2 });
            setHint('Selecciona un país para comenzar');
            btnReset.disabled = true;
            return;
        }

        const regsForPais = REGIONES
            .filter(r => r.pais === pid)
            .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
        regsForPais.forEach(r => {
            const opt = document.createElement('option');
            opt.value = r.id;
            opt.textContent = r.nombre;
            selRegion.appendChild(opt);
        });

        const paisCities = CIUDADES.filter(c => {
            const reg = REGIONES.find(r => r.id === c.region);
            return reg && reg.pais === pid;
        });

        addMarkers(paisCities, '#1e9bd7', currentPais.nombre);
        setInfo(currentPais.nombre, null, null);
        setHint(`${paisCities.length} ciudades en ${currentPais.nombre} — elige una región`);

        if (currentPais.bounds) {
            map.flyToBounds(currentPais.bounds, { duration: 1.2, padding: [30, 30] });
        } else {
            map.flyTo([currentPais.lat, currentPais.lng], currentPais.zoom, { duration: 1.2 });
        }

        btnReset.disabled = false;
    });

    // ── EVENTS – REGIÓN ──────────────────────────────────────
    selRegion.addEventListener('change', () => {
        const rid = selRegion.value;
        currentRegion = REGIONES.find(r => r.id === rid) || null;

        selCiudad.innerHTML = '<option value="">Seleccione Ciudad</option>';
        selCiudad.disabled  = !currentRegion;
        currentCiudad = null;
        clearMarkers();

        if (!currentRegion) {
            if (currentPais) {
                const paisCities = CIUDADES.filter(c => {
                    const reg = REGIONES.find(r => r.id === c.region);
                    return reg && reg.pais === currentPais.id;
                });
                addMarkers(paisCities, '#1e9bd7', currentPais.nombre);
                setInfo(currentPais.nombre, null, null);
                setHint(`${paisCities.length} ciudades en ${currentPais.nombre} — elige una región`);
                if (currentPais.bounds) map.flyToBounds(currentPais.bounds, { duration: 1, padding: [30, 30] });
            }
            return;
        }

        const regCities = CIUDADES
            .filter(c => c.region === rid)
            .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
        regCities.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = c.nombre;
            selCiudad.appendChild(opt);
        });

        addMarkers(regCities, '#2ecc71', currentRegion.nombre);
        setInfo(currentPais?.nombre, currentRegion.nombre, null);
        setHint(`${regCities.length} ciudades en ${currentRegion.nombre} — elige una ciudad`);

        if (currentRegion.bounds) {
            map.flyToBounds(currentRegion.bounds, { duration: 1, padding: [50, 50] });
        } else {
            map.flyTo([currentRegion.lat, currentRegion.lng], 9, { duration: 1 });
        }
    });

    // ── EVENTS – CIUDAD ──────────────────────────────────────
    selCiudad.addEventListener('change', () => {
        const cid = selCiudad.value;
        currentCiudad = CIUDADES.find(c => c.id === cid) || null;

        if (!currentCiudad) {
            if (currentRegion) {
                clearMarkers();
                const regCities = CIUDADES.filter(c => c.region === currentRegion.id);
                addMarkers(regCities, '#2ecc71', currentRegion.nombre);
                setInfo(currentPais?.nombre, currentRegion.nombre, null);
                setHint(`${regCities.length} ciudades en ${currentRegion.nombre}`);
            }
            return;
        }

        clearMarkers();
        addMarkers([currentCiudad], '#e74c3c', currentCiudad.nombre);
        setInfo(currentPais?.nombre, currentRegion?.nombre, currentCiudad.nombre);
        setHint(`📍 ${currentCiudad.nombre}`);
        map.flyTo([currentCiudad.lat, currentCiudad.lng], 13, { duration: 1 });

        setTimeout(() => {
            markersLayer.eachLayer(m => m.openPopup());
        }, 1200);
    });

    // ── RESET ────────────────────────────────────────────────
    function resetAll() {
        selPais.value   = '';
        selRegion.innerHTML = '<option value="">Seleccione Región</option>';
        selRegion.disabled  = true;
        selCiudad.innerHTML = '<option value="">Seleccione Ciudad</option>';
        selCiudad.disabled  = true;
        currentPais = null; currentRegion = null; currentCiudad = null;
        clearMarkers();
        updateBadge(0);
        setInfo(null, null, null);
        setHint('Selecciona un país para comenzar');
        btnReset.disabled = true;
        map.flyTo([50.5, 10.0], 4, { duration: 1.2 });
    }

    btnReset.addEventListener('click', resetAll);
    document.getElementById('btnHome').addEventListener('click', resetAll);
}

// ═══════════════════════════════════════════════════════════════
//  LOGO FONT — Bootstrap system-ui stack
// ═══════════════════════════════════════════════════════════════
(function () {
    const style = document.createElement('style');
    style.textContent = `
        .app-header .logo {
            font-family: system-ui, -apple-system, "Segoe UI", Roboto,
                         "Helvetica Neue", Arial, "Noto Sans",
                         "Liberation Sans", sans-serif !important;
            font-weight: 600 !important;
            font-size: 1.1em !important;
        }
    `;
    document.head.appendChild(style);
})();

// ═══════════════════════════════════════════════════════════════
//  FETCH GEODATA → INIT
// ═══════════════════════════════════════════════════════════════
fetch('assets/geodata.json')
    .then(response => {
        if (!response.ok) throw new Error(`Error cargando geodata.json: ${response.status}`);
        return response.json();
    })
    .then(data => {
        PAISES   = data.PAISES;
        REGIONES = data.REGIONES;
        CIUDADES = data.CIUDADES;
        initApp();
    })
    .catch(err => {
        console.error(err);
        document.getElementById('hintBar').textContent =
            '⚠️ Error al cargar los datos geográficos. Comprueba que geodata.json está accesible.';
    });