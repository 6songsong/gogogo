import { io, type Socket } from 'socket.io-client';

export function createChatSocket(): Socket {
  return io('/chat', {
    withCredentials: true,
    transports: ['websocket', 'polling'],
  });
}
