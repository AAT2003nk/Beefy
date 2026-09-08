// app.js
import { state } from './state.js';
import { localPlayer } from './localplayer.js';
import { spotifyApi } from './spotifyApi.js';

document.addEventListener('DOMContentLoaded', async () => {
  // Referencias al DOM
  const playBtn = document.getElementById('play-btn');
  const trackListEl = document.getElementById('track-list');
  const trackCountEl = document.getElementById('track-count');
  const viewTitleEl = document.getElementById('view-title');
  const localInput = document.getElementById('local-file-input');
  const dropzone = document.querySelector('.local-dropzone');
  const spotifyLoginBtn = document.getElementById('spotify-login-btn');
  const progressBar = document.getElementById('progress-bar');
  const progressFill = document.getElementById('progress-fill');
  const currentTimeEl = document.getElementById('current-time');
  const totalTimeEl = document.getElementById('total-time');
  const volumeSlider = document.getElementById('volume-slider');
  const searchInput = document.getElementById('search-input');
  const btnLibrary = document.getElementById('btn-library');
  const btnSpotify = document.getElementById('btn-spotify');

  // 1. Manejar Carga de Archivos Locales
  dropzone.addEventListener('click', () => localInput.click());
  localInput.addEventListener('change', (e) => handleAudioFiles(e.target.files));

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.style.borderColor = 'var(--accent-warm)';
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    handleAudioFiles(e.dataTransfer.files);
  });

  function handleAudioFiles(files) {
    const tracks = localPlayer.loadFiles(files);
    if (tracks.length > 0) {
      state.localTracks = [...(state.localTracks || []), ...tracks];
      if (state.currentSource === 'local') {
        renderTracks(state.localTracks);
      }
    }
  }

  // 2. Control de Reproducción (Play / Pausa)
  playBtn.addEventListener('click', () => {
    localPlayer.toggle();
  });

  // 3. Conexión con Spotify (Auth & Callback)
  spotifyLoginBtn.addEventListener('click', () => {
    spotifyApi.login();
  });

  const token = await spotifyApi.handleCallback();
  if (token || localStorage.getItem('spotify_access_token')) {
    spotifyLoginBtn.querySelector('span').textContent = 'Spotify Conectado';
    spotifyLoginBtn.style.background = 'rgba(29, 185, 84, 0.2)';
    spotifyLoginBtn.style.color = 'var(--accent-primary)';
    
    // Cargar canciones guardadas de Spotify
    state.spotifyTracks = await spotifyApi.getSavedTracks();
  }

  // 4. Cambiar entre Vistas (Biblioteca Local / Spotify)
  btnLibrary.addEventListener('click', () => {
    setActiveView('local');
  });

  btnSpotify.addEventListener('click', () => {
    setActiveView('spotify');
  });

  function setActiveView(source) {
    state.currentSource = source;
    if (source === 'local') {
      btnLibrary.classList.add('active');
      btnSpotify.classList.remove('active');
      viewTitleEl.textContent = 'Música Local';
      renderTracks(state.localTracks || []);
    } else {
      btnSpotify.classList.add('active');
      btnLibrary.classList.remove('active');
      viewTitleEl.textContent = 'Guardadas en Spotify';
      renderTracks(state.spotifyTracks || []);
    }
  }

  // 5. Renderizado Dinámico de la Lista
  function renderTracks(tracks) {
    trackListEl.innerHTML = '';
    trackCountEl.textContent = `${tracks.length} canciones`;

    tracks.forEach((track) => {
      const li = document.createElement('li');
      li.className = 'track-item';
      li.innerHTML = `
        <div class="album-cover">
          ${track.albumCover ? `<img src="${track.albumCover}" alt="Cover">` : '<i data-lucide="music"></i>'}
        </div>
        <div class="details">
          <span class="title">${track.title}</span>
          <span class="artist">${track.artist}</span>
        </div>
        <span class="badge">${track.source.toUpperCase()}</span>
      `;

      li.addEventListener('click', () => {
        if (track.source === 'spotify' && !track.url) {
          alert('Esta canción no tiene preview disponible: desde el 27 nov 2024 Spotify dejó de dar previews de 30s por la Web API para la mayoría de apps.');
          return;
        }
        localPlayer.play(track);
      });

      trackListEl.appendChild(li);
    });

    if (window.lucide) window.lucide.createIcons();
  }

  // 6. Barra de Progreso e Interacción de Audio
  localPlayer.onTimeUpdate((currentTime, duration) => {
    if (!duration) return;
    const percentage = (currentTime / duration) * 100;
    progressFill.style.width = `${percentage}%`;
    currentTimeEl.textContent = formatTime(currentTime);
    totalTimeEl.textContent = formatTime(duration);
  });

  progressBar.addEventListener('click', (e) => {
    const rect = progressBar.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    localPlayer.seek(pos);
  });

  volumeSlider.addEventListener('input', (e) => {
    localPlayer.setVolume(e.target.value);
  });

  // 7. Suscripción al Estado para Actualizar la Interfaz
  state.subscribe((s) => {
    const icon = playBtn.querySelector('i');
    if (icon) {
      icon.setAttribute('data-lucide', s.isPlaying ? 'pause' : 'play');
      if (window.lucide) window.lucide.createIcons();
    }

    if (s.currentTrack) {
      document.getElementById('player-title').textContent = s.currentTrack.title;
      document.getElementById('player-artist').textContent = s.currentTrack.artist;
    }
  });

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }
});