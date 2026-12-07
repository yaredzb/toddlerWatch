import type { SocketFactory } from '../sim/RosbridgeClient';

/** In-memory stand-in for a rosbridge WebSocket. */
export class FakeSocket {
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  readyState = 0;
  sent: Record<string, unknown>[] = [];

  send(data: string) {
    this.sent.push(JSON.parse(data));
  }

  close() {
    this.readyState = 3;
  }

  open() {
    this.readyState = 1;
    this.onopen?.();
  }

  drop() {
    this.readyState = 3;
    this.onclose?.();
  }

  /** Delivers a message from rosbridge on a topic. */
  deliver(topic: string, msg: unknown) {
    this.onmessage?.({ data: JSON.stringify({ op: 'publish', topic, msg }) });
  }

  deliverJson(topic: string, value: unknown) {
    this.deliver(topic, { data: JSON.stringify(value) });
  }

  /** Commands the app published, decoded. */
  commands(): Record<string, unknown>[] {
    return this.sent
      .filter((m) => m.op === 'publish' && m.topic === '/toddlerwatch/command')
      .map((m) => JSON.parse((m.msg as { data: string }).data));
  }
}

export function fakeFactory() {
  const sockets: FakeSocket[] = [];
  const factory: SocketFactory = () => {
    const socket = new FakeSocket();
    sockets.push(socket);
    return socket;
  };
  return { factory, sockets, latest: () => sockets[sockets.length - 1] };
}
