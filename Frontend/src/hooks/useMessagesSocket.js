// src/hooks/useMessagesSocket.js
import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

export function useMessagesSocket({
  apiOrigin,
  currentUser,           // { id, role }
  threadKey,             // "p:<pid>|r:<rid>" ou "a:<aid>|p:<pid>" etc.
  onNew,                 // (msg) => {}
  onTyping,              // ({ userId, typing }) => {}
  onDelivered,           // ({ messageId }) => {}
  onRead,                // ({ messageId }) => {}
}) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  // Connect once
  useEffect(() => {
    if (socketRef.current) return;

    const token = localStorage.getItem('token');
    
    const s = io(apiOrigin, {
      withCredentials: true,
      auth: token ? { token } : undefined,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 700,
    });
    socketRef.current = s;

    s.on('connect', () => {
      setConnected(true);
      
      const storeUser = JSON.parse(localStorage.getItem('user') || '{}');
      const u = currentUser || storeUser;
      if (u?.id) {
        const authData = { userId: Number(u.id), role: String(u.role || '').toUpperCase() };
        s.emit('auth:init', authData);
      }
    });

    s.on('disconnect', () => setConnected(false));
    
    s.on('connect_error', (err) => {
      if (process.env.NODE_ENV === 'development') console.warn('Socket connect_error:', err?.message || err);
    });

    // realtime events avec logging
    s.on('message:new', (msg) => onNew && onNew(msg));
    
    s.on('typing', (p) => onTyping && onTyping(p));
    
    s.on('message:delivered', (p) => onDelivered && onDelivered(p));
    
    s.on('message:read', (p) => onRead && onRead(p));

    return () => {
      s.disconnect();
      socketRef.current = null;
    };
  }, [apiOrigin]);

  // Join/leave thread room
  useEffect(() => {
    const s = socketRef.current;
    if (!s || !connected) return;
    
    if (threadKey) s.emit('thread:join', threadKey);
    
    return () => { 
      if (s && threadKey) s.emit('thread:leave', threadKey);
    };
  }, [connected, threadKey]);

  // helpers
  function emitTypingStart() {
    if (!socketRef.current || !threadKey) return;
    socketRef.current.emit('typing:start', threadKey);
  }
  function emitTypingStop() {
    if (!socketRef.current || !threadKey) return;
    socketRef.current.emit('typing:stop', threadKey);
  }

  return { 
    ready: connected, 
    emitTypingStart, 
    emitTypingStop,
  };
}
