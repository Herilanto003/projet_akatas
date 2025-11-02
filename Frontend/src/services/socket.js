// src/lib/socket.js
import { io } from 'socket.io-client';

let socketInstance = null;

/**
 * Initialise (ou réutilise) une connexion Socket.IO.
 * @param {Object} opts
 * @param {string} opts.apiOrigin - ex: http://localhost:3001
 * @param {string} [opts.token]   - JWT pour handshake
 * @returns {Socket} socket.io client
 */
export function getSocket({ apiOrigin, token }) {
  if (socketInstance?.connected || socketInstance?.connecting) return socketInstance;

  socketInstance = io(apiOrigin, {
    // allow polling transport fallback in case WebSocket is blocked by environment
    transports: ['websocket', 'polling'],
    path: '/socket.io',
    withCredentials: true,
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 500,
    auth: token ? { token } : undefined, // <-- ton serveur lira handshake.auth.token
  });

  socketInstance.on('connect_error', (err) => {
    console.warn('🔌 Socket connect_error:', err?.message || err);
  });
  socketInstance.on('disconnect', (reason) => {
    console.log('🔌 Socket disconnect:', reason);
  });

  return socketInstance;
}

/** Fermer proprement (rarement utile côté app) */
export function closeSocket() {
  try {
    socketInstance?.disconnect();
    socketInstance = null;
  } catch {}
}
