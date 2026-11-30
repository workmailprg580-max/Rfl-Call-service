const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: false } });
const PORT = process.env.PORT || 3000;
const users = new Map(); // userId -> socketId
const socketUsers = new Map(); // socketId -> userId
const activeCalls = new Map(); // callId -> { caller, callee }

app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => res.json({ ok: true, service: 'RFL Call signaling', onlineUsers: users.size }));

io.on('connection', socket => {
  socket.on('register', (rawId, ack = () => {}) => {
    const userId = String(rawId || '').trim().toLowerCase();
    if (!/^[a-z0-9_-]{3,24}$/.test(userId)) return ack({ ok: false, error: 'User ID 3-24 অক্ষর; ইংরেজি ছোট হাতের অক্ষর, সংখ্যা, _ বা - ব্যবহার করুন।' });
    const existing = users.get(userId);
    if (existing && existing !== socket.id) return ack({ ok: false, error: 'এই User ID ইতিমধ্যে অনলাইনে ব্যবহৃত হচ্ছে।' });
    users.set(userId, socket.id);
    socketUsers.set(socket.id, userId);
    socket.data.userId = userId;
    ack({ ok: true, userId });
    socket.emit('registered', { userId });
  });

  socket.on('call-user', ({ to, callId }) => {
    const from = socket.data.userId;
    const target = String(to || '').trim().toLowerCase();
    if (!from) return socket.emit('call-error', 'আগে User ID দিয়ে প্রবেশ করুন।');
    if (!target || target === from) return socket.emit('call-error', 'অন্য ব্যবহারকারীর সঠিক User ID দিন।');
    const targetSocket = users.get(target);
    if (!targetSocket) return socket.emit('call-error', 'ব্যবহারকারী অনলাইনে নেই।');
    const id = String(callId || `${socket.id}-${Date.now()}`);
    activeCalls.set(id, { caller: from, callee: target });
    io.to(targetSocket).emit('incoming-call', { from, callId: id });
    socket.emit('ringing', { to: target, callId: id });
  });

  socket.on('call-accept', ({ callId }) => {
    const call = activeCalls.get(String(callId));
    if (!call || call.callee !== socket.data.userId) return;
    const callerSocket = users.get(call.caller);
    if (callerSocket) io.to(callerSocket).emit('call-accepted', { by: call.callee, callId });
  });
  socket.on('call-reject', ({ callId }) => {
    const call = activeCalls.get(String(callId));
    if (!call || call.callee !== socket.data.userId) return;
    const callerSocket = users.get(call.caller);
    if (callerSocket) io.to(callerSocket).emit('call-rejected', { by: call.callee, callId });
    activeCalls.delete(String(callId));
  });
  socket.on('webrtc-signal', ({ to, callId, description, candidate }) => {
    const targetSocket = users.get(String(to || '').toLowerCase());
    if (targetSocket) io.to(targetSocket).emit('webrtc-signal', { from: socket.data.userId, callId, description, candidate });
  });
  socket.on('end-call', ({ callId }) => {
    const call = activeCalls.get(String(callId));
    if (!call) return;
    const other = call.caller === socket.data.userId ? call.callee : call.caller;
    const otherSocket = users.get(other);
    if (otherSocket) io.to(otherSocket).emit('call-ended', { callId, by: socket.data.userId });
    activeCalls.delete(String(callId));
  });

  socket.on('disconnect', () => {
    const userId = socketUsers.get(socket.id);
    if (userId && users.get(userId) === socket.id) users.delete(userId);
    socketUsers.delete(socket.id);
    for (const [id, call] of activeCalls) {
      if (call.caller === userId || call.callee === userId) {
        const other = call.caller === userId ? call.callee : call.caller;
        const otherSocket = users.get(other);
        if (otherSocket) io.to(otherSocket).emit('call-ended', { callId: id, by: userId });
        activeCalls.delete(id);
      }
    }
  });
});

server.listen(PORT, '0.0.0.0', () => console.log(`RFL Call signaling server listening on ${PORT}`));
