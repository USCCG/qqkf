import { WebSocketServer, type WebSocket } from 'ws';

// Just enough of a Nostr relay (NIP-01) for two browsers on this machine to find each other.
type Filter = Record<string, unknown>;
interface Event {
	id: string;
	kind: number;
	tags: string[][];
}

const matches = (event: Event, filter: Filter): boolean =>
	Object.entries(filter).every(([key, wanted]) => {
		if (!Array.isArray(wanted)) return true;
		if (key === 'kinds') return wanted.includes(event.kind);
		return event.tags.some(([name, value]) => `#${name ?? ''}` === key && wanted.includes(value));
	});

export function startRelay(port: number): WebSocketServer {
	const subscriptions = new Map<WebSocket, Map<string, Filter[]>>();
	const server = new WebSocketServer({ port });
	server.on('connection', (socket) => {
		const mine = new Map<string, Filter[]>();
		subscriptions.set(socket, mine);
		socket.on('close', () => subscriptions.delete(socket));
		socket.on('message', (raw: Buffer) => {
			const [type, first, ...rest] = JSON.parse(raw.toString('utf8')) as [
				string,
				unknown,
				...Filter[]
			];
			if (type === 'REQ') {
				mine.set(String(first), rest);
				socket.send(JSON.stringify(['EOSE', first]));
			} else if (type === 'CLOSE') {
				mine.delete(String(first));
			} else if (type === 'EVENT') {
				const event = first as Event;
				socket.send(JSON.stringify(['OK', event.id, true, '']));
				for (const [other, theirs] of subscriptions) {
					for (const [id, filters] of theirs) {
						if (filters.some((filter) => matches(event, filter))) {
							other.send(JSON.stringify(['EVENT', id, event]));
						}
					}
				}
			}
		});
	});
	return server;
}
