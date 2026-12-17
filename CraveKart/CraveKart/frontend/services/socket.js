import { io } from 'socket.io-client';
import { API_BASE_URL } from './api';

let socketInstance = null;
let currentToken = null;

export function connectSocket(token) {
  if (!token) {
    disconnectSocket();
    return null;
  }
  if (socketInstance && currentToken === token) {
    return socketInstance;
  }
  disconnectSocket();
  currentToken = token;
  socketInstance = io(API_BASE_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });
  return socketInstance;
}

export function getSocket() {
  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
  currentToken = null;
}
