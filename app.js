/* Player de música a partir de um link .mp3 */
(function () {
  "use strict";

  const audio = document.getElementById("audio");
  const form = document.getElementById("loader");
  const urlInput = document.getElementById("url-input");
  const statusEl = document.getElementById("status");

  const nowPlaying = document.getElementById("now-playing");
  const disc = document.getElementById("disc");
  const trackTitle = document.getElementById("track-title");
  const trackSource = document.getElementById("track-source");

  const playBtn = document.getElementById("play");
  const playIcon = document.getElementById("play-icon");
  const backBtn = document.getElementById("back");
  const forwardBtn = document.getElementById("forward");

  const seek = document.getElementById("seek");
  const currentTimeEl = document.getElementById("current-time");
  const durationEl = document.getElementById("duration");

  const muteBtn = document.getElementById("mute");
  const volume = document.getElementById("volume");

  const playlistSection = document.getElementById("playlist-section");
  const playlistEl = document.getElementById("playlist");

  const STORAGE_KEY = "player:tracks";
  const VOLUME_KEY = "player:volume";
  const SKIP_SECONDS = 10;

  /** @type {{url: string, title: string}[]} */
  let tracks = loadTracks();
  let currentIndex = -1;
  let isSeeking = false;

  /* ---------- Utilidades ---------- */

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const total = Math.floor(seconds);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
    return (h > 0 ? h + ":" : "") + mm + ":" + String(s).padStart(2, "0");
  }

  function parseUrl(value) {
    const raw = value.trim();
    if (!raw) return null;
    try {
      const url = new URL(raw, window.location.href);
      if (!/^https?:$/.test(url.protocol)) return null;
      return url;
    } catch (err) {
      return null;
    }
  }

  function titleFromUrl(url) {
    const name = decodeURIComponent(url.pathname.split("/").pop() || "");
    return name || url.hostname;
  }

  let statusIsTransient = false;

  function setStatus(message, isError, transient) {
    statusEl.textContent = message || "";
    statusEl.classList.toggle("is-error", Boolean(isError));
    statusIsTransient = Boolean(transient);
  }

  /* Apaga apenas mensagens passageiras ("Carregando..."), preservando avisos. */
  function clearTransientStatus() {
    if (statusIsTransient) setStatus("");
  }

  /* ---------- Persistência ---------- */

  function loadTracks() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(data)) return [];
      return data.filter(
        (t) => t && typeof t.url === "string" && typeof t.title === "string"
      );
    } catch (err) {
      return [];
    }
  }

  function saveTracks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks));
    } catch (err) {
      /* storage indisponível: segue sem persistir */
    }
  }

  /* ---------- Playlist ---------- */

  function renderPlaylist() {
    playlistEl.innerHTML = "";
    playlistSection.hidden = tracks.length === 0;

    tracks.forEach((track, index) => {
      const li = document.createElement("li");
      li.className = "track" + (index === currentIndex ? " is-active" : "");

      const playTrackBtn = document.createElement("button");
      playTrackBtn.type = "button";
      playTrackBtn.className = "track__btn";
      playTrackBtn.textContent = (index === currentIndex ? "▶ " : "") + track.title;
      playTrackBtn.title = track.url;
      playTrackBtn.addEventListener("click", () => loadTrack(index, true));

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "track__remove";
      removeBtn.textContent = "×";
      removeBtn.title = "Remover da lista";
      removeBtn.setAttribute("aria-label", "Remover " + track.title);
      removeBtn.addEventListener("click", () => removeTrack(index));

      li.append(playTrackBtn, removeBtn);
      playlistEl.appendChild(li);
    });
  }

  function removeTrack(index) {
    const wasCurrent = index === currentIndex;
    tracks.splice(index, 1);
    if (wasCurrent) {
      currentIndex = -1;
    } else if (index < currentIndex) {
      currentIndex -= 1;
    }
    saveTracks();
    renderPlaylist();
  }

  function addTrack(url) {
    const href = url.href;
    const existing = tracks.findIndex((t) => t.url === href);
    if (existing !== -1) return existing;
    tracks.push({ url: href, title: titleFromUrl(url) });
    saveTracks();
    return tracks.length - 1;
  }

  /* ---------- Carregar e tocar ---------- */

  function loadTrack(index, autoplay) {
    const track = tracks[index];
    if (!track) return;

    currentIndex = index;
    audio.src = track.url;
    audio.load();

    nowPlaying.hidden = false;
    trackTitle.textContent = track.title;
    trackSource.textContent = track.url;

    seek.value = "0";
    seek.style.setProperty("--progress", "0%");
    currentTimeEl.textContent = "0:00";
    durationEl.textContent = "0:00";

    setControlsEnabled(true);
    setStatus("Carregando…", false, true);
    renderPlaylist();

    if (autoplay) play();
  }

  function play() {
    const promise = audio.play();
    if (promise && typeof promise.catch === "function") {
      promise.catch((err) => {
        if (err && err.name === "NotAllowedError") {
          setStatus("Clique em ▶ para começar (o navegador bloqueou o autoplay).");
        }
      });
    }
  }

  function togglePlay() {
    if (!audio.src) return;
    if (audio.paused) play();
    else audio.pause();
  }

  function setControlsEnabled(enabled) {
    playBtn.disabled = !enabled;
    backBtn.disabled = !enabled;
    forwardBtn.disabled = !enabled;
    seek.disabled = !enabled;
  }

  function skip(seconds) {
    if (!Number.isFinite(audio.duration)) return;
    audio.currentTime = Math.min(
      Math.max(audio.currentTime + seconds, 0),
      audio.duration
    );
  }

  /* ---------- Volume ---------- */

  function applyVolume(value) {
    audio.volume = value;
    audio.muted = value === 0;
    volume.value = String(value);
    volume.style.setProperty("--level", value * 100 + "%");
    muteBtn.textContent = audio.muted || value === 0 ? "🔇" : value < 0.5 ? "🔈" : "🔊";
  }

  function initVolume() {
    const stored = parseFloat(localStorage.getItem(VOLUME_KEY) || "");
    applyVolume(Number.isFinite(stored) ? Math.min(Math.max(stored, 0), 1) : 1);
  }

  /* ---------- Eventos: formulário ---------- */

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const url = parseUrl(urlInput.value);

    if (!url) {
      urlInput.setAttribute("aria-invalid", "true");
      setStatus("Link inválido. Use um endereço http:// ou https:// de um arquivo .mp3.", true);
      return;
    }

    urlInput.removeAttribute("aria-invalid");
    const index = addTrack(url);
    loadTrack(index, true);
    urlInput.value = "";
  });

  urlInput.addEventListener("input", () => {
    urlInput.removeAttribute("aria-invalid");
  });

  /* ---------- Eventos: controles ---------- */

  playBtn.addEventListener("click", togglePlay);
  backBtn.addEventListener("click", () => skip(-SKIP_SECONDS));
  forwardBtn.addEventListener("click", () => skip(SKIP_SECONDS));

  muteBtn.addEventListener("click", () => {
    if (audio.muted || audio.volume === 0) {
      applyVolume(audio.volume > 0 ? audio.volume : 1);
    } else {
      audio.muted = true;
      volume.style.setProperty("--level", "0%");
      muteBtn.textContent = "🔇";
    }
  });

  volume.addEventListener("input", () => {
    const value = parseFloat(volume.value);
    applyVolume(value);
    try {
      localStorage.setItem(VOLUME_KEY, String(value));
    } catch (err) {
      /* ignora */
    }
  });

  seek.addEventListener("pointerdown", () => {
    isSeeking = true;
  });

  seek.addEventListener("input", () => {
    seek.style.setProperty("--progress", seek.value + "%");
    if (Number.isFinite(audio.duration)) {
      currentTimeEl.textContent = formatTime(
        (parseFloat(seek.value) / 100) * audio.duration
      );
    }
  });

  seek.addEventListener("change", () => {
    if (Number.isFinite(audio.duration)) {
      audio.currentTime = (parseFloat(seek.value) / 100) * audio.duration;
    }
    isSeeking = false;
  });

  /* ---------- Eventos: audio ---------- */

  audio.addEventListener("loadedmetadata", () => {
    durationEl.textContent = formatTime(audio.duration);
    clearTransientStatus();
  });

  audio.addEventListener("timeupdate", () => {
    if (isSeeking) return;
    currentTimeEl.textContent = formatTime(audio.currentTime);
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      const percent = (audio.currentTime / audio.duration) * 100;
      seek.value = String(percent);
      seek.style.setProperty("--progress", percent + "%");
    }
  });

  audio.addEventListener("play", () => {
    playIcon.innerHTML = "&#10073;&#10073;";
    playBtn.classList.add("is-playing");
    playBtn.setAttribute("aria-label", "Pausar");
    disc.classList.add("is-spinning");
    clearTransientStatus();
  });

  audio.addEventListener("pause", () => {
    playIcon.innerHTML = "&#9654;";
    playBtn.classList.remove("is-playing");
    playBtn.setAttribute("aria-label", "Tocar");
    disc.classList.remove("is-spinning");
  });

  audio.addEventListener("ended", () => {
    if (currentIndex >= 0 && currentIndex < tracks.length - 1) {
      loadTrack(currentIndex + 1, true);
    } else {
      seek.value = "0";
      seek.style.setProperty("--progress", "0%");
      currentTimeEl.textContent = "0:00";
    }
  });

  audio.addEventListener("waiting", () => setStatus("Carregando…", false, true));
  audio.addEventListener("canplay", clearTransientStatus);

  audio.addEventListener("error", () => {
    const code = audio.error ? audio.error.code : 0;
    let message = "Não foi possível tocar esse link.";

    if (code === MediaError.MEDIA_ERR_NETWORK) {
      message = "Erro de rede ao baixar o arquivo. Verifique o link e sua conexão.";
    } else if (code === MediaError.MEDIA_ERR_DECODE) {
      message = "O arquivo foi baixado, mas não é um áudio que o navegador saiba decodificar.";
    } else if (code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) {
      message =
        "Link inacessível ou formato não suportado. O arquivo precisa estar público, " +
        "ser servido por HTTPS e permitir acesso de outro site (CORS).";
    }

    setStatus(message, true);
    disc.classList.remove("is-spinning");
  });

  /* ---------- Atalhos de teclado ---------- */

  document.addEventListener("keydown", (event) => {
    const target = event.target;
    const typing =
      target instanceof HTMLElement &&
      (target.tagName === "INPUT" || target.tagName === "TEXTAREA");
    if (typing || event.metaKey || event.ctrlKey || event.altKey) return;

    switch (event.key) {
      case " ":
        event.preventDefault();
        togglePlay();
        break;
      case "ArrowLeft":
        event.preventDefault();
        skip(-SKIP_SECONDS);
        break;
      case "ArrowRight":
        event.preventDefault();
        skip(SKIP_SECONDS);
        break;
      case "m":
      case "M":
        muteBtn.click();
        break;
      default:
        break;
    }
  });

  /* ---------- Início ---------- */

  initVolume();
  renderPlaylist();
  if (tracks.length > 0) {
    loadTrack(0, false);
    setStatus("Música da última sessão pronta. Aperte ▶ para tocar.");
  }
})();
