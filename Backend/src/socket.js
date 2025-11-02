// src/socket.js
const { Server } = require('socket.io');
const { verifyToken } = require('./utils/auth.utils');
const prisma = require('./config/db');

let ioInstance = null;

function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: ['http://localhost:5173'], // Vite dev
      credentials: true,
    },
    // path: '/socket.io', // default
  });

  // (optional) auth at handshake — don’t block in dev
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (token) {
        const decoded = verifyToken(token);
        const user = await prisma.utilisateur.findUnique({ where: { id: decoded.id } });
        if (user) socket.data.user = { id: user.id, role: user.role };
      }
      next();
    } catch (e) {
      console.warn('Handshake auth failed:', e.message);
      next(); // don’t block connection in dev
    }
  });

  io.on('connection', (socket) => {
    if (process.env.NODE_ENV !== 'production') {
      console.log('socket connected', socket.id, 'user=', socket.data.user);
    }

    socket.on('auth:init', ({ userId, role }) => {
      socket.data.user = { id: Number(userId), role };
      socket.join(`user:${userId}`);
      if (String(role).toUpperCase() === 'ADMIN') socket.join('admins');
    });

    socket.on('thread:join', (threadKey) => socket.join(`thread:${threadKey}`));
    
    socket.on('thread:leave', (threadKey) => socket.leave(`thread:${threadKey}`));

    socket.on('typing:start', (threadKey) => {
      socket.to(`thread:${threadKey}`).emit('typing', { userId: socket.data.user?.id, typing: true });
    });
    
    socket.on('typing:stop', (threadKey) => {
      socket.to(`thread:${threadKey}`).emit('typing', { userId: socket.data.user?.id, typing: false });
    });

    socket.on('message:delivered', ({ messageId }) => {
      socket.broadcast.emit('message:delivered', { messageId });
    });
    
    socket.on('message:read', ({ messageId }) => {
      socket.broadcast.emit('message:read', { messageId });
    });

    socket.on('disconnect', () => {
      if (process.env.NODE_ENV !== 'production') {
        console.log('socket disconnected', socket.id);
      }
    });

    // Gestion des erreurs
    socket.on('error', (error) => {
      console.error('Socket error:', error?.message || error);
    });
  });

  ioInstance = io;
  global._io = io; // optional global access
  return io;
}

function getIO() {
  if (!ioInstance) throw new Error('Socket.io not initialized');
  return ioInstance;
}

module.exports = { initSocket, getIO };
