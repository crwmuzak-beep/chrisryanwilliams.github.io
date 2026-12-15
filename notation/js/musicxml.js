// MusicXML 4.0 export (opens in Dorico, Sibelius, MuseScore, Finale).
// Parts are written at written pitch with a <transpose> element, as the format expects.
import { TPQ, ARTICS, layoutStaff, measureCount, measureTicks, writtenFifths } from './model.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CLEF = { treble: ['G', 2], bass: ['F', 4], alto: ['C', 3] };
const ACC = { '-2': 'flat-flat', '-1': 'flat', 0: 'natural', 1: 'sharp', 2: 'double-sharp' };

export function writeMusicXml(score) {
  const n = measureCount(score);
  const M = measureTicks(score);
  const parts = score.instruments.map((inst, pi) => {
    const tr = inst.transpose && (inst.transpose.dia || inst.transpose.chr) ? inst.transpose : null;
    return { inst, tr, id: 'P' + (pi + 1), layouts: inst.staves.map((st) => layoutStaff(score, st, n, tr)) };
  });

  let x = '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n';
  x += '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n';
  x += '<score-partwise version="4.0">\n';
  x += `  <work><work-title>${esc(score.title)}</work-title></work>\n`;
  x += '  <identification>';
  if (score.composer) x += `<creator type="composer">${esc(score.composer)}</creator>`;
  x += '<encoding><software>Staffline</software></encoding></identification>\n';
  x += '  <part-list>\n';
  for (const p of parts) {
    x += `    <score-part id="${p.id}"><part-name>${esc(p.inst.name)}</part-name>`;
    x += `<midi-instrument id="${p.id}-I1"><midi-channel>${p.inst.channel}</midi-channel></midi-instrument></score-part>\n`;
  }
  x += '  </part-list>\n';

  for (const p of parts) {
    x += `  <part id="${p.id}">\n`;
    const multi = p.inst.staves.length > 1;
    // span lookups per staff
    const spanInfo = p.inst.staves.map((st) => {
      const starts = new Map();
      const stops = new Map();
      (st.spans || []).forEach((sp, k) => {
        const num = (k % 6) + 1;
        if (!starts.has(sp.from)) starts.set(sp.from, []);
        if (!stops.has(sp.to)) stops.set(sp.to, []);
        starts.get(sp.from).push({ ...sp, num });
        stops.get(sp.to).push({ ...sp, num });
      });
      return { starts, stops };
    });

    for (let m = 0; m < n; m++) {
      x += `    <measure number="${m + 1}">\n`;
      if (m === 0) {
        x += `      <attributes><divisions>${TPQ}</divisions><key><fifths>${writtenFifths(score.fifths, p.tr)}</fifths></key>`;
        x += `<time><beats>${score.time.num}</beats><beat-type>${score.time.den}</beat-type></time>`;
        if (multi) x += `<staves>${p.inst.staves.length}</staves>`;
        p.inst.staves.forEach((st, si) => {
          const [sign, line] = CLEF[st.clef];
          x += `<clef${multi ? ` number="${si + 1}"` : ''}><sign>${sign}</sign><line>${line}</line></clef>`;
        });
        if (p.tr) x += `<transpose><diatonic>${-p.tr.dia}</diatonic><chromatic>${-p.tr.chr}</chromatic></transpose>`;
        x += '</attributes>\n';
        if (p === parts[0]) {
          x += `      <direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${score.tempo}</per-minute></metronome></direction-type><sound tempo="${score.tempo}"/></direction>\n`;
        }
      }
      p.layouts.forEach((layout, si) => {
        if (si > 0) x += `      <backup><duration>${M}</duration></backup>\n`;
        const staffTag = multi ? `<staff>${si + 1}</staff>` : '';
        const voice = `<voice>${si + 1}</voice>`;
        const { starts, stops } = spanInfo[si];
        const items = layout[m].items;
        items.forEach((it, idx) => {
          const ev = it.ev;
          const id = ev && ev.id;
          const spStart = it.first && id ? starts.get(id) || [] : [];
          const spStop = it.last && id ? stops.get(id) || [] : [];
          // directions before the note
          if (it.first && ev && ev.dyn) x += `      <direction placement="below"><direction-type><dynamics><${ev.dyn}/></dynamics></direction-type>${staffTag}</direction>\n`;
          for (const sp of spStart) {
            if (sp.type !== 'slur') x += `      <direction placement="below"><direction-type><wedge type="${sp.type === 'cresc' ? 'crescendo' : 'diminuendo'}" number="${sp.num}"/></direction-type>${staffTag}</direction>\n`;
          }
          const prev = items[idx - 1];
          const next = items[idx + 1];
          const tupStart = it.tuplet && !(prev && prev.tuplet && prev.tuplet.g === it.tuplet.g);
          const tupStop = it.tuplet && !(next && next.tuplet && next.tuplet.g === it.tuplet.g);
          const timeMod = it.tuplet ? `<time-modification><actual-notes>${it.tuplet.n}</actual-notes><normal-notes>${it.tuplet.of}</normal-notes></time-modification>` : '';

          const notations = (i, starts, stops) => {
            let s = '';
            if (stops) s += '<tied type="stop"/>';
            if (starts) s += '<tied type="start"/>';
            if (i === 0) {
              for (const sp of spStop) if (sp.type === 'slur') s += `<slur type="stop" number="${sp.num}"/>`;
              for (const sp of spStart) if (sp.type === 'slur') s += `<slur type="start" number="${sp.num}" placement="above"/>`;
              if (tupStart) s += '<tuplet type="start" bracket="yes"/>';
              if (tupStop) s += '<tuplet type="stop"/>';
              const artic = it.first && ev && ev.artic ? ev.artic : [];
              const arts = artic.filter((a) => a !== 'fermata' && ARTICS[a]).map((a) => `<${ARTICS[a].xml}/>`).join('');
              if (arts) s += `<articulations>${arts}</articulations>`;
              if (artic.includes('fermata')) s += '<fermata type="upright"/>';
            }
            return s ? `<notations>${s}</notations>` : '';
          };

          if (it.rest) {
            const rest = it.full ? '<rest measure="yes"/>' : '<rest/>';
            const type = it.full ? '' : `<type>${it.type}</type>${'<dot/>'.repeat(it.dots)}`;
            x += `      <note>${rest}<duration>${it.dur}</duration>${voice}${type}${timeMod}${staffTag}${notations(0, false, false)}</note>\n`;
          } else {
            it.pitches.forEach((pt, i) => {
              const tStart = it.tieTo && it.tieTo.some(([a]) => a === i);
              const tStop = it.tieFrom && it.tieFrom.some(([, b]) => b === i);
              let s = '      <note>';
              if (i > 0) s += '<chord/>';
              s += `<pitch><step>${pt.step}</step>${pt.alter ? `<alter>${pt.alter}</alter>` : ''}<octave>${pt.octave}</octave></pitch>`;
              s += `<duration>${it.dur}</duration>`;
              if (tStop) s += '<tie type="stop"/>';
              if (tStart) s += '<tie type="start"/>';
              s += `${voice}<type>${it.type}</type>${'<dot/>'.repeat(it.dots)}`;
              if (it.acc && it.acc[i] !== null && it.acc[i] !== undefined) s += `<accidental>${ACC[it.acc[i]]}</accidental>`;
              s += timeMod + staffTag + notations(i, tStart, tStop);
              x += s + '</note>\n';
            });
          }
          for (const sp of spStop) {
            if (sp.type !== 'slur') x += `      <direction><direction-type><wedge type="stop" number="${sp.num}"/></direction-type>${staffTag}</direction>\n`;
          }
        });
      });
      if (m === n - 1) x += '      <barline location="right"><bar-style>light-heavy</bar-style></barline>\n';
      x += '    </measure>\n';
    }
    x += '  </part>\n';
  }
  x += '</score-partwise>\n';
  return x;
}
