/**
 * Minimal client for the rosbridge v2 protocol (rosbridge_suite) over WebSocket.
 * Works on ROS 1 and ROS 2, on web and native, with no native module.
 *
 * Keeps subscriptions and advertisements across reconnects, and retries while started.
 */

export type ConnectionState = 'idle' | 'connecting' | 'connected' | 'unreachable';

type SocketLike = {
  onopen: (() => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  readyState: number;
  send(data: string): void;
  close(): void;
};

export type SocketFactory = (url: string) => SocketLike;

type Subscription = { topic: string; type: string; throttleMs?: number; handler: (msg: unknown) => void };

const OPEN = 1;
const RETRY_MS = 3_000;

const defaultFactory: SocketFactory = (url) => new WebSocket(url) as unknown as SocketLike;

export class RosbridgeClient {
  private socket: SocketLike | null = null;
  private started = false;
  private retry?: ReturnType<typeof setTimeout>;
  private nextId = 0;
  private subscriptions = new Map<string, Subscription>();
  private advertised = new Map<string, string>();
  private stateListeners = new Set<(state: ConnectionState) => void>();
  state: ConnectionState = 'idle';

  constructor(
    private url: string,
    private factory: SocketFactory = defaultFactory,
  ) {}

  get address(): string {
    return this.url;
  }

  setUrl(url: string): void {
    if (url === this.url) return;
    this.url = url;
    if (this.started) {
      this.closeSocket();
      this.open();
    }
  }

  start(): void {
    if (this.started) return;
    this.started = true;
    this.open();
  }

  stop(): void {
    this.started = false;
    this.closeSocket();
    this.setState('idle');
  }

  onState(listener: (state: ConnectionState) => void): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  subscribe(topic: string, type: string, handler: (msg: unknown) => void, throttleMs?: number): () => void {
    const id = `sub-${++this.nextId}`;
    this.subscriptions.set(id, { topic, type, throttleMs, handler });
    if (this.isOpen) this.sendSubscribe(id, this.subscriptions.get(id)!);
    return () => {
      this.subscriptions.delete(id);
      if (this.isOpen) this.raw({ op: 'unsubscribe', id, topic });
    };
  }

  advertise(topic: string, type: string): void {
    if (this.advertised.has(topic)) return;
    this.advertised.set(topic, type);
    if (this.isOpen) this.raw({ op: 'advertise', topic, type });
  }

  /** Returns false when not connected; nothing is queued, so stale commands never fire later. */
  publish(topic: string, msg: unknown): boolean {
    if (!this.isOpen) return false;
    this.raw({ op: 'publish', topic, msg });
    return true;
  }

  get isOpen(): boolean {
    return this.socket?.readyState === OPEN;
  }

  // Internals

  private open(): void {
    clearTimeout(this.retry);
    this.setState(this.state === 'unreachable' ? 'unreachable' : 'connecting');
    let socket: SocketLike;
    try {
      socket = this.factory(this.url);
    } catch {
      this.scheduleRetry();
      return;
    }
    this.socket = socket;
    socket.onopen = () => {
      if (this.socket !== socket) return;
      this.setState('connected');
      this.advertised.forEach((type, topic) => this.raw({ op: 'advertise', topic, type }));
      this.subscriptions.forEach((sub, id) => this.sendSubscribe(id, sub));
    };
    socket.onmessage = (event) => {
      if (this.socket !== socket || typeof event.data !== 'string') return;
      let message: { op?: string; topic?: string; msg?: unknown };
      try {
        message = JSON.parse(event.data);
      } catch {
        return;
      }
      if (message.op !== 'publish') return;
      this.subscriptions.forEach((sub) => {
        if (sub.topic === message.topic) sub.handler(message.msg);
      });
    };
    socket.onerror = () => {
      /* onclose follows */
    };
    socket.onclose = () => {
      if (this.socket !== socket) return;
      this.socket = null;
      this.scheduleRetry();
    };
  }

  private scheduleRetry(): void {
    if (!this.started) return;
    this.setState('unreachable');
    clearTimeout(this.retry);
    this.retry = setTimeout(() => this.open(), RETRY_MS);
  }

  private closeSocket(): void {
    clearTimeout(this.retry);
    const socket = this.socket;
    this.socket = null;
    if (socket) {
      socket.onopen = socket.onclose = socket.onerror = socket.onmessage = null;
      try {
        socket.close();
      } catch {
        /* already closed */
      }
    }
  }

  private sendSubscribe(id: string, sub: Subscription): void {
    this.raw({
      op: 'subscribe',
      id,
      topic: sub.topic,
      type: sub.type,
      ...(sub.throttleMs ? { throttle_rate: sub.throttleMs, queue_length: 1 } : {}),
    });
  }

  private raw(message: object): void {
    this.socket?.send(JSON.stringify(message));
  }

  private setState(state: ConnectionState): void {
    if (state === this.state) return;
    this.state = state;
    this.stateListeners.forEach((l) => l(state));
  }
}
