/**
 * What goes over the wire: compressed answers kept ready, and the live stream.
 */
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { promisify } from 'node:util';

const brotli = promisify(zlib.brotliCompress);
const gzip = promisify(zlib.gzip);

/** The best encoding the browser takes: brotli, gzip or none. */
export function encodingFor(req) {
  const accepted = String(req.headers['accept-encoding'] ?? '');
  return /\bbr\b/.test(accepted) ? 'br' : /\bgzip\b/.test(accepted) ? 'gzip' : null;
}

/**
 * A JSON answer compressed once and handed to everyone who asks. Each encoding
 * is made on first use and shared by the requests that wait for it.
 */
export class Payload {
  constructor(text) {
    this.text = text;
    this.etag = `W/"${crypto.createHash('sha1').update(text).digest('base64url').slice(0, 20)}"`;
    this.bodies = new Map();
  }

  body(encoding) {
    if (!encoding) return Promise.resolve(Buffer.from(this.text));
    let body = this.bodies.get(encoding);
    if (!body) {
      const raw = Buffer.from(this.text);
      body = encoding === 'br'
        ? brotli(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length } })
        : gzip(raw, { level: 6 });
      this.bodies.set(encoding, body);
    }
    return body;
  }
}

/** Server-sent events to every open page, compressed when the browser takes it. */
export class Stream {
  constructor({ most = 200 } = {}) {
    this.most = most;
    this.clients = new Set();
    // Proxies and sleeping laptops drop a silent connection: a comment keeps it warm.
    this.beat = setInterval(() => this.write(':\n\n'), 20_000);
    this.beat.unref();
  }

  get size() { return this.clients.size; }

  open(req, res, headers) {
    if (this.clients.size >= this.most) return false;
    const zipped = /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''));
    res.writeHead(200, { ...headers, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no', ...(zipped ? { 'Content-Encoding': 'gzip' } : {}) });
    const pipe = zipped ? zlib.createGzip({ level: 4, flush: zlib.constants.Z_SYNC_FLUSH }) : res;
    if (zipped) pipe.pipe(res);
    const client = { pipe, res };
    this.clients.add(client);
    const close = () => { this.clients.delete(client); if (zipped) pipe.destroy(); };
    res.on('close', close);
    res.on('error', close);
    pipe.on('error', close);
    this.one(client, 'retry: 2000\n\n');
    return client;
  }

  one(client, text) {
    // A reader that has fallen far behind is dropped: it reconnects and starts from a fresh snapshot.
    if (client.res.writableLength > 4_000_000) { client.res.destroy(); return; }
    client.pipe.write(text);
    if (client.pipe !== client.res) client.pipe.flush();
  }

  write(text) { for (const client of this.clients) this.one(client, text); }
  send(event, data, client = null) {
    const text = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    if (client) this.one(client, text); else this.write(text);
  }
}
