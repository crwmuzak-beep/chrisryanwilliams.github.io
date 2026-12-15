import {
  TPQ, STEPS, CLEF_HOME, INSTRUMENTS, KEYS, TRANSPOSITIONS, TUPLETS, DYNAMICS, ARTICS,
  newScore, makeInstrument, allStaves, nextFreeChannel, keyAlter, diatonic, fromDiatonic,
  midiToPitch, pitchToMidi, sortPitches, eventStart, writeAt, replaceRegion, notesToItems,
  measureTicks, playbackNotes, uid, normalize, writtenTr, writtenFifths, toWritten, toConcert,
} from './model.js';
import { render, locateTick, hitTest } from './render.js';
import { audioContext, synthNote, click } from './audio.js';
import { writeMidi, readMidi } from './midifile.js';
import { writeMusicXml } from './musicxml.js';
import { LiveLink } from './live.js';
import { DeviceLink } from './device.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const STORE = 'staffline.score';
const SETTINGS = 'staffline.settings';

// ---------------- state ----------------
let score = normalize(loadScore() || newScore());
let cur = { staff: 0, pos: 0 };
let anchor = null; // start of a range selection (event index), or null
let explicit = false; // selection made by clicking/navigating (vs. just entered)
let insertMode = false;
let inputDur = 480;
let inputDot = false;
let tupletMode = null; // {n, of} while entering tuplets
let tupGroup = null;
let lastPitch = null; // written pitch of the last note entered or selected
let selPitch = -1;
let geo = null;
const undoStack = [];
const redoStack = [];
const settings = Object.assign(
  { follow: true, sendOnFollow: true, stepInput: true, grid: 120, split: true, playVia: 'synth', metronome: false, startBar: 1, tuplet: 0, useDevice: false },
  JSON.parse(localStorage.getItem(SETTINGS) || '{}'),
);

function loadScore() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE));
    return s && s.instruments ? s : null;
  } catch (e) {
    return null;
  }
}

function persist() {
  localStorage.setItem(STORE, JSON.stringify(score));
  notesCache = null;
  scheduleDeviceSync();
}

function saveSettings() {
  localStorage.setItem(SETTINGS, JSON.stringify(settings));
}

const staves = () => allStaves(score);
const curStaff = () => staves()[cur.staff];
const curTr = () => writtenTr(score, curStaff().inst);
const curFifths = () => writtenFifths(score.fifths, curTr());
const effDur = () => (inputDot ? inputDur * 1.5 : inputDur);
const offsetTicks = () => (Math.max(1, settings.startBar) - 1) * measureTicks(score);

function clampCursor() {
  const n = staves().length;
  cur.staff = Math.max(0, Math.min(cur.staff, n - 1));
  cur.pos = Math.max(0, Math.min(cur.pos, curStaff().staff.events.length));
  if (anchor !== null) anchor = Math.max(0, Math.min(anchor, curStaff().staff.events.length - 1));
}

function commit(fn) {
  undoStack.push(JSON.stringify({ score, cur }));
  if (undoStack.length > 300) undoStack.shift();
  redoStack.length = 0;
  fn();
  normalize(score);
  clampCursor();
  persist();
  draw(true);
}

function restore(snapshot) {
  ({ score, cur } = JSON.parse(snapshot));
  anchor = null;
  normalize(score);
  clampCursor();
  persist();
  syncScoreInputs();
  draw(true);
}

function undo() {
  if (!undoStack.length) return;
  redoStack.push(JSON.stringify({ score, cur }));
  restore(undoStack.pop());
}

function redo() {
  if (!redoStack.length) return;
  undoStack.push(JSON.stringify({ score, cur }));
  restore(redoStack.pop());
}

// ---------------- selection ----------------
function selRange() {
  if (anchor === null) return cur.pos > 0 ? [cur.pos - 1, cur.pos - 1] : null;
  return [Math.min(anchor, cur.pos - 1), Math.max(anchor, cur.pos - 1)];
}

function selIndices() {
  const r = selRange();
  if (!r || r[0] < 0) return [];
  const out = [];
  for (let i = r[0]; i <= r[1]; i++) out.push(i);
  return out;
}

function clearRange() {
  anchor = null;
}

// ---------------- drawing ----------------
function draw(scrollToCaret = false) {
  const host = $('#score');
  const scrollTop = host.scrollTop;
  try {
    const r = selRange();
    geo = render(score, host, { cur: { ...cur, range: r || [-1, -1] }, insertMode });
  } catch (e) {
    console.error(e);
    toast('Drawing error: ' + e.message);
  }
  host.scrollTop = scrollTop;
  if (scrollToCaret && geo && geo.caretEl.style.display === 'block') {
    geo.caretEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  renderInstruments();
  updateStatus();
}

const DUR_NAMES = { 60: '32nd', 120: '16th', 240: 'eighth', 480: 'quarter', 960: 'half', 1920: 'whole' };

function updateStatus() {
  const s = curStaff();
  const M = measureTicks(score);
  const t = eventStart(s.staff.events, cur.pos);
  const beatT = (4 * TPQ) / score.time.den;
  const tr = curTr();
  $('#stPos').textContent = `Bar ${Math.floor(t / M) + 1}, beat ${Math.floor((t % M) / beatT) + 1}`;
  $('#stStaff').textContent = `${s.inst.name}${s.inst.staves.length > 1 ? ` (${s.staff.clef})` : ''} · Ch ${s.inst.channel}${tr ? ' · written pitch' : ''}`;
  $('#stDur').textContent = `Input: ${inputDot ? 'dotted ' : ''}${DUR_NAMES[inputDur]}${tupletMode ? ` · ${tupletMode.n}:${tupletMode.of} tuplet` : ''}`;
  $('#stMode').textContent = insertMode ? 'Insert' : 'Overwrite';
  const n = selIndices().length;
  $('#stSel').textContent = n > 1 ? `${n} selected` : '';
  $$('.palette [data-dur]').forEach((b) => b.classList.toggle('on', +b.dataset.dur === inputDur));
  $('#pDot').classList.toggle('on', inputDot);
  $('#pInsert').classList.toggle('on', insertMode);
  $('#pTuplet').classList.toggle('on', !!tupletMode);
  $('#bUndo').disabled = !undoStack.length;
  $('#bRedo').disabled = !redoStack.length;
}

let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// ---------------- sound ----------------
function audition(pitches) {
  if (playing()) return;
  const ch = curStaff().inst.channel - 1;
  const midis = pitches.map(pitchToMidi);
  if (settings.playVia === 'midi' && live.output) {
    const now = performance.now();
    midis.forEach((m) => {
      live.send([0x90 | ch, m, 90], now);
      live.send([0x80 | ch, m, 0], now + 350);
    });
  } else {
    const ac = audioContext();
    midis.forEach((m) => synthNote(m, ac.currentTime + 0.01, 0.35, 90));
  }
}

// ---------------- note entry ----------------
function selected() {
  return curStaff().staff.events[cur.pos - 1] || null;
}

function refPitch() {
  if (lastPitch) return lastPitch;
  const evs = curStaff().staff.events;
  for (let i = cur.pos - 1; i >= 0; i--) if (!evs[i].rest) return toWritten(evs[i].pitches[evs[i].pitches.length - 1], curTr());
  return CLEF_HOME[curStaff().staff.clef];
}

// Duration (and tuplet membership) for the next entered note or rest.
function nextDur() {
  const d = effDur();
  if (!tupletMode) return { dur: d };
  const actual = (d * tupletMode.of) / tupletMode.n;
  if (!Number.isInteger(actual)) {
    toast('That note value is too short for this tuplet.');
    return null;
  }
  if (!tupGroup || tupGroup.left <= 0 || tupGroup.n !== tupletMode.n || tupGroup.of !== tupletMode.of) {
    tupGroup = { g: uid(), left: d * tupletMode.of, n: tupletMode.n, of: tupletMode.of };
  }
  tupGroup.left -= actual;
  return { dur: actual, tuplet: { n: tupletMode.n, of: tupletMode.of, g: tupGroup.g } };
}

function placeEvent(ev) {
  const d = nextDur();
  if (!d) return false;
  ev.id = uid();
  ev.dur = d.dur;
  if (d.tuplet) ev.tuplet = d.tuplet;
  clearRange();
  commit(() => {
    const st = curStaff().staff;
    if (insertMode || cur.pos >= st.events.length) {
      st.events.splice(cur.pos, 0, ev);
      cur.pos++;
    } else {
      const r = writeAt(st.events, eventStart(st.events, cur.pos), ev);
      st.events = r.events;
      cur.pos = r.index + 1;
    }
    explicit = false;
  });
  return true;
}

function enterNote(step, chord) {
  const tr = curTr();
  const fifths = curFifths();
  const sel = selected();
  if (chord && sel && !sel.rest) {
    let p;
    commit(() => {
      const top = toWritten(sel.pitches[sel.pitches.length - 1], tr);
      let di = diatonic(top) + 1;
      while (STEPS[((di % 7) + 7) % 7] !== step) di++;
      const w = fromDiatonic(di, keyAlter(fifths, step));
      p = toConcert(w, tr);
      sel.pitches.push(p);
      sortPitches(sel.pitches);
      selPitch = sel.pitches.indexOf(p);
      lastPitch = w;
    });
    audition([p]);
    return;
  }
  const ref = refPitch();
  const refDi = diatonic(ref);
  let best = null;
  for (let oct = ref.octave - 1; oct <= ref.octave + 1; oct++) {
    const di = oct * 7 + STEPS.indexOf(step);
    if (best === null || Math.abs(di - refDi) < Math.abs(best - refDi)) best = di;
  }
  const w = fromDiatonic(best, keyAlter(fifths, step));
  const p = toConcert(w, tr);
  if (placeEvent({ rest: false, pitches: [p], tie: false })) {
    selPitch = 0;
    lastPitch = w;
    audition([p]);
  }
}

function enterMidi(midis, addToChord) {
  const sel = selected();
  const pitches = midis.map((m) => midiToPitch(m, score.fifths));
  if (addToChord && sel && !sel.rest) {
    commit(() => {
      for (const p of pitches) if (!sel.pitches.some((q) => pitchToMidi(q) === pitchToMidi(p))) sel.pitches.push(p);
      sortPitches(sel.pitches);
    });
  } else {
    placeEvent({ rest: false, pitches: sortPitches(pitches), tie: false });
  }
  lastPitch = toWritten(pitches[pitches.length - 1], curTr());
  selPitch = -1;
}

function enterRest() {
  placeEvent({ rest: true, pitches: [], tie: false });
}

function changeDuration(i, dur) {
  commit(() => {
    const st = curStaff().staff;
    const ev = st.events[i];
    if (insertMode) {
      ev.dur = dur;
    } else {
      const t = eventStart(st.events, i);
      const removed = replaceRegion(st.events, t, t + ev.dur, []);
      ev.dur = dur;
      const r = writeAt(removed, t, ev);
      st.events = r.events;
      cur.pos = r.index + 1;
    }
  });
}

const written = (ev) => (ev.tuplet ? (ev.dur * ev.tuplet.n) / ev.tuplet.of : ev.dur);
const actual = (ev, w) => (ev.tuplet ? (w * ev.tuplet.of) / ev.tuplet.n : w);

function setInputDuration(d) {
  inputDur = d;
  const sel = selected();
  if (explicit && sel && anchor === null) {
    const a = actual(sel, effDur());
    if (Number.isInteger(a)) changeDuration(cur.pos - 1, a);
  } else updateStatus();
}

function toggleDot() {
  inputDot = !inputDot;
  const sel = selected();
  if (explicit && sel && anchor === null) {
    const w = written(sel);
    const isDotted = !Number.isInteger(Math.log2(w / 60));
    const nw = isDotted ? w / 1.5 : w * 1.5;
    const a = actual(sel, nw);
    if (Number.isInteger(a)) changeDuration(cur.pos - 1, a);
  } else updateStatus();
}

function toggleTupletMode() {
  tupletMode = tupletMode ? null : TUPLETS[settings.tuplet];
  tupGroup = null;
  updateStatus();
  if (tupletMode) toast(`${TUPLETS[settings.tuplet].label}: notes you enter now go in tuplets. Press ; to stop.`);
}

// ---------------- editing selected notes ----------------
function targetPitchIdx(ev) {
  if (anchor !== null || explicit || selPitch < 0 || selPitch >= ev.pitches.length) return ev.pitches.map((_, i) => i);
  return [selPitch];
}

function selectedNotes() {
  const evs = curStaff().staff.events;
  return selIndices().map((i) => evs[i]).filter((e) => e && !e.rest);
}

function setAccidental(alter) {
  const notes = selectedNotes();
  if (!notes.length) return;
  const tr = curTr();
  const fifths = curFifths();
  commit(() => {
    for (const ev of notes) {
      for (const i of targetPitchIdx(ev)) {
        const w = toWritten(ev.pitches[i], tr);
        w.alter = w.alter === alter && alter !== 0 ? keyAlter(fifths, w.step) : alter;
        ev.pitches[i] = toConcert(w, tr);
      }
      sortPitches(ev.pitches);
    }
  });
  if (notes.length === 1) audition(notes[0].pitches);
}

function movePitch(dir, mode) {
  const notes = selectedNotes();
  if (!notes.length) return;
  const tr = curTr();
  const fifths = curFifths();
  commit(() => {
    for (const ev of notes) {
      const moved = targetPitchIdx(ev).map((i) => {
        const p = toWritten(ev.pitches[i], tr);
        let np;
        if (mode === 'octave') np = { ...p, octave: p.octave + dir };
        else if (mode === 'semi') np = midiToPitch(pitchToMidi(p) + dir, fifths + (dir > 0 ? 1 : -1));
        else {
          const d = diatonic(p) + dir;
          np = fromDiatonic(d, keyAlter(fifths, STEPS[((d % 7) + 7) % 7]));
        }
        const c = toConcert(np, tr);
        ev.pitches[i] = c;
        return { c, np };
      });
      sortPitches(ev.pitches);
      if (notes.length === 1 && moved.length === 1) {
        selPitch = ev.pitches.indexOf(moved[0].c);
        lastPitch = moved[0].np;
      } else lastPitch = toWritten(ev.pitches[ev.pitches.length - 1], tr);
    }
  });
  if (notes.length === 1) audition(notes[0].pitches);
}

function toggleTie() {
  const sel = selected();
  if (!sel || sel.rest) return;
  commit(() => (sel.tie = !sel.tie));
}

function deleteSelected(toRest) {
  const idx = selIndices();
  if (!idx.length) return;
  commit(() => {
    const st = curStaff().staff;
    if (toRest) {
      for (const i of idx) {
        const ev = st.events[i];
        ev.rest = true;
        ev.pitches = [];
        ev.tie = false;
        delete ev.artic;
      }
    } else {
      st.events.splice(idx[0], idx.length);
      cur.pos = idx[0];
      anchor = null;
    }
  });
}

function toggleArtic(name) {
  const evs = curStaff().staff.events;
  const targets = selIndices().map((i) => evs[i]).filter((e) => e && (!e.rest || name === 'fermata'));
  if (!targets.length) return toast('Select a note first.');
  const all = targets.every((e) => e.artic && e.artic.includes(name));
  commit(() => {
    for (const e of targets) {
      const a = new Set(e.artic || []);
      if (all) a.delete(name);
      else {
        a.add(name);
        if (name === 'staccato') a.delete('staccatissimo');
        if (name === 'staccatissimo') a.delete('staccato');
        if (name === 'accent') a.delete('marcato');
        if (name === 'marcato') a.delete('accent');
      }
      if (a.size) e.artic = [...a];
      else delete e.artic;
    }
  });
}

function setDynamic(d) {
  const idx = selIndices();
  if (!idx.length) return toast('Select a note first.');
  const ev = curStaff().staff.events[idx[0]];
  commit(() => {
    if (ev.dyn === d) delete ev.dyn;
    else ev.dyn = d;
  });
}

// Slur or hairpin over the selection (or from the selected note to the next one).
function toggleSpan(type) {
  const st = curStaff().staff;
  const evs = st.events;
  let idx = selIndices();
  if (!idx.length) return toast('Select notes first.');
  if (type === 'slur') idx = idx.filter((i) => !evs[i].rest);
  if (!idx.length) return;
  let i0 = idx[0];
  let i1 = idx[idx.length - 1];
  const existing = (st.spans || []).findIndex((sp) => sp.type === type && sp.from === evs[i0].id);
  if (existing >= 0 && (i0 === i1 || st.spans[existing].to === evs[i1].id)) {
    commit(() => st.spans.splice(existing, 1));
    return;
  }
  if (i0 === i1) {
    let j = i0 + 1;
    while (j < evs.length && type === 'slur' && evs[j].rest) j++;
    if (j >= evs.length) return toast('Select at least two notes, or a note with one after it.');
    i1 = j;
  }
  commit(() => {
    st.spans = st.spans.filter((sp) => !(sp.type === type && sp.from === evs[i0].id));
    st.spans.push({ type, from: evs[i0].id, to: evs[i1].id });
  });
}

// ---------------- navigation ----------------
function afterNavigate() {
  explicit = cur.pos > 0;
  selPitch = -1;
  tupGroup = null;
  const sel = selected();
  lastPitch = sel && !sel.rest ? toWritten(sel.pitches[sel.pitches.length - 1], curTr()) : null;
  draw(true);
}

function moveCaret(delta, extend = false) {
  if (extend) {
    if (anchor === null) anchor = Math.max(0, cur.pos - 1);
  } else clearRange();
  cur.pos += delta;
  if (extend) cur.pos = Math.max(1, cur.pos);
  clampCursor();
  afterNavigate();
  if (Math.abs(delta) > 1) {
    explicit = false; // Home/End: ready to enter notes
    updateStatus();
  }
}

function changeStaff(delta) {
  const t = eventStart(curStaff().staff.events, cur.pos);
  const n = staves().length;
  cur.staff = (cur.staff + delta + n) % n;
  const evs = curStaff().staff.events;
  let acc = 0;
  let pos = evs.length;
  for (let i = 0; i < evs.length; i++) {
    if (acc >= t) {
      pos = i;
      break;
    }
    acc += evs[i].dur;
  }
  cur.pos = pos;
  clearRange();
  lastPitch = null;
  explicit = false;
  tupGroup = null;
  draw(true);
}

// ---------------- keyboard ----------------
const ARTIC_KEYS = { ']': 'staccato', '[': 'accent', "'": 'tenuto', '\\': 'marcato', u: 'fermata', U: 'fermata' };

document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, select, textarea') || document.querySelector('dialog[open]')) return;
  const mod = e.metaKey || e.ctrlKey;
  const k = e.key;
  let handled = true;
  if (mod && k.toLowerCase() === 'z') e.shiftKey ? redo() : undo();
  else if (mod && k.toLowerCase() === 'y') redo();
  else if (mod && k.toLowerCase() === 's') saveFile();
  else if (mod && k.toLowerCase() === 'o') $('#fileOpen').click();
  else if (mod && k.toLowerCase() === 'e') exportMidi();
  else if (mod && k.toLowerCase() === 'a') {
    anchor = 0;
    cur.pos = curStaff().staff.events.length;
    draw();
  } else if (mod && k !== 'ArrowUp' && k !== 'ArrowDown') handled = false;
  else if (e.altKey && /^Digit[1-8]$/.test(e.code)) setDynamic(DYNAMICS[+e.code.slice(5) - 1]);
  else if (/^[a-g]$/i.test(k) && !e.altKey) enterNote(k.toUpperCase(), e.shiftKey);
  else if (k === 'r' || k === 'R') enterRest();
  else if (/^[3-8]$/.test(k) && !e.altKey) setInputDuration({ 3: 60, 4: 120, 5: 240, 6: 480, 7: 960, 8: 1920 }[k]);
  else if (k === '.') toggleDot();
  else if (k === '=' || k === '+') setAccidental(1);
  else if (k === '-' || k === '_') setAccidental(-1);
  else if (k === '0') setAccidental(0);
  else if (k === ';' || k === ':') toggleTupletMode();
  else if (ARTIC_KEYS[k]) toggleArtic(ARTIC_KEYS[k]);
  else if (k === 's' || k === 'S') toggleSpan('slur');
  else if (k === '<') toggleSpan('cresc');
  else if (k === '>') toggleSpan('dim');
  else if (k === 'ArrowUp' || k === 'ArrowDown') {
    const dir = k === 'ArrowUp' ? 1 : -1;
    if (e.altKey) changeStaff(-dir);
    else movePitch(dir, mod ? 'octave' : e.shiftKey ? 'semi' : 'step');
  } else if (k === 'ArrowLeft') moveCaret(-1, e.shiftKey);
  else if (k === 'ArrowRight') moveCaret(1, e.shiftKey);
  else if (k === 'Home') moveCaret(-1e9);
  else if (k === 'End') moveCaret(1e9);
  else if (k === 'Tab') changeStaff(e.shiftKey ? -1 : 1);
  else if (k === 'Backspace') deleteSelected(false);
  else if (k === 'Delete') deleteSelected(true);
  else if (k === 't' || k === 'T') toggleTie();
  else if (k === 'i' || k === 'I') {
    insertMode = !insertMode;
    draw();
  } else if (k === ' ') togglePlay();
  else if (k === 'Escape') {
    if (playing()) stopPlayback();
    explicit = false;
    clearRange();
    if (tupletMode) toggleTupletMode();
    draw();
  } else handled = false;
  if (handled) e.preventDefault();
});

$('#score').addEventListener('mousedown', (e) => {
  if (!geo) return;
  const r = geo.pageEl.getBoundingClientRect();
  const pc = hitTest(geo, e.clientX - r.left, e.clientY - r.top);
  if (!pc) return;
  const sameStaff = pc.staffIdx === cur.staff;
  if (e.shiftKey && sameStaff && !pc.it.pad) {
    if (anchor === null) anchor = Math.max(0, cur.pos - 1);
    cur.pos = pc.it.evIdx + 1;
    afterNavigate();
    return;
  }
  clearRange();
  cur.staff = pc.staffIdx;
  const evs = curStaff().staff.events;
  tupGroup = null;
  if (pc.it.pad) {
    cur.pos = evs.length;
    explicit = false;
    lastPitch = null;
  } else {
    cur.pos = pc.it.evIdx + 1;
    explicit = true;
    selPitch = -1;
    const ev = evs[pc.it.evIdx];
    lastPitch = ev.rest ? null : toWritten(ev.pitches[ev.pitches.length - 1], curTr());
    if (!ev.rest) audition(ev.pitches);
  }
  draw();
});

// ---------------- palette & score settings ----------------
$$('.palette [data-dur]').forEach((b) => b.addEventListener('click', () => setInputDuration(+b.dataset.dur)));
$$('.palette [data-artic]').forEach((b) => b.addEventListener('click', () => toggleArtic(b.dataset.artic)));
$$('.palette [data-span]').forEach((b) => b.addEventListener('click', () => toggleSpan(b.dataset.span)));
$('#pDot').onclick = toggleDot;
$('#pRest').onclick = enterRest;
$('#pTie').onclick = toggleTie;
$('#pFlat').onclick = () => setAccidental(-1);
$('#pNat').onclick = () => setAccidental(0);
$('#pSharp').onclick = () => setAccidental(1);
$('#pTuplet').onclick = toggleTupletMode;
$('#pInsert').onclick = () => {
  insertMode = !insertMode;
  draw();
};
const tupSel = $('#selTuplet');
TUPLETS.forEach((t, i) => tupSel.add(new Option(t.label, i)));
tupSel.value = settings.tuplet;
tupSel.onchange = () => {
  settings.tuplet = +tupSel.value;
  saveSettings();
  if (tupletMode) {
    tupletMode = TUPLETS[settings.tuplet];
    tupGroup = null;
    updateStatus();
  }
};
const dynSel = $('#selDyn');
DYNAMICS.forEach((d, i) => dynSel.add(new Option(`${d}   (Alt ${i + 1})`, d)));
dynSel.onchange = () => {
  if (dynSel.value) setDynamic(dynSel.value);
  dynSel.value = '';
};

const keySel = $('#selKey');
KEYS.forEach((k) => keySel.add(new Option(k.label, k.fifths)));
keySel.onchange = () => commit(() => (score.fifths = +keySel.value));
$('#selTime').onchange = (e) => {
  const [num, den] = e.target.value.split('/').map(Number);
  commit(() => (score.time = { num, den }));
};
$('#inTempo').onchange = (e) => commit(() => (score.tempo = Math.max(20, Math.min(300, +e.target.value || 120))));
$('#inTitle').onchange = (e) => commit(() => (score.title = e.target.value));
$('#inComposer').onchange = (e) => commit(() => (score.composer = e.target.value));
$('#chkTransposed').onchange = (e) => {
  commit(() => (score.transposed = e.target.checked));
  lastPitch = null;
};

function syncScoreInputs() {
  keySel.value = score.fifths;
  const t = `${score.time.num}/${score.time.den}`;
  if (![...$('#selTime').options].some((o) => o.value === t)) $('#selTime').add(new Option(t, t));
  $('#selTime').value = t;
  $('#inTempo').value = score.tempo;
  $('#inTitle').value = score.title;
  $('#inComposer').value = score.composer;
  $('#chkTransposed').checked = score.transposed !== false;
}

// ---------------- instruments ----------------
const addSel = $('#selAddInst');
INSTRUMENTS.forEach((p, i) => addSel.add(new Option(p.name, i)));
$('#bAddInst').onclick = () =>
  commit(() => {
    score.instruments.push(makeInstrument(INSTRUMENTS[+addSel.value], nextFreeChannel(score)));
  });

function trIndex(t) {
  if (!t) return 0;
  const i = TRANSPOSITIONS.findIndex((x) => x.dia === t.dia && x.chr === t.chr);
  return i < 0 ? 0 : i;
}

function renderInstruments() {
  const list = $('#instList');
  list.innerHTML = '';
  score.instruments.forEach((inst, ii) => {
    const box = document.createElement('div');
    box.className = 'inst-box';
    const row = document.createElement('div');
    row.className = 'inst';
    const name = document.createElement('input');
    name.value = inst.name;
    name.title = 'Instrument name';
    name.onchange = () => commit(() => (inst.name = name.value || 'Instrument'));
    const ch = document.createElement('select');
    ch.title = 'MIDI channel (match it on the Live track or the Max for Live device)';
    for (let c = 1; c <= 16; c++) ch.add(new Option('Ch ' + c, c));
    ch.value = inst.channel;
    ch.onchange = () => commit(() => (inst.channel = +ch.value));
    const up = mkBtn('↑', 'Move up', () => ii > 0 && commit(() => score.instruments.splice(ii - 1, 0, score.instruments.splice(ii, 1)[0])));
    const exp = mkBtn('⤓', 'Export this instrument as MIDI', () => download(writeMidi(score, [inst.id]), fname(inst.name, 'mid'), 'audio/midi'));
    const del = mkBtn('✕', 'Remove', () => {
      if (score.instruments.length === 1) return toast('A score needs at least one instrument.');
      if (inst.staves.some((s) => s.events.length) && !confirm(`Remove ${inst.name} and its music?`)) return;
      commit(() => {
        score.instruments.splice(ii, 1);
        cur.staff = 0;
        cur.pos = 0;
      });
    });
    row.append(name, ch, up, exp, del);
    const trSel = document.createElement('select');
    trSel.className = 'tr';
    trSel.title = 'Transposition: how this part is written relative to concert pitch';
    TRANSPOSITIONS.forEach((t, i) => trSel.add(new Option(t.label, i)));
    trSel.value = trIndex(inst.transpose);
    trSel.onchange = () =>
      commit(() => {
        const t = TRANSPOSITIONS[+trSel.value];
        inst.transpose = t.dia || t.chr ? { dia: t.dia, chr: t.chr } : null;
        lastPitch = null;
      });
    box.append(row, trSel);
    list.appendChild(box);
  });
}

function mkBtn(label, title, fn) {
  const b = document.createElement('button');
  b.textContent = label;
  b.title = title;
  b.className = 'icon';
  b.onclick = fn;
  return b;
}

// ---------------- files ----------------
function fname(base, ext) {
  return (base || 'score').replace(/[\\/:*?"<>|]+/g, '').trim() + '.' + ext;
}

function download(data, name, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function saveFile() {
  download(JSON.stringify(score, null, 1), fname(score.title, 'staffline.json'), 'application/json');
}

function exportMidi() {
  download(writeMidi(score), fname(score.title, 'mid'), 'audio/midi');
}

$('#bNew').onclick = () => {
  if (!confirm('Start a new score? (You can undo this until you reload the page.)')) return;
  commit(() => {
    score = newScore();
    cur = { staff: 0, pos: 0 };
  });
  syncScoreInputs();
};
$('#bOpen').onclick = () => $('#fileOpen').click();
$('#bSave').onclick = saveFile;
$('#bImport').onclick = () => $('#fileMidi').click();
$('#xMidi').onclick = exportMidi;
$('#xXml').onclick = () => download(writeMusicXml(score), fname(score.title, 'musicxml'), 'application/vnd.recordare.musicxml+xml');
$('#xPrint').onclick = () => window.print();
$('#bUndo').onclick = undo;
$('#bRedo').onclick = redo;

$('#fileOpen').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) openFile(f);
};
$('#fileMidi').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) importMidi(f);
};

async function openFile(f) {
  if (/\.midi?$/i.test(f.name)) return importMidi(f);
  try {
    const s = JSON.parse(await f.text());
    if (!s.instruments) throw new Error('not a score');
    commit(() => {
      score = s;
      cur = { staff: 0, pos: 0 };
    });
    syncScoreInputs();
  } catch (err) {
    toast('Could not open that file.');
  }
}

function isEmpty() {
  return staves().every(({ staff }) => staff.events.length === 0);
}

async function importMidi(f) {
  let data;
  try {
    data = readMidi(await f.arrayBuffer());
  } catch (err) {
    return toast('Could not read MIDI file: ' + err.message);
  }
  if (!data.tracks.length) return toast('That MIDI file has no notes.');
  let replace = true;
  if (!isEmpty()) {
    const c = await choose('Import MIDI', `“${f.name}” has ${data.tracks.length} track${data.tracks.length > 1 ? 's' : ''} with notes. Notes are quantized to the grid set under Ableton Live › Quantize.`, ['Add to score', 'Replace score', 'Cancel']);
    if (c === 'Cancel' || c === null) return;
    replace = c === 'Replace score';
  }
  commit(() => {
    if (replace) {
      score = newScore();
      score.instruments = [];
      score.title = f.name.replace(/\.midi?$/i, '');
      if (data.tempo) score.tempo = data.tempo;
      if (data.time && [2, 4, 8, 16].includes(data.time.den)) score.time = data.time;
      if (data.fifths !== null && Math.abs(data.fifths) <= 7) score.fifths = data.fifths;
      cur = { staff: 0, pos: 0 };
    }
    data.tracks.forEach((tr, ti) => {
      const midis = tr.notes.map((n) => n.midi);
      const lo = Math.min(...midis);
      const hi = Math.max(...midis);
      const avg = midis.reduce((a, b) => a + b, 0) / midis.length;
      let clefs;
      if (hi >= 64 && lo <= 53 && hi - lo >= 19) clefs = ['treble', 'bass'];
      else clefs = [avg < 57 ? 'bass' : 'treble'];
      const name = tr.name || (data.tracks.length > 1 ? `Track ${ti + 1}` : score.title || 'Imported');
      const inst = { id: uid(), name, channel: nextFreeChannel(score), transpose: null, staves: clefs.map((clef) => ({ id: uid(), clef, events: [], spans: [] })) };
      inst.staves.forEach((st, si) => {
        const notes = clefs.length === 1 ? tr.notes : tr.notes.filter((n) => (si === 0 ? n.midi >= 60 : n.midi < 60));
        st.events = replaceRegion([], 0, 0, notesToItems(notes, settings.grid, score.fifths));
      });
      score.instruments.push(inst);
    });
  });
  syncScoreInputs();
  toast(`Imported ${data.tracks.length} track${data.tracks.length > 1 ? 's' : ''}.`);
}

// drop files anywhere
window.addEventListener('dragover', (e) => {
  if (e.dataTransfer.types.includes('Files')) {
    e.preventDefault();
    document.body.classList.add('dropping');
  }
});
window.addEventListener('dragleave', (e) => {
  if (!e.relatedTarget) document.body.classList.remove('dropping');
});
window.addEventListener('drop', (e) => {
  document.body.classList.remove('dropping');
  const f = e.dataTransfer.files[0];
  if (!f) return;
  e.preventDefault();
  openFile(f);
});

// drag the MIDI chip out (to the desktop, Finder or Live's browser)
$('#dragMidi').addEventListener('dragstart', (e) => {
  const bytes = writeMidi(score);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  const name = fname(score.title, 'mid');
  e.dataTransfer.setData('DownloadURL', `audio/midi:${name}:data:audio/midi;base64,${btoa(bin)}`);
  e.dataTransfer.effectAllowed = 'copy';
});
$('#dragMidi').onclick = (e) => {
  e.preventDefault();
  exportMidi();
};

function choose(title, msg, buttons) {
  return new Promise((resolve) => {
    const d = $('#dlgChoose');
    d.querySelector('h2').textContent = title;
    d.querySelector('p').textContent = msg;
    const row = d.querySelector('.btns');
    row.innerHTML = '';
    buttons.forEach((b, i) => {
      const el = document.createElement('button');
      el.textContent = b;
      if (i === 0) el.className = 'primary';
      el.onclick = () => {
        d.close();
        resolve(b);
      };
      row.appendChild(el);
    });
    d.onclose = () => resolve(null);
    d.showModal();
  });
}

// ---------------- playback (built-in transport) ----------------
let tp = null; // internal transport
let notesCache = null;
const notes = () => notesCache || (notesCache = playbackNotes(score));
let dev = { playing: false, tick: 0, tempo: 120, at: 0 };
const following = () => settings.follow && (live.running || dev.playing);
const playing = () => !!tp || following();

function caretTick() {
  return eventStart(curStaff().staff.events, cur.pos);
}

function togglePlay() {
  if (tp) stopPlayback();
  else startPlayback(Math.floor(caretTick() / measureTicks(score)) * measureTicks(score));
}

function startPlayback(fromTick, { record = false } = {}) {
  stopPlayback();
  const ac = audioContext();
  const all = notes();
  const end = Math.max(all.reduce((m, n) => Math.max(m, n.tick + n.dur), 0), fromTick + measureTicks(score));
  const spt = 60 / (score.tempo * TPQ);
  const countIn = record ? measureTicks(score) : 0;
  tp = { t0: ac.currentTime + 0.1 + countIn * spt, tick0: fromTick, spt, idx: all.findIndex((n) => n.tick >= fromTick), nextBeat: fromTick - countIn, end: record ? Infinity : end, record };
  if (tp.idx < 0) tp.idx = all.length;
  const useMidi = settings.playVia === 'midi' && live.output;
  const beat = (4 * TPQ) / score.time.den;
  tp.timer = setInterval(() => {
    const horizon = ac.currentTime + 0.15;
    const hTick = tp.tick0 + (horizon - tp.t0) / spt;
    const when = (tick) => tp.t0 + (tick - tp.tick0) * spt;
    while (tp.idx < all.length && all[tp.idx].tick < hTick) {
      const n = all[tp.idx++];
      const w = when(n.tick);
      const d = n.dur * spt;
      if (useMidi) {
        const ts = performance.now() + (w - ac.currentTime) * 1000;
        live.send([0x90 | n.ch, n.midi, n.vel], ts);
        live.send([0x80 | n.ch, n.midi, 0], ts + d * 1000);
      } else synthNote(n.midi, w, d, n.vel);
    }
    if (settings.metronome || record) {
      while (tp.nextBeat < hTick) {
        const M = measureTicks(score);
        click(when(tp.nextBeat), ((tp.nextBeat % M) + M) % M === 0);
        tp.nextBeat += beat;
      }
    }
    if (ac.currentTime > when(tp.end) + 0.3) stopPlayback();
  }, 25);
  if (record) beginRecording(fromTick);
  $('#bPlay').classList.add('on');
}

function stopPlayback() {
  if (!tp) return;
  clearInterval(tp.timer);
  const ac = audioContext();
  const endTick = tp.tick0 + (ac.currentTime - tp.t0) / tp.spt;
  const wasRec = tp.record;
  tp = null;
  live.allNotesOff();
  $('#bPlay').classList.remove('on');
  if (wasRec) finishRecording(endTick);
}

// Current position in score ticks, from whichever transport is running.
function transportTick() {
  if (tp) return tp.tick0 + (audioContext().currentTime - tp.t0) / tp.spt;
  if (settings.follow && dev.playing) return dev.tick + ((performance.now() - dev.at) / 1000) * (dev.tempo / 60) * TPQ - offsetTicks();
  if (settings.follow && live.running) return live.tickNow() - offsetTicks();
  return null;
}

$('#bPlay').onclick = togglePlay;
$('#bStop').onclick = () => {
  stopPlayback();
  if (rec && !rec.armed) finishRecording(transportTick() ?? rec.start);
};

// ---------------- recording ----------------
let rec = null;

function beginRecording(fromTick) {
  rec = { start: fromTick, held: new Map(), notes: [], staff: cur.staff };
  $('#bRec').classList.add('on');
  toast('Recording… play your MIDI keyboard or a Live clip.');
}

function recNoteOn(key, midi, ch, tick) {
  if (!rec || rec.armed || tick === null) return false;
  rec.held.set(key, { start: tick, midi, ch });
  return true;
}

function recNoteOff(key, tick) {
  if (!rec || rec.armed || !rec.held.has(key)) return;
  const h = rec.held.get(key);
  rec.notes.push({ start: h.start, end: tick ?? h.start + settings.grid, midi: h.midi, ch: h.ch });
  rec.held.delete(key);
}

// Notes recorded from the Max for Live device carry their track's channel and go to the
// instrument on that channel. Everything else goes to the selected staff.
function finishRecording(endTick) {
  if (!rec || rec.armed) return;
  const r = rec;
  rec = null;
  $('#bRec').classList.remove('on');
  for (const h of r.held.values()) r.notes.push({ start: h.start, end: endTick, midi: h.midi, ch: h.ch });
  if (!r.notes.length) return toast('Nothing was recorded.');
  const target = staves()[r.staff];
  const byInst = new Map();
  for (const n of r.notes) {
    const inst = (n.ch != null && score.instruments.find((i) => i.channel === n.ch)) || target.inst;
    if (!byInst.has(inst)) byInst.set(inst, []);
    byInst.get(inst).push(n);
  }
  const g = settings.grid;
  commit(() => {
    for (const [inst, list] of byInst) {
      const split = inst.staves.length === 2 && settings.split;
      const home = inst === target.inst ? target.staff : inst.staves[0];
      const groups = split
        ? [
            { staff: inst.staves[0], notes: list.filter((n) => n.midi >= 60) },
            { staff: inst.staves[1], notes: list.filter((n) => n.midi < 60) },
          ]
        : [{ staff: home, notes: list }];
      const a = Math.max(0, Math.floor(Math.min(...list.map((n) => n.start)) / g) * g);
      const b = Math.max(a + g, Math.ceil(Math.max(...list.map((n) => n.end)) / g) * g);
      for (const grp of groups) {
        if (!grp.notes.length) continue; // leave a staff alone if nothing was played on it
        const items = notesToItems(grp.notes, g, score.fifths).filter((it) => it.start >= a);
        items.forEach((it) => (it.ev.dur = Math.min(it.ev.dur, b - it.start)));
        grp.staff.events = replaceRegion(grp.staff.events, a, b, items);
      }
    }
  });
  toast(`Recorded ${r.notes.length} notes${byInst.size > 1 ? ` into ${byInst.size} instruments` : ''}.`);
}

$('#bRec').onclick = () => {
  if (rec && rec.armed) {
    rec = null;
    $('#bRec').classList.remove('armed');
    const M = measureTicks(score);
    startPlayback(Math.floor(caretTick() / M) * M, { record: true });
    return;
  }
  if (rec) {
    if (tp) stopPlayback();
    else finishRecording(transportTick() ?? rec.start);
    return;
  }
  if (following()) {
    beginRecording(transportTick());
    return;
  }
  if (settings.follow && (device.connected || (live.access && live.inputs.length))) {
    rec = { armed: true };
    $('#bRec').classList.add('armed');
    toast('Armed. Press play in Live to record, or press ● again to record with the built-in click.');
    return;
  }
  const M = measureTicks(score);
  startPlayback(Math.floor(caretTick() / M) * M, { record: true });
};

// ---------------- following Live (shared by MIDI clock and the device) ----------------
function followStart(tick) {
  if (!settings.follow) return;
  if (tp) stopPlayback();
  flushFollow();
  if (rec && rec.armed) {
    rec = null;
    $('#bRec').classList.remove('armed');
    beginRecording(tick);
  }
}

function followStop(tick) {
  flushFollow();
  if (rec && !rec.armed && !tp) finishRecording(tick);
}

// ---------------- Ableton Live link over MIDI ports ----------------
const followOffs = []; // {tick, ch, midi}
let lastStep = 0;

const live = new LiveLink({
  onStatus: (s) => ($('#liveStatus').textContent = s),
  onPorts: renderPorts,
  onStart: (tick) => {
    if (!dev.playing) followStart(tick - offsetTicks());
  },
  onStop: (tick) => {
    if (!dev.playing) followStop(tick - offsetTicks());
  },
  onLocate: () => flushFollow(),
  onClock: (prevAbs, tickAbs) => {
    // The Max for Live device plays the notes itself when it is connected.
    if (!settings.follow || !settings.sendOnFollow || !live.output || device.connected) return;
    const prev = prevAbs - offsetTicks();
    const tick = tickAbs - offsetTicks();
    for (let i = followOffs.length - 1; i >= 0; i--) {
      const o = followOffs[i];
      if (o.tick <= tick) {
        live.send([0x80 | o.ch, o.midi, 0]);
        followOffs.splice(i, 1);
      }
    }
    for (const n of notes()) {
      if (n.tick > tick) break;
      if (n.tick <= prev) continue;
      live.send([0x90 | n.ch, n.midi, n.vel]);
      followOffs.push({ tick: n.tick + n.dur - 1, ch: n.ch, midi: n.midi });
    }
  },
  onNoteOn: (midi, vel) => {
    if (recNoteOn('k' + midi, midi, null, transportTick())) return;
    if (settings.stepInput && !playing() && !(rec && !rec.armed)) {
      const now = performance.now();
      enterMidi([midi], now - lastStep < 70);
      lastStep = now;
      if (settings.playVia === 'synth') synthNote(midi, audioContext().currentTime, 0.3, vel);
    }
  },
  onNoteOff: (midi) => recNoteOff('k' + midi, transportTick()),
});

function flushFollow() {
  for (const o of followOffs) live.send([0x80 | o.ch, o.midi, 0]);
  followOffs.length = 0;
}

function renderPorts() {
  const out = $('#selOut');
  const inp = $('#selIn');
  out.innerHTML = '';
  inp.innerHTML = '';
  out.add(new Option('— none —', ''));
  live.outputs.forEach((o) => out.add(new Option(o.name, o.id)));
  out.value = live.outId && live.outputs.some((o) => o.id === live.outId) ? live.outId : '';
  inp.add(new Option('All inputs', 'all'));
  live.inputs.forEach((i) => inp.add(new Option(i.name, i.id)));
  inp.value = live.inId === 'all' || live.inputs.some((i) => i.id === live.inId) ? live.inId : 'all';
}

$('#selOut').onchange = (e) => live.setOutput(e.target.value);
$('#selIn').onchange = (e) => live.setInput(e.target.value);

// ---------------- Max for Live device link ----------------
const device = new DeviceLink({
  onStatus: (s, ok) => {
    $('#devStatus').textContent = s;
    $('#devStatus').classList.toggle('ok', !!ok);
  },
  onOpen: () => sendScoreToDevice(),
  onTransport: ({ tick, playing: isPlaying, tempo }) => {
    if (!device.connected && isPlaying) return;
    const was = dev.playing;
    dev = { playing: !!isPlaying, tick, tempo: tempo || dev.tempo, at: performance.now() };
    if (isPlaying && !was) followStart(tick - offsetTicks());
    if (!isPlaying && was) followStop(tick - offsetTicks());
  },
  onNote: ({ ch, pitch, vel, tick, on }) => {
    const key = `d${ch}:${pitch}`;
    const t = tick - offsetTicks();
    if (on && vel > 0) recNoteOn(key, pitch, ch, t);
    else recNoteOff(key, t);
  },
});

let deviceTimer = null;
function scheduleDeviceSync() {
  clearTimeout(deviceTimer);
  deviceTimer = setTimeout(sendScoreToDevice, 150);
}

function sendScoreToDevice() {
  if (!device.connected) return;
  const off = offsetTicks();
  const byCh = {};
  const names = {};
  for (const inst of score.instruments) names[inst.channel] = inst.name;
  if (settings.sendOnFollow) {
    for (const n of notes()) {
      const ch = n.ch + 1;
      (byCh[ch] = byCh[ch] || []).push(n.tick + off, n.dur, n.midi, n.vel);
    }
  }
  device.send({ type: 'score', notes: byCh, names, tempo: score.tempo });
}

function bindSetting(id, key, numeric = false, after = null) {
  const el = $(id);
  if (el.type === 'checkbox') el.checked = settings[key];
  else el.value = settings[key];
  el.onchange = () => {
    settings[key] = el.type === 'checkbox' ? el.checked : numeric ? +el.value : el.value;
    saveSettings();
    if (key === 'follow' && !el.checked) flushFollow();
    if (after) after();
  };
}
bindSetting('#chkFollow', 'follow');
bindSetting('#chkSend', 'sendOnFollow', false, sendScoreToDevice);
bindSetting('#chkStep', 'stepInput');
bindSetting('#chkSplit', 'split');
bindSetting('#chkMetro', 'metronome');
bindSetting('#selGrid', 'grid', true);
bindSetting('#selVia', 'playVia');
bindSetting('#inStartBar', 'startBar', true, sendScoreToDevice);
bindSetting('#chkDevice', 'useDevice', false, () => (settings.useDevice ? device.connect() : device.disconnect()));

$('#bConnect').onclick = async () => {
  if (!live.access) await live.init();
  $('#dlgLive').showModal();
};
$('#bHelp').onclick = () => $('#dlgHelp').showModal();
$$('dialog .close').forEach((b) => (b.onclick = () => b.closest('dialog').close()));

// playhead + Live readout
function frame() {
  const t = transportTick();
  if (geo) {
    const ph = geo.playheadEl;
    if (t !== null && t >= 0) {
      const loc = locateTick(geo, t);
      if (loc) {
        ph.style.display = 'block';
        ph.style.left = loc.x + 'px';
        ph.style.top = loc.top + 'px';
        ph.style.height = loc.bottom - loc.top + 'px';
        const host = $('#score');
        const hr = host.getBoundingClientRect();
        const pr = ph.getBoundingClientRect();
        if (pr.bottom > hr.bottom - 20 || pr.top < hr.top) host.scrollTop += pr.top - hr.top - 60;
      }
    } else ph.style.display = 'none';
  }
  const M = measureTicks(score);
  const src = dev.playing || device.connected ? 'device' : 'clock';
  const isPlaying = dev.playing || live.running;
  const absTick = src === 'device' ? (dev.playing ? dev.tick + ((performance.now() - dev.at) / 1000) * (dev.tempo / 60) * TPQ : dev.tick) : live.running ? live.tickNow() : live.tick;
  const bpm = src === 'device' ? dev.tempo.toFixed(1) + ' BPM' : live.bpm ? live.bpm.toFixed(1) + ' BPM' : 'no clock yet';
  $('#liveReadout').textContent = `${isPlaying ? '▶ Playing' : '■ Stopped'} · ${bpm} · Live bar ${Math.floor(absTick / M) + 1}`;
  const connected = device.connected || live.access;
  $('#stLive').textContent = connected ? (isPlaying ? `Live ▶ ${Math.round(src === 'device' ? dev.tempo : live.bpm || 0)}` : device.connected ? 'Live device ready' : 'Live ready') : 'Live: not connected';
  $('#stLive').classList.toggle('on', isPlaying);
  requestAnimationFrame(frame);
}

// ---------------- boot ----------------
syncScoreInputs();
draw();
requestAnimationFrame(frame);
if (settings.useDevice) device.connect();
window.addEventListener('resize', () => {
  clearTimeout(window._rz);
  window._rz = setTimeout(() => draw(), 150);
});
if (navigator.permissions && navigator.requestMIDIAccess) {
  navigator.permissions
    .query({ name: 'midi' })
    .then((p) => p.state === 'granted' && live.init())
    .catch(() => {});
}
if (!localStorage.getItem('staffline.seenHelp')) {
  localStorage.setItem('staffline.seenHelp', '1');
  setTimeout(() => $('#dlgHelp').showModal(), 400);
}
