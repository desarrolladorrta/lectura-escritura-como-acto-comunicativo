const audio = document.querySelector("#audio");
const playButton = document.querySelector("#play");
const stopButton = document.querySelector("#stop");
const backButton = document.querySelector("#back");
const forwardButton = document.querySelector("#forward");
const speedButton = document.querySelector("#speed");
const muteButton = document.querySelector("#mute");
const seek = document.querySelector("#seek");
const volume = document.querySelector("#volume");
const currentTime = document.querySelector("#current-time");
const duration = document.querySelector("#duration");
const status = document.querySelector("#status");

const speeds = [1, 1.25, 1.5, 2];
let speedIndex = 0;
let lastVolume = 1;

function formatTime(seconds, round = Math.floor) {
  if (!Number.isFinite(seconds)) return "0:00";

  const wholeSeconds = round(seconds);
  const minutes = Math.floor(wholeSeconds / 60);
  const remainingSeconds = wholeSeconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function describeTime(seconds, round = Math.floor) {
  const wholeSeconds = round(seconds);
  const minutes = Math.floor(wholeSeconds / 60);
  const remainingSeconds = wholeSeconds % 60;
  return `${minutes} ${minutes === 1 ? "minuto" : "minutos"} ${remainingSeconds} ${remainingSeconds === 1 ? "segundo" : "segundos"}`;
}

function setRangeFill(input, value) {
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 1;
  const percentage = ((value - min) / (max - min)) * 100;
  input.style.setProperty("--fill", `${Math.max(0, Math.min(100, percentage))}%`);
}

function syncDuration() {
  if (!Number.isFinite(audio.duration)) return;

  seek.max = audio.duration;
  duration.textContent = formatTime(audio.duration, Math.round);
  seek.setAttribute("aria-valuemax", String(audio.duration));
  syncTime();
}

function syncTime() {
  const total = Number.isFinite(audio.duration) ? audio.duration : Number(seek.max);
  const currentTimeRounder = total - audio.currentTime < 0.75 ? Math.round : Math.floor;
  seek.value = audio.currentTime;
  currentTime.textContent = formatTime(audio.currentTime, currentTimeRounder);
  setRangeFill(seek, audio.currentTime);
  seek.setAttribute("aria-valuetext", `${describeTime(audio.currentTime, currentTimeRounder)} de ${describeTime(total, Math.round)}`);
}

function syncPlaybackState() {
  const isPlaying = !audio.paused && !audio.ended;
  playButton.classList.toggle("is-playing", isPlaying);
  playButton.setAttribute("aria-label", isPlaying ? "Pausar" : "Reproducir");
}

function syncVolume() {
  const effectiveVolume = audio.muted ? 0 : audio.volume;
  volume.value = effectiveVolume;
  setRangeFill(volume, effectiveVolume);
  volume.setAttribute("aria-valuetext", `${Math.round(effectiveVolume * 100)} por ciento`);
  muteButton.classList.toggle("is-muted", effectiveVolume === 0);
  muteButton.setAttribute("aria-label", effectiveVolume === 0 ? "Restaurar volumen" : "Silenciar");
}

async function togglePlayback() {
  if (audio.paused || audio.ended) {
    try {
      await audio.play();
      status.textContent = "Reproduciendo";
    } catch {
      status.textContent = "No se pudo iniciar el audio. Intenta nuevamente.";
    }
    return;
  }

  audio.pause();
  status.textContent = "En pausa";
}

function skip(seconds) {
  const total = Number.isFinite(audio.duration) ? audio.duration : Number(seek.max);
  audio.currentTime = Math.max(0, Math.min(total, audio.currentTime + seconds));
  syncTime();
  status.textContent = seconds < 0 ? "Retrocediste 10 segundos" : "Avanzaste 10 segundos";
}

playButton.addEventListener("click", togglePlayback);

stopButton.addEventListener("click", () => {
  audio.pause();
  audio.currentTime = 0;
  syncTime();
  status.textContent = "Audio detenido";
});

backButton.addEventListener("click", () => skip(-10));
forwardButton.addEventListener("click", () => skip(10));

speedButton.addEventListener("click", () => {
  speedIndex = (speedIndex + 1) % speeds.length;
  audio.playbackRate = speeds[speedIndex];
  const speedLabel = speeds[speedIndex] === 1 ? "normal" : `${speeds[speedIndex]} veces`;
  speedButton.querySelector("span").textContent = `${speeds[speedIndex]}×`;
  speedButton.setAttribute("aria-label", `${speeds[speedIndex]}×. Velocidad de reproducción ${speedLabel}`);
  status.textContent = `Velocidad ${speedLabel}`;
});

seek.addEventListener("input", () => {
  audio.currentTime = Number(seek.value);
  syncTime();
});

volume.addEventListener("input", () => {
  audio.muted = false;
  audio.volume = Number(volume.value);
  if (audio.volume > 0) lastVolume = audio.volume;
  syncVolume();
});

muteButton.addEventListener("click", () => {
  if (audio.muted || audio.volume === 0) {
    audio.muted = false;
    audio.volume = lastVolume || 1;
    status.textContent = "Volumen restaurado";
  } else {
    lastVolume = audio.volume;
    audio.muted = true;
    status.textContent = "Audio silenciado";
  }
  syncVolume();
});

audio.addEventListener("loadedmetadata", syncDuration);
audio.addEventListener("durationchange", syncDuration);
audio.addEventListener("timeupdate", syncTime);
audio.addEventListener("play", syncPlaybackState);
audio.addEventListener("pause", syncPlaybackState);
audio.addEventListener("volumechange", syncVolume);
audio.addEventListener("ended", () => {
  syncPlaybackState();
  status.textContent = "Episodio finalizado";
});
audio.addEventListener("error", () => {
  status.textContent = "No se pudo cargar el audio. Recarga la página para intentarlo de nuevo.";
});

syncTime();
syncPlaybackState();
syncVolume();
