export const state = {
  currentSource: 'local', // 'local' | 'spotify'
  isPlaying: false,
  currentTrack: null,
  localTracks: [],
  spotifyTracks: [],
  
  listeners: [],
  subscribe(fn) {
    this.listeners.push(fn);
  },
  notify() {
    this.listeners.forEach(fn => fn(this));
  }
};