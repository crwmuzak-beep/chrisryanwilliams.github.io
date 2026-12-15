// MusicXML 4.0 export (opens in Dorico, Sibelius, MuseScore, Finale).
import { TPQ, layoutStaff, measureCount, measureTicks } from './model.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CLEF = { treble: ['G', 2], bass: ['F', 4], alto: ['C', 3] };
const ACC = { '-2': 'flat-flat', '-1': 'flat', 0: 'natural', 1: 'sharp', 2: 'double-sharp' };

export function writeMusicXml(score) {
  const n = measureCount(score);
  const M = measureTicks(score);
  const parts = score.instruments.map((inst, pi) => ({
    inst,
    id: 'P' + (pi + 1),
    layouts: inst.staves.map((st) => layoutStaff(score, st, n)),
  }));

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
    for (let m = 0; m < n; m++) {
      x += `    <measure number="${m + 1}">\n`;
      if (m === 0) {
        x += `      <attributes><divisions>${TPQ}</divisions><key><fifths>${score.fifths}</fifths></key>`;
        x += `<time><beats>${score.time.num}</beats><beat-type>${score.time.den}</beat-type></time>`;
        if (multi) x += `<staves>${p.inst.staves.length}</staves>`;
        p.inst.staves.forEach((st, si) => {
          const [sign, line] = CLEF[st.clef];
          x += `<clef${multi ? ` number="${si + 1}"` : ''}><sign>${sign}</sign><line>${line}</line></clef>`;
        });
        x += '</attributes>\n';
        if (p === parts[0]) {
          x += `      <direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${score.tempo}</per-minute></metronome></direction-type><sound tempo="${score.tempo}"/></direction>\n`;
        }
      }
      p.layouts.forEach((layout, si) => {
        if (si > 0) x += `      <backup><duration>${M}</duration></backup>\n`;
        const staffTag = multi ? `<staff>${si + 1}</staff>` : '';
        const voice = `<voice>${si + 1}</voice>`;
        for (const it of layout[m].items) {
          if (it.rest) {
            const rest = it.full ? '<rest measure="yes"/>' : '<rest/>';
            const type = it.full ? '' : `<type>${it.type}</type>${'<dot/>'.repeat(it.dots)}`;
            x += `      <note>${rest}<duration>${it.dur}</duration>${voice}${type}${staffTag}</note>\n`;
            continue;
          }
          it.pitches.forEach((pt, i) => {
            const starts = it.tieTo && it.tieTo.some(([a]) => a === i);
            const stops = it.tieFrom && it.tieFrom.some(([, b]) => b === i);
            let s = '      <note>';
            if (i > 0) s += '<chord/>';
            s += `<pitch><step>${pt.step}</step>${pt.alter ? `<alter>${pt.alter}</alter>` : ''}<octave>${pt.octave}</octave></pitch>`;
            s += `<duration>${it.dur}</duration>`;
            if (stops) s += '<tie type="stop"/>';
            if (starts) s += '<tie type="start"/>';
            s += `${voice}<type>${it.type}</type>${'<dot/>'.repeat(it.dots)}`;
            if (it.acc && it.acc[i] !== null && it.acc[i] !== undefined) s += `<accidental>${ACC[it.acc[i]]}</accidental>`;
            s += staffTag;
            if (starts || stops) {
              s += '<notations>';
              if (stops) s += '<tied type="stop"/>';
              if (starts) s += '<tied type="start"/>';
              s += '</notations>';
            }
            x += s + '</note>\n';
          });
        }
      });
      if (m === n - 1) x += '      <barline location="right"><bar-style>light-heavy</bar-style></barline>\n';
      x += '    </measure>\n';
    }
    x += '  </part>\n';
  }
  x += '</score-partwise>\n';
  return x;
}
