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
const cancionesDemo = [
  {
    title: "Midnight City",
    artist: "M83",
    album: "Hurry Up, We're Dreaming",
    cover: "https://unsplash.com",
  },
  {
    title: "Solaris Groove",
    artist: "L'Impératrice",
    album: "Tako Tsubo",
    cover: "https://unsplash.com",
  },
  {
    // Caso SIN METADATOS: Activa el logo genérico radial
    title: "",
    artist: "",
    album: "",
    cover: "",
  },
];

function inicializarReproductor() {
  const audio = document.getElementById("radioStream");
  const playPauseBtn = document.getElementById("playPauseBtn");
  const volumeSlider = document.getElementById("volumeSlider");
  const clearHistoryBtn = document.getElementById("clearHistoryBtn");

  let isPlaying = false;

  // Control Play / Pause
  playPauseBtn.addEventListener("click", () => {
    if (!isPlaying) {
      audio
        .play()
        .then(() => {
          isPlaying = true;
          playPauseBtn.textContent = "⏸";
        })
        .catch(() => {
          alert("Haz clic nuevamente para iniciar la transmisión de audio.");
        });
    } else {
      audio.pause();
      isPlaying = false;
      playPauseBtn.textContent = "▶";
    }
  });

  // Control de Volumen
  volumeSlider.addEventListener("input", (e) => {
    audio.volume = e.target.value;
  });

  // Botón limpiar historial
  clearHistoryBtn.addEventListener("click", () => {
    localStorage.removeItem("radioHistory");
    renderizarHistorial();
  });

  // Cargar historial guardado y primera canción
  renderizarHistorial();
  actualizarMetadatos(cancionesDemo[0]);

  // Conexión real con API de metadatos (Ejemplo Icecast/SomaFM)
  obtenerMetadatosEnVivo();
  setInterval(obtenerMetadatosEnVivo, 25000);
}

// Función para obtener metadatos reales de un servidor de streaming JSON
async function obtenerMetadatosEnVivo() {
  try {
    const response = await fetch("https://somafm.com");
    if (!response.ok) return;
    const data = await response.json();
    if (data.songs && data.songs.length > 0) {
      const actual = data.songs[0];
      actualizarMetadatos({
        title: actual.title,
        artist: actual.artist,
        album: actual.album,
        cover: "", // Si la API no trae imagen, mostrará el logo radial genérico
      });
    }
  } catch (error) {
    // Si hay bloqueo CORS o sin conexión, mantiene la simulación local
    console.log("Modo local activo para metadatos.");
  }
}

// Permite probar manualmente los estados desde los botones de la interfaz
function simularCambioCancion(indice) {
  actualizarMetadatos(cancionesDemo[indice]);
}

// Actualiza la UI y verifica si existen metadatos
function actualizarMetadatos(track) {
  const titleEl = document.getElementById("trackTitle");
  const artistEl = document.getElementById("trackArtist");
  const albumEl = document.getElementById("trackAlbum");
  const timeEl = document.getElementById("trackTime");
  const artContainer = document.getElementById("albumArtContainer");

  // Verificar si la canción tiene metadatos válidos
  const tieneMetadatos = track && track.title && track.title.trim() !== "";

  const tituloFinal = tieneMetadatos
    ? track.title
    : "Transmisión en Vivo - Sin Metadatos";
  const artistaFinal =
    track && track.artist && track.artist.trim() !== ""
      ? track.artist
      : "Onda Viva FM (Señal Continua)";
  const albumFinal =
    track && track.album && track.album.trim() !== ""
      ? track.album
      : "Programa General";

  titleEl.textContent = tituloFinal;
  artistEl.textContent = artistaFinal;
  albumEl.textContent = `Álbum: ${albumFinal}`;

  // Si hay carátula válida se muestra; si no, se inserta el logo radial genérico
  if (tieneMetadatos && track.cover && track.cover.trim() !== "") {
    artContainer.innerHTML = `<img src="${track.cover}" alt="Carátula de ${tituloFinal}" onerror="this.parentElement.innerHTML = GENERIC_RADIO_LOGO;">`;
  } else {
    artContainer.innerHTML = GENERIC_RADIO_LOGO;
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
