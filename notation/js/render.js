// Engraves the score with VexFlow and returns geometry for clicks, caret and playhead.
import { KEYS, allStaves, layoutStaff, measureCount, measureTicks } from './model.js';

const VF = window.Vex.Flow;
const { Renderer, Stave, StaveNote, Voice, Formatter, Accidental, Dot, Beam, StaveTie, StaveConnector, Barline } = VF;

const ACC = { '-2': 'bb', '-1': 'b', 0: 'n', 1: '#', 2: '##' };
const REST_KEY = { treble: 'b/4', bass: 'd/3', alto: 'c/4' };
const WHOLE_REST_KEY = { treble: 'd/5', bass: 'f/3', alto: 'e/4' };
const SEL = '#1f6feb';

const STAFF_GAP = 96;
const SYSTEM_GAP = 36;
const TITLE_H = 110;
const RIGHT = 24;

function vfKey(p) {
  return `${p.step.toLowerCase()}/${p.octave}`;
}

function itemWidth(it) {
  if (it.full) return 60;
  let w = 30;
  if (it.dots) w += 8;
  if (it.acc) w += 11 * it.acc.filter((a) => a !== null).length;
  if (it.code === '16' || it.code === '32') w -= 4;
  return w;
}

export function render(score, host, opts = {}) {
  const { cur = null, insertMode = false } = opts;
  const staves = allStaves(score);
  const n = measureCount(score);
  const M = measureTicks(score);
  const layouts = staves.map(({ staff }) => layoutStaff(score, staff, n));
  const key = KEYS.find((k) => k.fifths === score.fifths).vf;
  const timeStr = `${score.time.num}/${score.time.den}`;

  const pageW = Math.max(640, Math.min(host.clientWidth - 48, 1240));
  const nameW = Math.min(130, 18 + 7.5 * Math.max(...score.instruments.map((i) => i.name.length)));
  const headerW = (first) => 44 + Math.abs(score.fifths) * 11 + (first ? 34 : 0);

  // measure natural widths
  const natural = [];
  for (let m = 0; m < n; m++) {
    let w = 0;
    for (const L of layouts) w = Math.max(w, L[m].items.reduce((s, it) => s + itemWidth(it), 24));
    natural.push(Math.max(w, 80));
  }

  // break into systems
  const systems = [];
  let m = 0;
  while (m < n) {
    const first = systems.length === 0;
    const left = first ? nameW + 16 : 28;
    const avail = pageW - left - RIGHT - headerW(first);
    const sys = { measures: [], left, first, natural: 0 };
    while (m < n && (sys.measures.length === 0 || sys.natural + natural[m] <= avail)) {
      sys.measures.push(m);
      sys.natural += natural[m];
      m++;
    }
    sys.stretch = m === n && !first && sys.natural < avail * 0.6 ? 1 : avail / sys.natural;
    systems.push(sys);
  }

  const sysH = staves.length * STAFF_GAP + SYSTEM_GAP;
  const height = TITLE_H + systems.length * sysH + 40;

  host.innerHTML = '';
  const page = document.createElement('div');
  page.className = 'page';
  page.style.width = pageW + 'px';
  host.appendChild(page);
  const renderer = new Renderer(page, Renderer.Backends.SVG);
  renderer.resize(pageW, height);
  const ctx = renderer.getContext();

  // title block
  ctx.save();
  ctx.setFont('Georgia, serif', 26, 'normal');
  const tw = ctx.measureText(score.title || '').width;
  ctx.fillText(score.title || '', (pageW - tw) / 2, 52);
  if (score.composer) {
    ctx.setFont('Georgia, serif', 14, 'normal');
    const cw = ctx.measureText(score.composer).width;
    ctx.fillText(score.composer, pageW - RIGHT - cw, 86);
  }
  ctx.setFont('Georgia, serif', 12, 'bold');
  ctx.fillText(`♩ = ${score.tempo}`, nameW + 20, 92);
  ctx.restore();

  const pieces = staves.map(() => []); // per staff, in order
  const geo = { systems: [], pieces, pageEl: page, M };
  const ties = [];

  systems.forEach((sys, si) => {
    const top = TITLE_H + si * sysH;
    let x = sys.left;
    const sysGeo = { top, bottom: top + staves.length * STAFF_GAP - 10, startTick: sys.measures[0] * M, endTick: (sys.measures[sys.measures.length - 1] + 1) * M, anchors: [] };
    geo.systems.push(sysGeo);

    sys.measures.forEach((mi, k) => {
      const firstInSys = k === 0;
      const w = natural[mi] * sys.stretch + (firstInSys ? headerW(sys.first) : 0);
      const column = staves.map(({ staff }, s) => {
        const st = new Stave(x, top + s * STAFF_GAP, w);
        if (firstInSys) {
          st.addClef(staff.clef).addKeySignature(key);
          if (sys.first) st.addTimeSignature(timeStr);
        }
        if (mi === n - 1) st.setEndBarType(Barline.type.END);
        if (firstInSys && mi > 0 && s === 0) st.setMeasure(mi + 1);
        st.setContext(ctx);
        return st;
      });
      const startX = Math.max(...column.map((s) => s.getNoteStartX()));
      column.forEach((s) => s.setNoteStartX(startX));

      const voices = [];
      const beams = [];
      staves.forEach(({ staff }, s) => {
        const items = layouts[s][mi].items;
        const notes = items.map((it) => {
          let note;
          if (it.rest) {
            note = new StaveNote({ keys: [(it.full || it.code === 'w' ? WHOLE_REST_KEY : REST_KEY)[staff.clef]], duration: (it.full ? 'w' : it.code + 'd'.repeat(it.dots)) + 'r', clef: staff.clef, align_center: !!it.full });
            if (it.full) note.setIntrinsicTicks((VF.RESOLUTION / score.time.den) * score.time.num);
          } else {
            note = new StaveNote({ keys: it.pitches.map(vfKey), duration: it.code + 'd'.repeat(it.dots), clef: staff.clef, auto_stem: true });
            it.acc.forEach((a, i) => {
              if (a !== null) note.addModifier(new Accidental(ACC[a]), i);
            });
          }
          if (it.dots) Dot.buildAndAttach([note], { all: true });
          const selected = cur && cur.staff === s && it.evIdx >= 0 && it.evIdx === cur.pos - 1;
          if (selected) note.setStyle({ fillStyle: SEL, strokeStyle: SEL });
          pieces[s].push({ note, it, staffIdx: s, system: si, stave: column[s], measure: mi });
          return note;
        });
        const voice = new Voice({ num_beats: score.time.num, beat_value: score.time.den }).setMode(Voice.Mode.SOFT);
        voice.addTickables(notes);
        voices.push(voice);
        const beamable = notes.filter((nt, i) => !items[i].rest);
        if (beamable.length > 1) {
          try {
            beams.push(...Beam.generateBeams(notes, { groups: Beam.getDefaultBeamGroups(timeStr), beam_rests: false }));
          } catch (e) {
            /* beaming is cosmetic */
          }
        }
      });

      const width = column[0].getNoteEndX() - startX - 12;
      const fmt = new Formatter();
      voices.forEach((v) => fmt.joinVoices([v]));
      fmt.format(voices, Math.max(width, 20));
      column.forEach((st) => st.draw());
      voices.forEach((v, s) => v.draw(ctx, column[s]));
      beams.forEach((b) => b.setContext(ctx).draw());

      if (staves.length > 1) {
        if (firstInSys) new StaveConnector(column[0], column[column.length - 1]).setType('singleLeft').setContext(ctx).draw();
        // barlines through multi-staff instruments
        let idx = 0;
        for (const inst of score.instruments) {
          const cnt = inst.staves.length;
          if (cnt > 1) {
            const a = column[idx];
            const b = column[idx + cnt - 1];
            new StaveConnector(a, b).setType(mi === n - 1 ? 'boldDoubleRight' : 'singleRight').setContext(ctx).draw();
            if (firstInSys) new StaveConnector(a, b).setType('brace').setContext(ctx).draw();
          }
          idx += cnt;
        }
      }

      sysGeo.anchors.push({ tick: mi * M, x: startX });
      x += w;
      if (k === sys.measures.length - 1) sysGeo.anchors.push({ tick: (mi + 1) * M, x: x - 8 });
    });

    // instrument names
    if (sys.first) {
      ctx.save();
      ctx.setFont('Georgia, serif', 13, 'normal');
      let idx = 0;
      for (const inst of score.instruments) {
        const cnt = inst.staves.length;
        const y = top + idx * STAFF_GAP + ((cnt - 1) * STAFF_GAP) / 2 + 64;
        const w = ctx.measureText(inst.name).width;
        ctx.fillText(inst.name, sys.left - 14 - w - (cnt > 1 ? 10 : 0), y);
        idx += cnt;
      }
      ctx.restore();
    }
  });

  // ties, piece geometry, playhead anchors
  pieces.forEach((list) => {
    for (let i = 0; i < list.length; i++) {
      const pc = list[i];
      pc.x = pc.note.getAbsoluteX();
      pc.y1 = pc.stave.getYForLine(0) - 14;
      pc.y2 = pc.stave.getYForLine(4) + 14;
      if (!pc.it.full) geo.systems[pc.system].anchors.push({ tick: pc.it.abs, x: pc.x });
      if (pc.it.tieTo) {
        const nx = list.slice(i + 1).find((q) => !q.it.rest);
        if (!nx) continue;
        const pairs = pc.it.tieTo;
        const first_indices = pairs.map((p) => p[0]);
        const last_indices = pairs.map((p) => p[1]);
        if (nx.system === pc.system) {
          ties.push(new StaveTie({ first_note: pc.note, last_note: nx.note, first_indices, last_indices }));
        } else {
          ties.push(new StaveTie({ first_note: pc.note, last_note: null, first_indices, last_indices: first_indices }));
          ties.push(new StaveTie({ first_note: null, last_note: nx.note, first_indices: last_indices, last_indices }));
        }
      }
    }
  });
  ties.forEach((t) => {
    try {
      t.setContext(ctx).draw();
    } catch (e) {
      /* ignore odd tie geometry */
    }
  });
  geo.systems.forEach((s) => {
    s.anchors.sort((a, b) => a.tick - b.tick || a.x - b.x);
    s.anchors = s.anchors.filter((a, i, arr) => i === 0 || a.tick !== arr[i - 1].tick);
  });

  // overlays
  const caret = document.createElement('div');
  caret.className = 'caret' + (insertMode ? ' insert' : '');
  page.appendChild(caret);
  const playhead = document.createElement('div');
  playhead.className = 'playhead';
  page.appendChild(playhead);
  geo.caretEl = caret;
  geo.playheadEl = playhead;

  if (cur && pieces[cur.staff]) {
    const list = pieces[cur.staff];
    const target = list.find((p) => p.it.evIdx === cur.pos) || list.find((p) => p.it.pad) || list[list.length - 1];
    if (target) {
      caret.style.left = target.x - 9 + 'px';
      caret.style.top = target.y1 + 'px';
      caret.style.height = target.y2 - target.y1 + 'px';
      caret.style.display = 'block';
    }
  }
  return geo;
}

// Tick -> {x, top, bottom} for the playhead.
export function locateTick(geo, tick) {
  const sys = geo.systems.find((s) => tick >= s.startTick && tick < s.endTick) || geo.systems[geo.systems.length - 1];
  if (!sys) return null;
  const a = sys.anchors;
  let i = a.findIndex((p) => p.tick > tick);
  if (i <= 0) i = i === 0 ? 1 : a.length - 1;
  const p0 = a[i - 1];
  const p1 = a[i];
  const f = p1.tick === p0.tick ? 0 : Math.min(1, Math.max(0, (tick - p0.tick) / (p1.tick - p0.tick)));
  return { x: p0.x + f * (p1.x - p0.x), top: sys.top + 26, bottom: sys.bottom + 4 };
}

// Find the piece under a click (page coordinates).
export function hitTest(geo, x, y) {
  let best = null;
  let bestD = Infinity;
  geo.pieces.forEach((list) => {
    for (const pc of list) {
      const dy = Math.max(0, pc.y1 - y, y - pc.y2);
      if (dy > 28) continue;
      const bb = pc.note.getBoundingBox();
      const cx = bb ? bb.getX() + bb.getW() / 2 : pc.x;
      const d = Math.abs(cx - x) + 2 * dy;
      if (d < bestD && d < 60) {
        bestD = d;
        best = pc;
      }
    }
  });
  return best;
}
