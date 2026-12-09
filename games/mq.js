/* Минимальный клиент MQTT 3.1.1 поверх WebSocket (QoS 0).
   Игровые данные ходят через публичные MQTT-серверы (работает и в мобильных сетях). */
const te = new TextEncoder(), td = new TextDecoder();
const rnd = n => { const a = 'abcdefghijklmnopqrstuvwxyz0123456789', r = new Uint32Array(n); crypto.getRandomValues(r); let s = ''; r.forEach(x => { s += a[x % 36]; }); return s; };
const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://mqtt.eclipseprojects.io:443/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];
class MQ {
  constructor(url) { this.url = url; this.cid = 'ym' + rnd(18); this.subs = new Set(); this.onMsg = () => {}; this.onState = () => {}; this.ok = false; this.closed = false; this.buf = new Uint8Array(0); this.pid = 1; this.queue = []; this.backoff = 1000; this.lastIn = 0; }
  start(timeout) {
    return new Promise(res => { this._res = res; this._open(); this._t = setTimeout(() => { if (this._res) { this._res(false); this._res = null; } }, timeout || 8000); });
  }
  _open() {
    if (this.closed) return;
    let ws; try { ws = new WebSocket(this.url, ['mqtt']); } catch (e) { this.ws = null; return this._retry(); }
    this.ws = ws; ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0);
    ws.onopen = () => this._send(this._pkt(0x10, this._str('MQTT'), Uint8Array.of(4, 0x02, 0, 30), this._str(this.cid)));
    ws.onmessage = e => { this.lastIn = Date.now(); if (e.data instanceof ArrayBuffer) this._feed(new Uint8Array(e.data)); };
    ws.onclose = ws.onerror = () => { if (this.ws === ws) this._lost(); };
  }
  _lost() {
    const was = this.ok; this.ok = false;
    const ws = this.ws; this.ws = null; try { ws && ws.close(); } catch (e) {}
    clearInterval(this._ping);
    if (was) this.onState(false);
    this._retry();
  }
  _retry() { if (this.closed) return; clearTimeout(this._rt); this._rt = setTimeout(() => this._open(), this.backoff); this.backoff = Math.min(this.backoff * 1.6, 8000); }
  _str(s) { const b = te.encode(s), o = new Uint8Array(2 + b.length); o[0] = b.length >> 8; o[1] = b.length & 255; o.set(b, 2); return o; }
  _pkt(type, ...parts) {
    const len = parts.reduce((a, p) => a + p.length, 0), hdr = [type]; let x = len;
    do { let d = x % 128; x = Math.floor(x / 128); if (x > 0) d |= 128; hdr.push(d); } while (x > 0);
    const out = new Uint8Array(hdr.length + len); out.set(hdr, 0); let o = hdr.length;
    parts.forEach(p => { out.set(p, o); o += p.length; }); return out;
  }
  _subPkt(t) { const id = (this.pid++ & 0xffff) || 1; return this._pkt(0x82, Uint8Array.of(id >> 8, id & 255), this._str(t), Uint8Array.of(0)); }
  _feed(chunk) {
    const b = new Uint8Array(this.buf.length + chunk.length); b.set(this.buf); b.set(chunk, this.buf.length); this.buf = b;
    for (;;) {
      if (this.buf.length < 2) return;
      let mul = 1, len = 0, i = 1, byte;
      do { if (i >= this.buf.length) return; byte = this.buf[i++]; len += (byte & 127) * mul; mul *= 128; if (i > 5) return this._lost(); } while (byte & 128);
      if (this.buf.length < i + len) return;
      const type = this.buf[0], body = this.buf.slice(i, i + len);
      this.buf = this.buf.slice(i + len);
      this._handle(type, body);
    }
  }
  _handle(type, body) {
    const t = type >> 4;
    if (t === 2) {
      if (body[1] !== 0) return this._lost();
      this.ok = true; this.backoff = 1000; clearTimeout(this._t);
      this.subs.forEach(s => this._send(this._subPkt(s)));
      const q = this.queue; this.queue = []; q.forEach(p => this._send(p));
      clearInterval(this._ping);
      this._ping = setInterval(() => { if (Date.now() - this.lastIn > 50000) return this._lost(); this._send(Uint8Array.of(0xC0, 0)); }, 20000);
      this.onState(true);
      if (this._res) { this._res(true); this._res = null; }
    } else if (t === 3) {
      const qos = (type >> 1) & 3, tl = (body[0] << 8) | body[1], topic = td.decode(body.subarray(2, 2 + tl)); let o = 2 + tl;
      if (qos > 0) { const id = (body[o] << 8) | body[o + 1]; o += 2; if (qos === 1) this._send(Uint8Array.of(0x40, 2, id >> 8, id & 255)); }
      try { this.onMsg(topic, body.subarray(o)); } catch (e) { console.warn(e); }
    }
  }
  _send(p) { if (this.ws && this.ws.readyState === 1) { try { this.ws.send(p); return true; } catch (e) {} } return false; }
  sub(t) { this.subs.add(t); if (this.ok) this._send(this._subPkt(t)); }
  pub(t, str) { const p = this._pkt(0x30, this._str(t), te.encode(str)); if (this.ok) this._send(p); else if (this.queue.length < 40) this.queue.push(p); }
  nudge() { if (!this.ok && !this.closed) { clearTimeout(this._rt); this.backoff = 1000; if (!this.ws) this._open(); } }
  close() { this.closed = true; clearInterval(this._ping); clearTimeout(this._rt); clearTimeout(this._t); try { if (this.ok) this._send(Uint8Array.of(0xE0, 0)); this.ws && this.ws.close(); } catch (e) {} this.ws = null; this.ok = false; }
}
