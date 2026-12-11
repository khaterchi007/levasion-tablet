import { useCallback, useEffect, useRef, useState } from 'react';
import { Vibration } from 'react-native';
import { io, type Socket } from 'socket.io-client';
import { useAudioPlayer } from 'expo-audio';
import { api, ApiError } from './api';
import { API_URL } from './config';
import type { Order, OrderStatus } from './types';

// Une commande reste à l'écran jusqu'à son paiement (ou son annulation)
const ACTIVE: OrderStatus[] = ['new', 'accepted', 'served'];

/**
 * Commandes actives, synchronisées en temps réel (Socket.IO).
 * À chaque (re)connexion on recharge la liste complète pour ne rien rater.
 */
export function useOrders(token: string, onUnauthorized: () => void) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const player = useAudioPlayer(require('../assets/new-order.wav'));

  const upsert = useCallback((o: Order) => {
    setOrders((list) => {
      const rest = list.filter((x) => x.id !== o.id);
      return ACTIVE.includes(o.status) ? [...rest, o].sort((a, b) => a.createdAt.localeCompare(b.createdAt)) : rest;
    });
  }, []);

  const handleError = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) return onUnauthorized();
      setError((e as Error).message);
    },
    [onUnauthorized],
  );

  const reload = useCallback(() => {
    api.orders(token).then((o) => (setOrders(o), setError(null)), handleError);
  }, [token, handleError]);

  useEffect(() => {
    const socket = io(API_URL, {
      path: '/socket.io',
      auth: { token },
      transports: ['websocket'],
      reconnectionDelayMax: 5000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      reload();
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', (err) => {
      setConnected(false);
      if (err.message === 'unauthorized') onUnauthorized();
    });
    socket.on('order:new', (o: Order) => {
      upsert(o);
      Vibration.vibrate([0, 400, 200, 400]);
      player.seekTo(0).then(() => player.play()).catch(() => {});
    });
    socket.on('order:updated', (o: Order) => upsert(o));
    socket.on('orders:purged', () => reload()); // purge nocturne (00:30 payées, 06:00 toutes)

    return () => {
      socket.removeAllListeners();
      socket.close();
    };
  }, [token, reload, upsert, onUnauthorized, player]);

  const setStatus = useCallback(
    async (id: string, status: OrderStatus) => {
      try {
        upsert(await api.setStatus(token, id, status));
      } catch (e) {
        handleError(e);
      }
    },
    [token, upsert, handleError],
  );

  return { orders, connected, error, reload, setStatus };
}
