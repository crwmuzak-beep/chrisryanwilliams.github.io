// Staffline Max for Live device: local WebSocket bridge (Node for Max).
//
// Every Staffline device in a Live set runs this script, but only the first one
// to start owns the port. The others wait in standby and take over if it goes away.
// Score data reaches every device through the global [send staffline_score].
//
// Browser -> device:  {"type":"score","notes":{"1":[tick,dur,pitch,vel,...]},"names":{"1":"Piano"}}
// Device  -> browser: {"type":"transport","tick":0,"playing":1,"tempo":120}
//                     {"type":"note","ch":1,"pitch":60,"vel":100,"tick":480,"on":1}

const Max = require('max-api');
const http = require('http');
const crypto = require('crypto');

const PORT = 8723;
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const CHUNK = 400; // numbers per Max message

let owner = false;
const clients = new Set();
let lastScore = null;

function status() {
  if (!owner) {
    Max.outlet('status', 'standby (another Staffline device is linking)');
    return;
  }
  const n = clients.size;
  Max.outlet('status', n ? `browser connected (${n})` : `waiting for Staffline on port ${PORT}`);
  Max.outlet('browsers', n);
}

function start() {
  const srv = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
    res.end('Staffline Max for Live device\n');
  });

  srv.on('upgrade', (req, socket) => {
    const key = req.headers['sec-websocket-key'];
    if (!key) {
      socket.destroy();
      return;
    }
    const accept = crypto.createHash('sha1').update(key + GUID).digest('base64');
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
    );
    socket.setNoDelay(true);
    const c = { socket, buf: Buffer.alloc(0), frag: [] };
    clients.add(c);
    status();
    const drop = () => {
      if (clients.delete(c)) status();
    };
    socket.on('data', (d) => {
      c.buf = Buffer.concat([c.buf, d]);
      try {
        parse(c);
      } catch (e) {
        socket.destroy();
      }
    });
    socket.on('close', drop);
    socket.on('error', drop);
  });

  srv.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
      owner = false;
      status();
      setTimeout(start, 5000);
    } else {
      Max.post(`Staffline server error: ${e.message}`);
      setTimeout(start, 5000);
    }
  });

  srv.listen(PORT, '127.0.0.1', () => {
    owner = true;
    status();
  });
}

function parse(c) {
  while (c.buf.length >= 2) {
    const b0 = c.buf[0];
    const b1 = c.buf[1];
    const fin = (b0 & 0x80) !== 0;
    const op = b0 & 0x0f;
    const masked = (b1 & 0x80) !== 0;
    let len = b1 & 0x7f;
    let off = 2;
    if (len === 126) {
      if (c.buf.length < 4) return;
      len = c.buf.readUInt16BE(2);
      off = 4;
    } else if (len === 127) {
      if (c.buf.length < 10) return;
      len = Number(c.buf.readBigUInt64BE(2));
      off = 10;
    }
    const maskAt = off;
    if (masked) off += 4;
    if (c.buf.length < off + len) return;
    let payload = Buffer.from(c.buf.subarray(off, off + len));
    if (masked) {
      const m = c.buf.subarray(maskAt, maskAt + 4);
      for (let i = 0; i < payload.length; i++) payload[i] ^= m[i & 3];
    }
    c.buf = c.buf.subarray(off + len);
    if (op === 8) {
      c.socket.end();
      return;
    }
    if (op === 9) {
      frame(c, payload, 10);
      continue;
    }
    if (op === 0 || op === 1 || op === 2) {
      c.frag.push(payload);
      if (fin) {
        const text = Buffer.concat(c.frag).toString('utf8');
        c.frag = [];
        onBrowserMessage(text);
      }
    }
  }
}

function frame(c, data, op = 1) {
  const p = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
  let h;
  if (p.length < 126) h = Buffer.from([0x80 | op, p.length]);
  else if (p.length < 65536) {
    h = Buffer.alloc(4);
    h[0] = 0x80 | op;
    h[1] = 126;
    h.writeUInt16BE(p.length, 2);
  } else {
    h = Buffer.alloc(10);
    h[0] = 0x80 | op;
    h[1] = 127;
    h.writeBigUInt64BE(BigInt(p.length), 2);
  }
  c.socket.write(Buffer.concat([h, p]));
}

function broadcast(obj) {
  if (!owner) return;
  const s = JSON.stringify(obj);
  for (const c of clients) frame(c, s);
}

function sendScoreToDevices(m) {
  Max.outlet('begin');
  for (const ch of Object.keys(m.names || {})) Max.outlet('iname', Number(ch), String(m.names[ch]));
  const notes = m.notes || {};
  for (const ch of Object.keys(notes)) {
    const arr = notes[ch];
    for (let i = 0; i < arr.length; i += CHUNK) Max.outlet('add', Number(ch), ...arr.slice(i, i + CHUNK));
  }
  Max.outlet('end');
}

function onBrowserMessage(text) {
  let m;
  try {
    m = JSON.parse(text);
  } catch (e) {
    return;
  }
  if (m.type === 'score') {
    lastScore = m;
    sendScoreToDevices(m);
  }
}

// ---- messages from the Max patch ----
Max.addHandler('transport', (tick, playing, tempo) => {
  broadcast({ type: 'transport', tick: Number(tick), playing: Number(playing), tempo: Number(tempo) });
});

Max.addHandler('note', (ch, pitch, vel, tick, on) => {
  broadcast({ type: 'note', ch: Number(ch), pitch: Number(pitch), vel: Number(vel), tick: Number(tick), on: Number(on) });
});

// A device was just added to the set: give it the current score.
Max.addHandler('hello', () => {
  if (owner && lastScore) sendScoreToDevices(lastScore);
  if (owner) status();
});

start();
