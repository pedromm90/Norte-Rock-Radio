// ==========================================
// 1. LOGO RADIAL GENÉRICO (SVG DINÁMICO)
// ==========================================
const GENERIC_RADIO_LOGO = `
<svg viewBox="0 0 200 200" xmlns="http://w3.org">
    <defs>
        <linearGradient id="radioGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#242424"/>
            <stop offset="100%" stop-color="#101010"/>
        </linearGradient>
    </defs>
    <rect width="200" height="200" fill="url(#radioGrad)"/>
    <!-- Ondas radiales -->
    <circle cx="100" cy="95" r="65" fill="none" stroke="#b8b8b8" stroke-width="3" stroke-opacity="0.25"/>
    <circle cx="100" cy="95" r="45" fill="none" stroke="#b8b8b8" stroke-width="4" stroke-opacity="0.5"/>
    <circle cx="100" cy="95" r="25" fill="none" stroke="#b8b8b8" stroke-width="5" stroke-opacity="0.85"/>
    <!-- Antena / Centro -->
    <circle cx="100" cy="95" r="10" fill="#e11d24"/>
    <line x1="100" y1="95" x2="100" y2="155" stroke="#f5f5f5" stroke-width="5" stroke-linecap="round"/>
    <text x="100" y="182" font-family="sans-serif" font-size="13" font-weight="bold" fill="#a3a3a3" text-anchor="middle" letter-spacing="2">SEÑAL RADIAL</text>
</svg>
`;

// ==========================================
// 2. MENÚ RESPONSIVE Y FORMULARIOS GLOBALES
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      navLinks.classList.toggle("active");
    });
  }

  // Manejo del formulario de contacto del footer
  const contactForm = document.getElementById("contactForm");
  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      alert("¡Gracias por escribirnos! Tu mensaje ha sido enviado a cabina.");
      contactForm.reset();
    });
  }

  // Inicializar reproductor solo si estamos en index.html
  if (document.getElementById("radioStream")) {
    inicializarReproductor();
  }
});

function mostrarAviso(event, titulo) {
  event.preventDefault();
  alert(
    `${titulo}:\n\nOnda Viva FM cumple con las normativas vigentes de transmisión digital, protección de datos personales y derechos de autor.`,
  );
}

// ==========================================
// 3. REPRODUCTOR, METADATOS E HISTORIAL
// ==========================================

// Estados del badge y de la información mostrada en el reproductor
const ESTADO = {
  EN_VIVO: "en-vivo",
  CARGANDO: "cargando",
  SIN_SENAL: "sin-senal",
};

const TEXTO_ESTADO = {
  "en-vivo": "EN VIVO",
  cargando: "CARGANDO...",
  "sin-senal": "SIN SEÑAL",
};

// Si la señal tarda demasiado en llegar, se declara desconectada
const TIEMPO_MAX_CARGA = 15000;

let estadoSenal = ESTADO.CARGANDO; // Al abrir la página se está cargando
let ultimoTrack = null; // Últimos metadatos recibidos del servidor
let senalDetectada = null; // null = sin verificar, true/false tras consultar Icecast
let reproduciendo = false; // El audio está emitiendo sonido
let cargandoSenal = false; // Se pidió reproducir y aún no llega la señal
let detenido = false; // El usuario detuvo la transmisión por completo
let errorLocal = false; // El <audio> reportó error (stream caído o inválido)
let urlStream = ""; // URL real de la señal (leída desde index.html)
let timeoutCarga = null;
let intentoReproduccion = 0; // Número de intento de play (evita carreras)

function inicializarReproductor() {
  const audio = document.getElementById("radioStream");
  const playPauseBtn = document.getElementById("playPauseBtn");
  const stopBtn = document.getElementById("stopBtn");
  const volumeSlider = document.getElementById("volumeSlider");

  // URL de la señal: se lee de js/stream.js (STREAM_URL); si no, del <source>
  const urlConfigurada =
    typeof STREAM_URL !== "undefined" && STREAM_URL
      ? String(STREAM_URL).trim()
      : "";
  const fuenteEl = audio.querySelector("source");

  if (urlConfigurada) {
    urlStream = urlConfigurada;
    if (fuenteEl) fuenteEl.setAttribute("src", urlStream);
  } else if (fuenteEl) {
    urlStream = fuenteEl.getAttribute("src") || fuenteEl.src || "";
  }

  if (!urlStream) {
    console.warn("Sin URL de transmisión: define STREAM_URL en js/stream.js.");
  } else if (!/^https?:\/\//i.test(urlStream)) {
    console.warn("STREAM_URL no es una URL válida:", urlStream);
  }

  // Volumen inicial según el valor del slider
  if (volumeSlider) audio.volume = Number(volumeSlider.value);

  // Si la fuente fue retirada por el botón de stop, se vuelve a montar
  function reconectarFuente() {
    if (!urlStream) return;
    const actual = audio.querySelector("source");
    if (actual) {
      if (!actual.getAttribute("src")) actual.setAttribute("src", urlStream);
      return;
    }
    const nuevaFuente = document.createElement("source");
    nuevaFuente.setAttribute("src", urlStream);
    nuevaFuente.setAttribute("type", "audio/mpeg");
    audio.appendChild(nuevaFuente);
  }

  // Play: pide la señal y muestra el estado CARGANDO hasta que suene
  function iniciarReproduccion() {
    reconectarFuente();
    const miIntento = ++intentoReproduccion;
    detenido = false;
    errorLocal = false;
    cargandoSenal = true;
    iniciarCargaSenal();
    sincronizarBotonPlay(); // Muestra el efecto de cargando

    try {
      audio.load();
    } catch (error) {
      // Algunos navegadores lanzan si aún no hay recursos que cargar
    }

    audio
      .play()
      .then(() => {
        if (intentoReproduccion !== miIntento) return;
        reproduciendo = true;
        cargandoSenal = false;
        cambiarEstadoSenal(ESTADO.EN_VIVO);
      })
      .catch((error) => {
        // Otro intento de reproducción reemplazó a este: se ignora
        if (intentoReproduccion !== miIntento) return;

        reproduciendo = false;
        cargandoSenal = false;
        sincronizarBotonPlay();
        console.log(
          "No fue posible reproducir la señal:",
          error ? error.name : "desconocido",
        );

        if (error && error.name === "NotAllowedError") {
          // Política de autoplay: el usuario debe volver a hacer clic
          alert("Haz clic nuevamente para iniciar la transmisión de audio.");
          cambiarEstadoSenal(
            senalDetectada === false ? ESTADO.SIN_SENAL : ESTADO.EN_VIVO,
          );
        } else {
          // La señal no llegó a sonar (stream caído, inválido o bloqueado)
          cambiarEstadoSenal(ESTADO.SIN_SENAL);
        }
      });
  }

  // Pausa: detiene el sonido pero mantiene viva la señal
  function pausarReproduccion() {
    audio.pause();
    reproduciendo = false;
    cargandoSenal = false;
    sincronizarBotonPlay();

    // Si aún no sonaba (clic para cancelar la carga), se resuelve el estado
    if (estadoSenal === ESTADO.CARGANDO) {
      cambiarEstadoSenal(
        senalDetectada === true ? ESTADO.EN_VIVO : ESTADO.SIN_SENAL,
      );
    }
  }

  // Stop: corta la transmisión por completo (retira la fuente del stream)
  function detenerTransmision() {
    clearTimeout(timeoutCarga);
    try {
      audio.pause();
    } catch (error) {
      // Sin reproducción activa
    }

    const fuente = audio.querySelector("source");
    if (fuente) fuente.remove();
    audio.removeAttribute("src");
    try {
      audio.load();
    } catch (error) {
      // Estado vacío: no hay nada que cargar
    }

    reproduciendo = false;
    cargandoSenal = false;
    detenido = true;
    errorLocal = false;
    sincronizarBotonPlay();
    cambiarEstadoSenal(ESTADO.SIN_SENAL);
  }

  // Control Play / Pause
  playPauseBtn.addEventListener("click", () => {
    if (reproduciendo) {
      pausarReproduccion();
    } else {
      iniciarReproduccion();
    }
  });

  // Control Stop: detiene la transmisión por completo
  if (stopBtn) {
    stopBtn.addEventListener("click", detenerTransmision);
  }

  // Control de Volumen
  volumeSlider.addEventListener("input", (e) => {
    audio.volume = e.target.value;
  });

  // --- EVENTOS DEL AUDIO: mantienen el badge y el botón sincronizados ---
  audio.addEventListener("waiting", () => {
    // Buffering: la señal dejó de llegar un momento (se conserva el botón ⏸)
    if (reproduciendo || cargandoSenal) iniciarCargaSenal();
  });

  audio.addEventListener("stalled", () => {
    if (reproduciendo || cargandoSenal) iniciarCargaSenal();
  });

  audio.addEventListener("loadstart", () => {
    if (cargandoSenal) iniciarCargaSenal();
  });

  audio.addEventListener("playing", () => {
    clearTimeout(timeoutCarga);
    reproduciendo = true;
    cargandoSenal = false;
    detenido = false;
    errorLocal = false;
    cambiarEstadoSenal(ESTADO.EN_VIVO);
  });

  audio.addEventListener("pause", () => {
    if (reproduciendo) {
      reproduciendo = false;
      sincronizarBotonPlay();
    }
  });

  // Captura (true): los errores del <source> no burbujean hasta el <audio>
  audio.addEventListener(
    "error",
    () => {
      // La señal se cayó o la URL del stream dejó de responder
      clearTimeout(timeoutCarga);
      reproduciendo = false;
      cargandoSenal = false;
      errorLocal = true;
      sincronizarBotonPlay();
      cambiarEstadoSenal(ESTADO.SIN_SENAL);
    },
    true,
  );

  // Cargar historial guardado y estado inicial: la señal aún se está cargando
  renderizarHistorial();
  iniciarCargaSenal();

  // Conexión real con el servidor Icecast (status-json.xsl)
  obtenerMetadatosEnVivo();
  setInterval(obtenerMetadatosEnVivo, 25000);
}

// Sincroniza el botón play: icono ▶/⏸ y efecto de cargando
function sincronizarBotonPlay() {
  const btn = document.getElementById("playPauseBtn");
  if (!btn) return;

  // Efecto de carga mientras se conecta la señal o durante un buffering
  const enCarga =
    cargandoSenal || (estadoSenal === ESTADO.CARGANDO && reproduciendo);

  btn.classList.toggle("btn-play--loading", enCarga);
  btn.setAttribute("aria-busy", enCarga ? "true" : "false");
  btn.textContent = reproduciendo ? "⏸" : "▶";
}

// Cambia el estado del badge y el texto del reproductor
function cambiarEstadoSenal(nuevoEstado) {
  if (nuevoEstado === estadoSenal) {
    renderizarTrack();
    return;
  }

  estadoSenal = nuevoEstado;
  clearTimeout(timeoutCarga);

  const badge = document.getElementById("liveBadge");
  const badgeText = document.getElementById("liveBadgeText");

  if (badge && badgeText) {
    badge.classList.remove("live-badge--loading", "live-badge--offline");
    if (nuevoEstado === ESTADO.CARGANDO) {
      badge.classList.add("live-badge--loading");
    } else if (nuevoEstado === ESTADO.SIN_SENAL) {
      badge.classList.add("live-badge--offline");
    }
    badgeText.textContent = TEXTO_ESTADO[nuevoEstado];
  }

  renderizarTrack();
}

// Marca la señal como en carga (play recién pulsado o buffering)
function iniciarCargaSenal() {
  cambiarEstadoSenal(ESTADO.CARGANDO);

  clearTimeout(timeoutCarga);
  timeoutCarga = setTimeout(() => {
    // Si tras el tiempo máximo no llegó nada, no hay señal
    if (estadoSenal === ESTADO.CARGANDO) {
      reproduciendo = false;
      cargandoSenal = false;
      cambiarEstadoSenal(ESTADO.SIN_SENAL);
    }
  }, TIEMPO_MAX_CARGA);
}

// La URL de la señal vive en index.html: <source src="https://.../stream">
// Los metadatos se leen del MISMO servidor (mismo dominio → mismo CORS)
function obtenerUrlMetadatos() {
  const stream = urlStream || "";
  if (!stream) return "";
  return stream.replace(/\/stream\/?$/, "/status-json.xsl");
}

// Función para obtener metadatos reales del servidor de streaming (JSON de Icecast)
async function obtenerMetadatosEnVivo() {
  const url = obtenerUrlMetadatos();
  if (!url) return;
  try {
    const response = await fetch(url);
    if (!response.ok) return;
    const data = await response.json();
    const fuente = data && data.icestats && data.icestats.source;

    // Sin fuente = nadie está emitiendo → la señal está desconectada
    if (!fuente) {
      senalDetectada = false;
      errorLocal = false;
      cambiarEstadoSenal(ESTADO.SIN_SENAL);
      return;
    }

    senalDetectada = true;

    // Icecast/Liquidsoap envía "Estación - Artista - Título" en `title`
    let bruto = (fuente.title || "").trim();
    const estacion = (fuente.server_name || "").trim();
    if (
      estacion &&
      bruto.toLowerCase().startsWith(estacion.toLowerCase() + " - ")
    ) {
      bruto = bruto.slice(estacion.length + 3).trim();
    }

    const partes = bruto.split(" - ");
    const artista = partes.length > 1 ? partes[0].trim() : "";
    const titulo = partes.length > 1 ? partes.slice(1).join(" - ").trim() : bruto;

    actualizarMetadatos({
      title: titulo,
      artist: artista || fuente.server_name || "",
      album: "",
      cover: "", // Icecast no envía carátula → se usará el logo radial genérico
    });

    // Si no hay reproducción en curso y no se pidió stop, la emisora está en vivo.
    // Durante un buffering (CARGANDO con audio activo) no se fuerza el estado.
    if (
      !detenido &&
      !errorLocal &&
      !cargandoSenal &&
      (estadoSenal === ESTADO.SIN_SENAL ||
        (estadoSenal === ESTADO.CARGANDO && !reproduciendo))
    ) {
      cambiarEstadoSenal(ESTADO.EN_VIVO);
    }
  } catch (error) {
    // Si hay bloqueo CORS o sin conexión, se mantiene el estado actual
    console.log("No fue posible consultar los metadatos del stream.");
  }
}

// Actualiza la UI y verifica si existen metadatos
function actualizarMetadatos(track) {
  ultimoTrack = track || null;
  renderizarTrack();
}

// Pinta la información del reproductor según el estado actual de la señal
function renderizarTrack() {
  const titleEl = document.getElementById("trackTitle");
  const artistEl = document.getElementById("trackArtist");
  const albumEl = document.getElementById("trackAlbum");
  const timeEl = document.getElementById("trackTime");
  const artContainer = document.getElementById("albumArtContainer");
  if (!titleEl || !artistEl || !albumEl || !timeEl || !artContainer) return;

  // El botón play refleja siempre el estado actual de la señal
  sincronizarBotonPlay();

  const track = ultimoTrack;
  const tieneMetadatos = !!(track && track.title && track.title.trim() !== "");

  let tituloFinal;
  let artistaFinal = "Norte Rock Radio";
  let albumFinal = "";

  if (estadoSenal === ESTADO.EN_VIVO) {
    tituloFinal = tieneMetadatos
      ? track.title
      : "Transmisión en Vivo - Sin Metadatos";
    if (track && track.artist && track.artist.trim() !== "") {
      artistaFinal = track.artist;
    }
    if (track && track.album && track.album.trim() !== "") {
      albumFinal = track.album;
    }
  } else if (estadoSenal === ESTADO.CARGANDO) {
    // Sin información hasta que la señal llegue
    tituloFinal = "Cargando señal...";
  } else {
    // Desconectado / detenido
    tituloFinal = "Sin Señal";
  }

  titleEl.textContent = tituloFinal;
  artistEl.textContent = artistaFinal;
  albumEl.textContent = albumFinal ? `Álbum: ${albumFinal}` : "Álbum: --";

  // Si hay carátula válida se muestra; si no, se inserta el logo radial genérico
  if (
    estadoSenal === ESTADO.EN_VIVO &&
    tieneMetadatos &&
    track.cover &&
    track.cover.trim() !== ""
  ) {
    artContainer.innerHTML = `<img src="${track.cover}" alt="Carátula de ${tituloFinal}" onerror="this.parentElement.innerHTML = GENERIC_RADIO_LOGO;">`;
  } else {
    artContainer.innerHTML = GENERIC_RADIO_LOGO;
  }

  // Sin señal activa no se registra nada en el historial
  if (estadoSenal !== ESTADO.EN_VIVO) {
    timeEl.textContent = "Inicio: --:--";
    return;
  }

  // Obtener Fecha y Hora actual
  const ahora = new Date();
  const fechaFormateada = ahora.toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const horaFormateada = ahora.toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  timeEl.textContent = `Reproducido: ${fechaFormateada} - ${horaFormateada}`;

  // Guardar en el historial y actualizar la lista
  registrarEnHistorial({
    title: tituloFinal,
    artist: artistaFinal,
    fecha: fechaFormateada,
    hora: horaFormateada,
  });
}

function registrarEnHistorial(item) {
  let historial = JSON.parse(localStorage.getItem("radioHistory")) || [];

  // Evitar duplicados consecutivos de la misma canción
  if (
    historial.length > 0 &&
    historial[0].title === item.title &&
    historial[0].artist === item.artist
  ) {
    return;
  }

  historial.unshift(item);
  // Conservar las últimas 15 canciones
  if (historial.length > 15) historial.pop();

  localStorage.setItem("radioHistory", JSON.stringify(historial));
  renderizarHistorial();
}

function renderizarHistorial() {
  const historyList = document.getElementById("historyList");
  if (!historyList) return;

  const historial = JSON.parse(localStorage.getItem("radioHistory")) || [];

  if (historial.length === 0) {
    historyList.innerHTML = `<li class="history-item"><span>Aún no hay canciones registradas en esta sesión.</span></li>`;
    return;
  }

  historyList.innerHTML = historial
    .map(
      (song) => `
        <li class="history-item">
            <div class="history-song-details">
                <strong>${song.title}</strong>
                <span>${song.artist}</span>
            </div>
            <div class="history-timestamp">
                <div>📅 ${song.fecha}</div>
                <div>🕒 ${song.hora}</div>
            </div>
        </li>
    `,
    )
    .join("");
}
