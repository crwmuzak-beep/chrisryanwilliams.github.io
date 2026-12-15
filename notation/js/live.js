// Web MIDI link to Ableton Live (through IAC Driver on macOS or loopMIDI on Windows).
// - Follows Live's transport from MIDI Clock, Start/Stop/Continue and Song Position.
// - Sends notes to Live, and receives notes from Live or a keyboard.

const CLOCK_TICKS = 20; // 480 ticks per quarter / 24 clocks per quarter

export class LiveLink {
  constructor(h) {
    this.h = h;
    this.access = null;
    this.inId = localStorage.getItem('staffline.in') || 'all';
    this.outId = localStorage.getItem('staffline.out') || '';
    this.running = false;
    this.tick = 0;
    this.clockCount = -1;
    this.base = 0;
    this.lastClockTime = 0;
    this.intervals = [];
    this.bpm = null;
    this.sounding = new Set();
  }

  async init() {
    if (!navigator.requestMIDIAccess) {
      this.h.onStatus('Web MIDI is not available in this browser. Use Chrome, Edge or Opera.');
      return false;
    }
    try {
      this.access = await navigator.requestMIDIAccess({ sysex: false });
    } catch (e) {
      this.h.onStatus('MIDI access was refused. Allow MIDI for this page in the browser settings.');
      return false;
    }
    this.access.onstatechange = () => this.bind();
    this.bind();
    return true;
  }

  get inputs() {
    return this.access ? [...this.access.inputs.values()] : [];
  }

  get outputs() {
    return this.access ? [...this.access.outputs.values()] : [];
  }

  get output() {
    return this.access && this.outId ? this.access.outputs.get(this.outId) || null : null;
  }

  bind() {
    for (const inp of this.inputs) {
      inp.onmidimessage = this.inId === 'all' || inp.id === this.inId ? (e) => this.onMessage(e) : null;
    }
    if (!this.outId) {
      const guess = this.outputs.find((o) => /iac|loopmidi|notation|staffline/i.test(o.name));
      if (guess) this.outId = guess.id;
    }
    this.h.onPorts();
    const out = this.output;
    this.h.onStatus(out ? `Sending to “${out.name}”` : this.outputs.length ? 'Choose a MIDI output to reach Live' : 'No MIDI ports found. See “Connect to Live”.');
  }

  setInput(id) {
    this.inId = id;
    localStorage.setItem('staffline.in', id);
    this.bind();
  }

  setOutput(id) {
    this.allNotesOff();
    this.outId = id;
    localStorage.setItem('staffline.out', id);
    this.bind();
  }

  send(bytes, timestamp) {
    const out = this.output;
    if (!out) return false;
    if (bytes[0] >> 4 === 9) this.sounding.add((bytes[0] & 15) * 128 + bytes[1]);
    if (bytes[0] >> 4 === 8) this.sounding.delete((bytes[0] & 15) * 128 + bytes[1]);
    out.send(bytes, timestamp);
    return true;
  }

  allNotesOff() {
    const out = this.output;
    if (!out) return;
    if (out.clear) out.clear();
    for (const k of this.sounding) out.send([0x80 | (k >> 7), k & 127, 0]);
    this.sounding.clear();
  }

  // Current position in ticks, interpolated between clock pulses.
  tickNow() {
    if (!this.running) return this.tick;
    const ms = this.intervals.length ? this.intervals.reduce((a, b) => a + b) / this.intervals.length : 20.8;
    const frac = Math.min(CLOCK_TICKS - 1, ((performance.now() - this.lastClockTime) / ms) * CLOCK_TICKS);
    return this.tick + Math.max(0, frac);
  }

  onMessage(e) {
    const [st, d1, d2] = e.data;
    switch (st) {
      case 0xf8: {
        const now = e.timeStamp || performance.now();
        if (this.lastClockTime) {
          const dt = now - this.lastClockTime;
          if (dt > 2 && dt < 200) {
            this.intervals.push(dt);
            if (this.intervals.length > 48) this.intervals.shift();
            const avg = this.intervals.reduce((a, b) => a + b) / this.intervals.length;
            this.bpm = 60000 / (avg * 24);
          }
        }
        this.lastClockTime = now;
        if (!this.running) return;
        this.clockCount++;
        const prev = this.tick;
        this.tick = this.base + this.clockCount * CLOCK_TICKS;
        this.h.onClock(this.clockCount === 0 ? this.tick - 1 : prev, this.tick);
        return;
      }
      case 0xfa: // start
        this.base = 0;
        this.tick = 0;
        this.clockCount = -1;
        this.running = true;
        this.h.onStart(0);
        return;
      case 0xfb: // continue
        this.base = this.tick;
        this.clockCount = -1;
        this.running = true;
        this.h.onStart(this.base);
        return;
      case 0xfc: // stop
        this.running = false;
        this.h.onStop(this.tick);
        return;
      case 0xf2: {
        // song position pointer, in sixteenths
        this.base = (d1 | (d2 << 7)) * 120;
        this.tick = this.base;
        this.clockCount = -1;
        this.h.onLocate(this.base);
        return;
      }
    }
    if (st >= 0xf0) return;
    const type = st >> 4;
    const ch = st & 15;
    if (type === 9 && d2 > 0) this.h.onNoteOn(d1, d2, ch);
    else if (type === 8 || (type === 9 && d2 === 0)) this.h.onNoteOff(d1, ch);
  }
}
