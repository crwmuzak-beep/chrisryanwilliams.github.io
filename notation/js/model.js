// Core music model: pitches, durations, timeline editing and measure layout.
// Times are in ticks, 480 per quarter note.

export const TPQ = 480;
export const STEPS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const STEP_SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];

// Notatable durations, longest first (ticks -> base value + dots).
export const NOTATABLE = [
  { ticks: 2880, code: 'w', dots: 1, type: 'whole' },
  { ticks: 1920, code: 'w', dots: 0, type: 'whole' },
  { ticks: 1440, code: 'h', dots: 1, type: 'half' },
  { ticks: 960, code: 'h', dots: 0, type: 'half' },
  { ticks: 720, code: 'q', dots: 1, type: 'quarter' },
  { ticks: 480, code: 'q', dots: 0, type: 'quarter' },
  { ticks: 360, code: '8', dots: 1, type: 'eighth' },
  { ticks: 240, code: '8', dots: 0, type: 'eighth' },
  { ticks: 180, code: '16', dots: 1, type: '16th' },
  { ticks: 120, code: '16', dots: 0, type: '16th' },
  { ticks: 90, code: '32', dots: 1, type: '32nd' },
  { ticks: 60, code: '32', dots: 0, type: '32nd' },
];
export const MIN_TICKS = 60;

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function keyAlter(fifths, step) {
  if (fifths > 0) return SHARP_ORDER.slice(0, fifths).includes(step) ? 1 : 0;
  if (fifths < 0) return SHARP_ORDER.slice().reverse().slice(0, -fifths).includes(step) ? -1 : 0;
  return 0;
}

export function pitchToMidi(p) {
  return (p.octave + 1) * 12 + STEP_SEMI[p.step] + p.alter;
}

export function diatonic(p) {
  return p.octave * 7 + STEPS.indexOf(p.step);
}

export function fromDiatonic(di, alter = 0) {
  const octave = Math.floor(di / 7);
  return { step: STEPS[((di % 7) + 7) % 7], alter, octave };
}

// Spell a MIDI note number sensibly for the given key signature.
export function midiToPitch(midi, fifths = 0) {
  const pc = ((midi % 12) + 12) % 12;
  let best = null;
  for (const step of STEPS) {
    for (const alter of [-1, 0, 1]) {
      if ((STEP_SEMI[step] + alter + 12) % 12 !== pc) continue;
      let rank;
      if (alter === keyAlter(fifths, step)) rank = 0;
      else if (alter === 0) rank = 1;
      else rank = (alter > 0) === (fifths >= 0) ? 2 : 3;
      if (!best || rank < best.rank) best = { step, alter, rank };
    }
  }
  const octave = Math.floor((midi - STEP_SEMI[best.step] - best.alter) / 12) - 1;
  return { step: best.step, alter: best.alter, octave };
}

export function measureTicks(score) {
  return score.time.num * ((4 * TPQ) / score.time.den);
}

export function sortPitches(pitches) {
  return pitches.sort((a, b) => diatonic(a) - diatonic(b) || a.alter - b.alter);
}

// ---------- score structure ----------

export const CLEF_HOME = { treble: { step: 'B', alter: 0, octave: 4 }, bass: { step: 'D', alter: 0, octave: 3 }, alto: { step: 'C', alter: 0, octave: 4 } };

// Transposition: how far the written part sits above concert pitch,
// in diatonic steps (dia) and semitones (chr).
export const TRANSPOSITIONS = [
  { label: 'Concert pitch', dia: 0, chr: 0 },
  { label: 'in B♭ (major 2nd)', dia: 1, chr: 2 },
  { label: 'in A (minor 3rd)', dia: 2, chr: 3 },
  { label: 'in F (5th)', dia: 4, chr: 7 },
  { label: 'in E♭ alto (major 6th)', dia: 5, chr: 9 },
  { label: 'in E♭ high (minor 3rd down)', dia: -2, chr: -3 },
  { label: 'in B♭ tenor (9th)', dia: 8, chr: 14 },
  { label: 'in E♭ baritone (octave + 6th)', dia: 12, chr: 21 },
  { label: 'Octave higher (guitar, bass)', dia: 7, chr: 12 },
  { label: 'Octave lower (piccolo, glock.)', dia: -7, chr: -12 },
];

export const INSTRUMENTS = [
  { name: 'Piano', staves: ['treble', 'bass'] },
  { name: 'Voice', staves: ['treble'] },
  { name: 'Violin', staves: ['treble'] },
  { name: 'Viola', staves: ['alto'] },
  { name: 'Cello', staves: ['bass'] },
  { name: 'Double Bass', staves: ['bass'], tr: 8 },
  { name: 'Piccolo', staves: ['treble'], tr: 9 },
  { name: 'Flute', staves: ['treble'] },
  { name: 'Oboe', staves: ['treble'] },
  { name: 'Cor anglais', staves: ['treble'], tr: 3 },
  { name: 'Clarinet in B♭', staves: ['treble'], tr: 1 },
  { name: 'Clarinet in A', staves: ['treble'], tr: 2 },
  { name: 'Bass Clarinet in B♭', staves: ['treble'], tr: 6 },
  { name: 'Bassoon', staves: ['bass'] },
  { name: 'Soprano Sax', staves: ['treble'], tr: 1 },
  { name: 'Alto Sax', staves: ['treble'], tr: 4 },
  { name: 'Tenor Sax', staves: ['treble'], tr: 6 },
  { name: 'Baritone Sax', staves: ['treble'], tr: 7 },
  { name: 'Horn in F', staves: ['treble'], tr: 3 },
  { name: 'Trumpet in B♭', staves: ['treble'], tr: 1 },
  { name: 'Trumpet in C', staves: ['treble'] },
  { name: 'Trombone', staves: ['bass'] },
  { name: 'Tuba', staves: ['bass'] },
  { name: 'Guitar', staves: ['treble'], tr: 8 },
  { name: 'Bass Guitar', staves: ['bass'], tr: 8 },
  { name: 'Synth', staves: ['treble'] },
  { name: 'Treble staff', staves: ['treble'] },
  { name: 'Bass staff', staves: ['bass'] },
];

export function makeInstrument(preset, channel) {
  return {
    id: uid(),
    name: preset.name,
    channel,
    transpose: preset.tr ? { dia: TRANSPOSITIONS[preset.tr].dia, chr: TRANSPOSITIONS[preset.tr].chr } : null,
    staves: preset.staves.map((clef) => ({ id: uid(), clef, events: [], spans: [] })),
  };
}

export function newScore() {
  return {
    version: 1,
    title: 'Untitled',
    composer: '',
    tempo: 120,
    time: { num: 4, den: 4 },
    fifths: 0,
    transposed: true,
    instruments: [makeInstrument(INSTRUMENTS[0], 1)],
  };
}

// Every staff in the score as a flat list, in page order.
export function allStaves(score) {
  const out = [];
  score.instruments.forEach((inst, ii) => {
    inst.staves.forEach((staff, si) => out.push({ inst, staff, instIndex: ii, staffInInst: si }));
  });
  return out;
}

export function nextFreeChannel(score) {
  const used = new Set(score.instruments.map((i) => i.channel));
  for (let c = 1; c <= 16; c++) if (!used.has(c)) return c;
  return 1;
}

// ---------- transposition ----------

export function transposePitch(p, dia, chr) {
  const np = fromDiatonic(diatonic(p) + dia, 0);
  np.alter = pitchToMidi(p) + chr - pitchToMidi(np);
  return np;
}

// The written transposition of an instrument, or null when shown at concert pitch.
export function writtenTr(score, inst) {
  const t = inst.transpose;
  return score.transposed !== false && t && (t.dia || t.chr) ? t : null;
}

export function toWritten(p, tr) {
  return tr ? transposePitch(p, tr.dia, tr.chr) : p;
}

export function toConcert(p, tr) {
  return tr ? transposePitch(p, -tr.dia, -tr.chr) : p;
}

// Key signature for a part written with transposition tr.
export function writtenFifths(fifths, tr) {
  if (!tr) return fifths;
  let f = fifths + ((((tr.chr * 7) % 12) + 12) % 12);
  while (f > 7) f -= 12;
  while (f < -7) f += 12;
  if (f > 6 && fifths <= 0) f -= 12;
  return f;
}

// Give every event a unique id and drop markings whose notes are gone.
export function normalize(score) {
  const seen = new Set();
  for (const inst of score.instruments) {
    for (const st of inst.staves) {
      if (!st.spans) st.spans = [];
      for (const ev of st.events) {
        if (!ev.id || seen.has(ev.id)) ev.id = uid();
        seen.add(ev.id);
      }
      const ids = new Map(st.events.map((e, i) => [e.id, i]));
      st.spans = st.spans.filter((sp) => ids.has(sp.from) && ids.has(sp.to) && ids.get(sp.from) <= ids.get(sp.to));
    }
  }
  return score;
}

export const TUPLETS = [
  { label: 'Triplet 3:2', n: 3, of: 2 },
  { label: 'Duplet 2:3', n: 2, of: 3 },
  { label: 'Quintuplet 5:4', n: 5, of: 4 },
  { label: 'Sextuplet 6:4', n: 6, of: 4 },
];

export const DYNAMICS = ['pp', 'p', 'mp', 'mf', 'f', 'ff', 'sfz', 'fp'];
export const DYN_VEL = { ppp: 24, pp: 36, p: 50, mp: 64, mf: 80, f: 96, ff: 110, fff: 122 };

export const ARTICS = {
  staccato: { vf: 'a.', xml: 'staccato', key: ']' },
  accent: { vf: 'a>', xml: 'accent', key: '[' },
  tenuto: { vf: 'a-', xml: 'tenuto', key: "'" },
  marcato: { vf: 'a^', xml: 'strong-accent', key: '\\' },
  staccatissimo: { vf: 'av', xml: 'staccatissimo', key: '' },
  fermata: { vf: 'a@a', xml: 'fermata', key: '' },
};

// ---------- timeline ----------

export function toTimeline(events) {
  let t = 0;
  return events.map((ev, i) => {
    const it = { start: t, ev, i };
    t += ev.dur;
    return it;
  });
}

export function staffEnd(events) {
  return events.reduce((s, e) => s + e.dur, 0);
}

export function eventStart(events, index) {
  let t = 0;
  for (let i = 0; i < index && i < events.length; i++) t += events[i].dur;
  return t;
}

export function indexAtTick(events, tick) {
  let t = 0;
  for (let i = 0; i < events.length; i++) {
    if (t + events[i].dur > tick) return i;
    t += events[i].dur;
  }
  return events.length;
}

const clone = (o) => JSON.parse(JSON.stringify(o));

// items: [{start, ev}] non-overlapping. Gaps become rests.
function fromTimeline(items) {
  items.sort((a, b) => a.start - b.start);
  const out = [];
  let t = 0;
  for (const it of items) {
    if (it.start > t) out.push({ id: uid(), dur: it.start - t, rest: true, pitches: [], tie: false });
    out.push(it.ev);
    t = it.start + it.ev.dur;
  }
  return out;
}

// Replace the span [a, b) of a staff with new events (absolute starts).
// Material that overlaps the edges is trimmed. Returns the new event list.
export function replaceRegion(events, a, b, newItems) {
  const kept = [];
  for (const it of toTimeline(events)) {
    const s = it.start;
    const e = it.start + it.ev.dur;
    if (e <= a || s >= b) {
      kept.push({ start: s, ev: it.ev });
      continue;
    }
    if (s < a) {
      const ev = clone(it.ev);
      ev.dur = a - s;
      ev.tie = false;
      delete ev.tuplet;
      kept.push({ start: s, ev });
    }
    if (e > b) {
      const ev = clone(it.ev);
      ev.dur = e - b;
      ev.id = uid();
      delete ev.artic;
      delete ev.dyn;
      delete ev.tuplet;
      kept.push({ start: b, ev });
    }
  }
  return fromTimeline(kept.concat(newItems.map((n) => ({ start: n.start, ev: n.ev }))));
}

// Overwrite: write an event at tick t, consuming whatever was there.
export function writeAt(events, t, ev) {
  const out = replaceRegion(events, t, t + ev.dur, [{ start: t, ev }]);
  return { events: out, index: out.indexOf(ev) };
}

// Split a span into notatable pieces. Rests are kept on the beat grid:
// a rest only starts where its own (undotted) value would fall.
export function decompose(ticks, pos = 0, rest = false) {
  const pieces = [];
  let left = ticks;
  while (left >= MIN_TICKS) {
    const fits = (n) => n.ticks <= left && n.ticks !== 2880 && (!rest || (pos % n.ticks === 0 && (!n.dots || n.ticks >= 360)));
    const d = NOTATABLE.find(fits) || NOTATABLE[NOTATABLE.length - 1];
    pieces.push(d);
    left -= d.ticks;
    pos += d.ticks;
  }
  return pieces;
}

// Convert raw notes [{start,end,midi}] to staff items, quantized to grid.
export function notesToItems(notes, grid, fifths, offset = 0) {
  const q = (t) => Math.round(t / grid) * grid;
  const byStart = new Map();
  for (const n of notes) {
    const s = q(n.start - offset);
    const e = Math.max(q(n.end - offset), s + grid);
    if (s < 0) continue;
    if (!byStart.has(s)) byStart.set(s, []);
    byStart.get(s).push({ midi: n.midi, end: e });
  }
  const starts = [...byStart.keys()].sort((a, b) => a - b);
  return starts.map((s, i) => {
    const group = byStart.get(s);
    const next = i + 1 < starts.length ? starts[i + 1] : Infinity;
    const maxEnd = Math.max(...group.map((g) => g.end));
    const dur = Math.min(next, maxEnd) - s;
    const midis = [...new Set(group.map((g) => g.midi))];
    const pitches = sortPitches(midis.map((m) => midiToPitch(m, fifths)));
    return { start: s, ev: { id: uid(), dur, rest: false, pitches, tie: false } };
  });
}

// ---------- measure layout (shared by the renderer and MusicXML export) ----------

// Split a staff's events into measures of notatable pieces, with ties and
// accidentals worked out. Pads the remainder of the score with rests.
export function layoutStaff(score, staff, nMeasures, tr = null) {
  const M = measureTicks(score);
  const fifths = writtenFifths(score.fifths, tr);
  const measures = Array.from({ length: nMeasures }, () => ({ items: [] }));
  const events = staff.events;
  let t = 0;

  const push = (absStart, piece, extra) => {
    const m = Math.floor(absStart / M);
    if (m >= nMeasures) return null;
    const item = { start: absStart - m * M, abs: absStart, dur: piece.ticks, code: piece.code, dots: piece.dots, type: piece.type, ...extra };
    measures[m].items.push(item);
    return item;
  };

  let prevLast = null;
  events.forEach((ev, evIdx) => {
    const pieces = [];
    let s = t;
    let left = ev.dur;
    if (ev.tuplet) {
      const written = (ev.dur * ev.tuplet.n) / ev.tuplet.of;
      const p = NOTATABLE.find((d) => d.ticks === written);
      if (p) {
        pieces.push({ start: s, p });
        left = 0;
      }
    }
    while (left > 0) {
      const mEnd = (Math.floor(s / M) + 1) * M;
      const seg = Math.min(left, mEnd - s);
      const segStart = s;
      for (const p of decompose(seg, s % M, ev.rest)) {
        pieces.push({ start: s, p });
        s += p.ticks;
      }
      s = segStart + seg;
      left -= seg;
    }
    const made = [];
    const pitches = ev.rest ? [] : tr ? sortPitches(ev.pitches.map((q) => toWritten(q, tr))) : ev.pitches;
    pieces.forEach(({ start, p }, k) => {
      const it = push(start, p, {
        evIdx, ev, rest: ev.rest, pitches, tieTo: null, tieFrom: null,
        first: k === 0, last: k === pieces.length - 1,
        tuplet: ev.tuplet && pieces.length === 1 ? ev.tuplet : null,
      });
      if (it) made.push(it);
    });
    if (!ev.rest) {
      for (let k = 0; k < made.length; k++) {
        if (k > 0) {
          const pairs = made[k].pitches.map((_, i) => [i, i]);
          made[k - 1].tieTo = pairs;
          made[k].tieFrom = pairs;
        }
      }
      // tie from previous event into this one
      if (prevLast && prevLast.tieEv && made.length) {
        const pairs = [];
        prevLast.item.pitches.forEach((pp, i) => {
          const j = made[0].pitches.findIndex((np) => pitchToMidi(np) === pitchToMidi(pp));
          if (j >= 0) pairs.push([i, j]);
        });
        if (pairs.length) {
          prevLast.item.tieTo = pairs;
          made[0].tieFrom = pairs;
        }
      }
    }
    prevLast = made.length ? { item: made[made.length - 1], tieEv: ev.tie && !ev.rest } : null;
    t += ev.dur;
  });

  // pad with rests
  const total = nMeasures * M;
  while (t < total) {
    const m = Math.floor(t / M);
    if (t === m * M) {
      measures[m].items.push({ start: 0, abs: t, dur: M, code: 'w', dots: 0, type: 'whole', rest: true, pitches: [], pad: true, full: true, evIdx: -1 });
      t += M;
      continue;
    }
    const seg = (m + 1) * M - t;
    for (const p of decompose(seg, t % M, true)) {
      push(t, p, { rest: true, pitches: [], pad: true, evIdx: -1 });
      t += p.ticks;
    }
    t = (m + 1) * M;
  }

  // A measure that holds a single full-length rest shows a whole-bar rest.
  measures.forEach((m) => {
    if (m.items.length === 1 && m.items[0].rest && m.items[0].dur === M) m.items[0].full = true;
  });

  // accidentals
  measures.forEach((m) => {
    const state = {};
    for (const it of m.items) {
      if (it.rest) continue;
      it.acc = it.pitches.map((p, i) => {
        const key = p.step + p.octave;
        const cur = key in state ? state[key] : keyAlter(fifths, p.step);
        const tied = it.tieFrom && it.tieFrom.some(([, j]) => j === i);
        if (tied) {
          if (it.start > 0) state[key] = p.alter;
          return null;
        }
        state[key] = p.alter;
        return p.alter !== cur ? p.alter : null;
      });
    }
  });
  return measures;
}

export function measureCount(score) {
  const M = measureTicks(score);
  let end = 0;
  for (const { staff } of allStaves(score)) end = Math.max(end, staffEnd(staff.events));
  return Math.max(4, Math.ceil(end / M) + 1);
}

// Velocity of each event from dynamics and hairpins.
function eventVelocities(staff) {
  const evs = staff.events;
  const vel = new Array(evs.length);
  const marked = new Array(evs.length).fill(false);
  let level = DYN_VEL.mf;
  evs.forEach((ev, i) => {
    if (ev.dyn && DYN_VEL[ev.dyn]) {
      level = DYN_VEL[ev.dyn];
      marked[i] = true;
    }
    if (ev.dyn === 'fp') {
      vel[i] = DYN_VEL.f;
      level = DYN_VEL.p;
      marked[i] = true;
      return;
    }
    vel[i] = ev.dyn === 'sfz' ? 118 : level;
  });
  const index = new Map(evs.map((e, i) => [e.id, i]));
  const hairpins = (staff.spans || []).filter((sp) => sp.type === 'cresc' || sp.type === 'dim').sort((a, b) => index.get(a.from) - index.get(b.from));
  for (const sp of hairpins) {
    const i0 = index.get(sp.from);
    const i1 = index.get(sp.to);
    if (i0 === undefined || i1 === undefined) continue;
    const startV = vel[i0];
    let endV = sp.type === 'cresc' ? Math.min(124, startV + 26) : Math.max(24, startV - 26);
    if (i1 + 1 < evs.length && marked[i1 + 1]) endV = vel[i1 + 1];
    const span = Math.max(1, i1 + 1 - i0);
    for (let i = i0; i <= i1; i++) if (i === i0 || !marked[i]) vel[i] = Math.round(startV + ((endV - startV) * (i - i0)) / span);
    for (let i = i1 + 1; i < evs.length && !marked[i]; i++) vel[i] = endV;
  }
  return vel;
}

// Flat list of sounding notes for playback, with ties merged.
export function playbackNotes(score) {
  const out = [];
  allStaves(score).forEach(({ inst, staff }, staffIdx) => {
    const vels = eventVelocities(staff);
    let t = 0;
    let open = new Map(); // midi -> note awaiting tie continuation
    staff.events.forEach((ev, ei) => {
      const nextOpen = new Map();
      if (!ev.rest) {
        const a = ev.artic || [];
        let vel = vels[ei];
        if (a.includes('accent')) vel += 18;
        if (a.includes('marcato')) vel += 26;
        let gate = 0.95;
        if (a.includes('staccato')) gate = 0.45;
        if (a.includes('staccatissimo')) gate = 0.25;
        if (a.includes('tenuto')) gate = 1;
        if (ev.tie) gate = 1;
        for (const p of ev.pitches) {
          const midi = pitchToMidi(p);
          let n = open.get(midi);
          if (n) {
            n.dur = n.full + Math.round(ev.dur * gate);
            n.full += ev.dur;
          } else {
            n = { tick: t, dur: Math.max(10, Math.round(ev.dur * gate)), full: ev.dur, midi, ch: inst.channel - 1, staffIdx, vel: Math.max(1, Math.min(127, vel)) };
            out.push(n);
          }
          if (ev.tie) nextOpen.set(midi, n);
        }
      }
      open = nextOpen;
      t += ev.dur;
    });
  });
  return out.sort((a, b) => a.tick - b.tick);
}

export const KEYS = [
  { fifths: -7, vf: 'Cb', label: 'C♭ major / A♭ minor' },
  { fifths: -6, vf: 'Gb', label: 'G♭ major / E♭ minor' },
  { fifths: -5, vf: 'Db', label: 'D♭ major / B♭ minor' },
  { fifths: -4, vf: 'Ab', label: 'A♭ major / F minor' },
  { fifths: -3, vf: 'Eb', label: 'E♭ major / C minor' },
  { fifths: -2, vf: 'Bb', label: 'B♭ major / G minor' },
  { fifths: -1, vf: 'F', label: 'F major / D minor' },
  { fifths: 0, vf: 'C', label: 'C major / A minor' },
  { fifths: 1, vf: 'G', label: 'G major / E minor' },
  { fifths: 2, vf: 'D', label: 'D major / B minor' },
  { fifths: 3, vf: 'A', label: 'A major / F♯ minor' },
  { fifths: 4, vf: 'E', label: 'E major / C♯ minor' },
  { fifths: 5, vf: 'B', label: 'B major / G♯ minor' },
  { fifths: 6, vf: 'F#', label: 'F♯ major / D♯ minor' },
  { fifths: 7, vf: 'C#', label: 'C♯ major / A♯ minor' },
];
