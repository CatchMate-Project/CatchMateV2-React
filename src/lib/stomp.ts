import { Client, type IFrame, type IMessage, type StompSubscription } from '@stomp/stompjs';
import { API_BASE_URL } from './axios';

type Handler = (payload: unknown) => void;

type Entry = {
  destination: string;
  handler: Handler;
  stompSub?: StompSubscription;
};

export type StompError = {
  code?: string;
  message: string;
  raw?: IFrame;
};

let client: Client | null = null;
let connectPromise: Promise<void> | null = null;
let resolveConnect: ((value: void | PromiseLike<void>) => void) | null = null;
let rejectConnect: ((err: unknown) => void) | null = null;

const entries = new Map<symbol, Entry>();
let pendingPublishes: Array<{ destination: string; body: unknown }> = [];
const reconnectListeners = new Set<() => void>();
const errorListeners = new Set<(e: StompError) => void>();
let firstConnectDone = false;

function buildWsUrl(): string {
  // Raw WebSocket URL (ws:// or wss://). Vite proxy handles forwarding to backend.
  const base = API_BASE_URL || window.location.origin;
  return base.replace(/^http/i, 'ws') + '/ws/chat';
}

function parseFrameBody(frame: IMessage): unknown {
  if (!frame.body) return null;
  try {
    return JSON.parse(frame.body);
  } catch {
    return frame.body;
  }
}

function parseError(frame: IFrame): StompError {
  const message = frame.headers['message'] ?? 'STOMP error';
  let code: string | undefined;
  try {
    const body = frame.body ? JSON.parse(frame.body) : null;
    if (body && typeof body === 'object' && 'code' in body) {
      code = String((body as Record<string, unknown>).code);
    }
  } catch {
    /* no body */
  }
  return { code, message, raw: frame };
}

const DEBUG = true;

function attachSubscription(entry: Entry) {
  if (!client?.connected) return;
  entry.stompSub = client.subscribe(entry.destination, (frame: IMessage) => {
    if (DEBUG) console.log('[STOMP recv]', entry.destination, frame.body);
    entry.handler(parseFrameBody(frame));
  });
  if (DEBUG) console.log('[STOMP subscribe]', entry.destination);
}

function flushPending() {
  if (!client?.connected) return;
  const queue = pendingPublishes;
  pendingPublishes = [];
  for (const p of queue) {
    client.publish({
      destination: p.destination,
      body: JSON.stringify(p.body ?? {}),
    });
  }
}

function ensureClient(accessToken: string) {
  if (client) {
    client.connectHeaders = { Authorization: `Bearer ${accessToken}` };
    return;
  }
  client = new Client({
    brokerURL: buildWsUrl(),
    connectHeaders: { Authorization: `Bearer ${accessToken}` },
    reconnectDelay: 3000,
    heartbeatIncoming: 10_000,
    heartbeatOutgoing: 10_000,
    debug: (str: string) => {
      if (DEBUG) console.log('[STOMP]', str);
    },
    onConnect: () => {
      for (const entry of entries.values()) {
        try {
          attachSubscription(entry);
        } catch (err) {
          errorListeners.forEach((cb) =>
            cb({ message: `subscribe ${entry.destination} failed: ${String(err)}` }),
          );
        }
      }
      flushPending();
      if (resolveConnect) {
        resolveConnect();
        resolveConnect = null;
        rejectConnect = null;
        connectPromise = null;
      }
      if (firstConnectDone) {
        reconnectListeners.forEach((cb) => {
          try {
            cb();
          } catch {
            /* ignore listener errors */
          }
        });
      } else {
        firstConnectDone = true;
      }
    },
    onStompError: (frame) => {
      const err = parseError(frame);
      errorListeners.forEach((cb) => cb(err));
      if (rejectConnect) {
        rejectConnect(err);
        resolveConnect = null;
        rejectConnect = null;
        connectPromise = null;
      }
    },
    onWebSocketClose: () => {
      for (const entry of entries.values()) entry.stompSub = undefined;
    },
    onWebSocketError: (evt) => {
      errorListeners.forEach((cb) =>
        cb({ message: `WebSocket error: ${String((evt as Event)?.type ?? 'unknown')}` }),
      );
    },
  });
}

export const stompManager = {
  async connect(accessToken: string): Promise<void> {
    ensureClient(accessToken);
    if (!client) return;
    if (client.connected) return;
    if (connectPromise) return connectPromise;
    connectPromise = new Promise<void>((resolve, reject) => {
      resolveConnect = resolve;
      rejectConnect = reject;
    });
    if (!client.active) client.activate();
    return connectPromise;
  },
  disconnect(): void {
    if (!client) return;
    try {
      for (const entry of entries.values()) {
        try {
          entry.stompSub?.unsubscribe();
        } catch {
          /* ignore */
        }
      }
      client.deactivate().catch(() => undefined);
    } catch {
      /* ignore */
    }
    entries.clear();
    pendingPublishes = [];
    reconnectListeners.clear();
    errorListeners.clear();
    firstConnectDone = false;
    connectPromise = null;
    resolveConnect = null;
    rejectConnect = null;
    client = null;
  },
  isConnected(): boolean {
    return Boolean(client?.connected);
  },
  subscribe<T>(destination: string, handler: (payload: T) => void): () => void {
    const key = Symbol(destination);
    const entry: Entry = {
      destination,
      handler: handler as Handler,
    };
    entries.set(key, entry);
    attachSubscription(entry);
    return () => {
      const e = entries.get(key);
      if (e?.stompSub) {
        try {
          e.stompSub.unsubscribe();
        } catch {
          /* ignore */
        }
      }
      entries.delete(key);
    };
  },
  publish(destination: string, body: unknown): void {
    if (DEBUG) console.log('[STOMP send]', destination, body, 'connected=', Boolean(client?.connected));
    if (client?.connected) {
      client.publish({ destination, body: JSON.stringify(body ?? {}) });
    } else {
      pendingPublishes.push({ destination, body });
    }
  },
  onReconnect(cb: () => void): () => void {
    reconnectListeners.add(cb);
    return () => {
      reconnectListeners.delete(cb);
    };
  },
  onError(cb: (e: StompError) => void): () => void {
    errorListeners.add(cb);
    return () => {
      errorListeners.delete(cb);
    };
  },
};
