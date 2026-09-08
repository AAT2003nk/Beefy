// Coloca aquí tu Client ID obtenido de Spotify Developer Dashboard
const CLIENT_ID = '6e99d9033eee424f89a1540c24f90ffa'; 
const REDIRECT_URI = window.location.origin + window.location.pathname.split('?')[0];
const SCOPES = [
  'user-library-read',
  'user-read-private',
  'user-read-email'
];

// 👇 DEPURACIÓN: copia este valor EXACTO (carácter a carácter, con o sin barra final)
// y pégalo en Spotify Dashboard > tu app > Settings > Redirect URIs
console.log('[Beefy] Redirect URI en uso:', REDIRECT_URI);

function generateRandomString(length) {
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const values = crypto.getRandomValues(new Uint8Array(length));
  return values.reduce((acc, x) => acc + possible[x % possible.length], "");
}

async function sha256(plain) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plain);
  return window.crypto.subtle.digest('SHA-256', data);
}

function base64encode(input) {
  return btoa(String.fromCharCode(...new Uint8Array(input)))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

export const spotifyApi = {
  async login() {
    if (CLIENT_ID === '6e99d9033eee424f89a1540c24f90ffa' || !CLIENT_ID) {
      alert('¡Recuerda colocar tu Client ID válido en spotifyApi.js!');
      return;
    }

    const codeVerifier = generateRandomString(64);
    const hashed = await sha256(codeVerifier);
    const codeChallenge = base64encode(hashed);

    window.localStorage.setItem('spotify_code_verifier', codeVerifier);

    const authUrl = new URL('https://accounts.spotify.com/authorize');
    const params = {
      response_type: 'code',
      client_id: CLIENT_ID,
      scope: SCOPES.join(' '),
      code_challenge_method: 'S256',
      code_challenge: codeChallenge,
      redirect_uri: REDIRECT_URI,
    };

    authUrl.search = new URLSearchParams(params).toString();
    window.location.href = authUrl.toString();
  },

  async handleCallback() {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const error = urlParams.get('error');

    // Antes esto se ignoraba en silencio: si Spotify rechaza la conexión
    // (redirect URI mal registrada, usuario no autorizado, etc.) vuelve
    // aquí con ?error=... en vez de ?code=...
    if (error) {
      console.error('[Beefy] Spotify devolvió un error en el callback:', error);
      alert(
        `Spotify rechazó la conexión (${error}).\n\n` +
        `Lo más probable es que el Redirect URI registrado en el Dashboard ` +
        `no coincida EXACTAMENTE con:\n${REDIRECT_URI}`
      );
      window.history.replaceState({}, document.title, window.location.pathname);
      return null;
    }

    if (!code) return null;

    const codeVerifier = localStorage.getItem('spotify_code_verifier');

    const payload = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI,
        code_verifier: codeVerifier,
      }),
    };

    try {
      const response = await fetch('https://accounts.spotify.com/api/token', payload);
      const data = await response.json();

      if (data.access_token) {
        localStorage.setItem('spotify_access_token', data.access_token);
        if (data.refresh_token) {
          localStorage.setItem('spotify_refresh_token', data.refresh_token);
        }
        window.history.replaceState({}, document.title, window.location.pathname);
        return data.access_token;
      } else {
        console.error('[Beefy] Spotify no devolvió access_token:', data);
        alert(`Error al obtener el token: ${data.error_description || data.error || 'desconocido'}`);
      }
    } catch (error) {
      console.error('Error al intercambiar token:', error);
    }
    return null;
  },

  async getSavedTracks() {
    const token = localStorage.getItem('spotify_access_token');
    if (!token) return [];

    try {
      const response = await fetch('https://api.spotify.com/v1/me/tracks?limit=30', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.status === 401) {
        this.logout();
        return [];
      }

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        console.error('[Beefy] Error al pedir canciones guardadas:', response.status, errBody);
        alert(`Spotify devolvió un error ${response.status} al pedir tus canciones. Revisa la consola (F12) para más detalles.`);
        return [];
      }

      const data = await response.json();
      return data.items.map(item => ({
        id: item.track.id,
        title: item.track.name,
        artist: item.track.artists.map(a => a.name).join(', '),
        albumCover: item.track.album.images[0]?.url || '',
        previewUrl: item.track.preview_url,
        url: item.track.preview_url, // el localPlayer espera "url"; sin esto, click en una canción de Spotify no hacía nada
        uri: item.track.uri,
        source: 'spotify'
      }));
    } catch (error) {
      console.error('Error al obtener canciones de Spotify:', error);
      return [];
    }
  },

  logout() {
    localStorage.removeItem('spotify_access_token');
    localStorage.removeItem('spotify_refresh_token');
    localStorage.removeItem('spotify_code_verifier');
  }
};