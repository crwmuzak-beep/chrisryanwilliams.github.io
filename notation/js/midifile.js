// Standard MIDI File reading and writing.
import { TPQ, allStaves, playbackNotes } from './model.js';

function vlq(n) {
  const bytes = [n & 0x7f];
  n >>= 7;
  while (n > 0) {
    bytes.unshift((n & 0x7f) | 0x80);
    n >>= 7;
  }
  return bytes;
}

function str(s) {
  return [...new TextEncoder().encode(s)];
}

function u32(n) {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
}

function chunk(type, data) {
  return [...str(type), ...u32(data.length), ...data];
}

function trackChunk(events) {
  // events: [{tick, bytes}] (unsorted ok)
  events.sort((a, b) => a.tick - b.tick || a.order - b.order);
  const data = [];
  let last = 0;
  for (const e of events) {
    data.push(...vlq(e.tick - last), ...e.bytes);
    last = e.tick;
  }
  data.push(0, 0xff, 0x2f, 0);
  return chunk('MTrk', data);
}

function meta(type, payload) {
  return [0xff, type, ...vlq(payload.length), ...payload];
}

// Type 1 file: a conductor track plus one track per instrument.
// Pass instIds to export only some instruments.
export function writeMidi(score, instIds = null) {
  const notes = playbackNotes(score);
  const staves = allStaves(score);
  const tempo = Math.round(60000000 / score.tempo);
  const conductor = [
    { tick: 0, order: 0, bytes: meta(0x03, str(score.title || 'Score')) },
    { tick: 0, order: 1, bytes: meta(0x51, [(tempo >> 16) & 255, (tempo >> 8) & 255, tempo & 255]) },
    { tick: 0, order: 2, bytes: meta(0x58, [score.time.num, Math.log2(score.time.den), 24, 8]) },
    { tick: 0, order: 3, bytes: meta(0x59, [score.fifths & 255, 0]) },
  ];
  const tracks = [trackChunk(conductor)];
  for (const inst of score.instruments) {
    if (instIds && !instIds.includes(inst.id)) continue;
    const ch = (inst.channel - 1) & 15;
    const evs = [{ tick: 0, order: 0, bytes: meta(0x03, str(inst.name)) }];
    for (const n of notes) {
      if (staves[n.staffIdx].inst !== inst) continue;
      evs.push({ tick: n.tick, order: 2, bytes: [0x90 | ch, n.midi, n.vel] });
      evs.push({ tick: n.tick + n.dur, order: 1, bytes: [0x80 | ch, n.midi, 0] });
    }
    tracks.push(trackChunk(evs));
  }
  const header = chunk('MThd', [0, 1, 0, tracks.length, (TPQ >> 8) & 255, TPQ & 255]);
  return new Uint8Array([...header, ...tracks.flat()]);
}

// Returns { tempo, time, fifths, tracks: [{ name, notes: [{start,end,midi,ch}] }] }
// with times rescaled to TPQ.
export function readMidi(buffer) {
  const d = new DataView(buffer);
  let p = 0;
  const id = () => String.fromCharCode(d.getUint8(p), d.getUint8(p + 1), d.getUint8(p + 2), d.getUint8(p + 3));
  if (id() !== 'MThd') throw new Error('Not a MIDI file');
  const hlen = d.getUint32(p + 4);
  const division = d.getUint16(p + 12);
  if (division & 0x8000) throw new Error('SMPTE-timed MIDI files are not supported');
  const scale = TPQ / division;
  p += 8 + hlen;
  const result = { tempo: null, time: null, fifths: null, tracks: [] };

  while (p + 8 <= d.byteLength) {
    const type = id();
    const len = d.getUint32(p + 4);
    p += 8;
    const end = p + len;
    if (type !== 'MTrk') {
      p = end;
      continue;
    }
    let tick = 0;
    let status = 0;
    const track = { name: '', notes: [] };
    const open = new Map();
    const readVlq = () => {
      let v = 0;
      let b;
      do {
        b = d.getUint8(p++);
        v = (v << 7) | (b & 0x7f);
      } while (b & 0x80);
      return v;
    };
    while (p < end) {
      tick += readVlq();
      let b = d.getUint8(p);
      if (b & 0x80) {
        status = b;
        p++;
      }
      const s = status & 0xf0;
      const ch = status & 0x0f;
      if (status === 0xff) {
        const mt = d.getUint8(p++);
        const ml = readVlq();
        const bytes = new Uint8Array(buffer, p, ml);
        if (mt === 0x03 && !track.name) track.name = new TextDecoder().decode(bytes);
        if (mt === 0x51 && result.tempo === null) result.tempo = Math.round(60000000 / ((bytes[0] << 16) | (bytes[1] << 8) | bytes[2]));
        if (mt === 0x58 && result.time === null) result.time = { num: bytes[0], den: 2 ** bytes[1] };
        if (mt === 0x59 && result.fifths === null) result.fifths = (bytes[0] << 24) >> 24;
        p += ml;
      } else if (status === 0xf0 || status === 0xf7) {
        p += readVlq();
      } else if (s === 0x90 || s === 0x80) {
        const note = d.getUint8(p++);
        const vel = d.getUint8(p++);
        const key = ch * 128 + note;
        const t = Math.round(tick * scale);
        if (s === 0x90 && vel > 0) {
          if (!open.has(key)) open.set(key, []);
          open.get(key).push(t);
        } else if (open.has(key) && open.get(key).length) {
          const st = open.get(key).shift();
          track.notes.push({ start: st, end: Math.max(t, st + 1), midi: note, ch });
        }
      } else if (s === 0xc0 || s === 0xd0) {
        p += 1;
      } else {
        p += 2;
      }
    }
    if (track.notes.length) result.tracks.push(track);
    p = end;
  }
  return result;
}
