import { state } from './state.js';

const audio = new Audio();

export const localPlayer = {
  loadFiles(files) {
    const audioFiles = Array.from(files).filter(file => file.type.startsWith('audio/'));
    return audioFiles.map((file, index) => ({
      id: `local-${index}-${Date.now()}`,
      title: file.name.replace(/\.[^/.]+$/, ""),
      artist: 'Archivo Local',
      url: URL.createObjectURL(file),
      source: 'local'
    }));
  },

  play(track) {
    if (!track.url) return;
    audio.src = track.url;
    audio.play().then(() => {
      state.isPlaying = true;
      state.currentTrack = track;
      state.notify();
    }).catch(err => console.error("Error al reproducir audio:", err));
  },

  toggle() {
    if (!audio.src) return;
    if (audio.paused) {
      audio.play();
      state.isPlaying = true;
    } else {
      audio.pause();
      state.isPlaying = false;
    }
    state.notify();
  },

  seek(positionRatio) {
    if (audio.duration) {
      audio.currentTime = positionRatio * audio.duration;
    }
  },

  setVolume(val) {
    audio.volume = val;
  },

  onTimeUpdate(callback) {
    audio.addEventListener('timeupdate', () => {
      callback(audio.currentTime, audio.duration);
    });
  }
};