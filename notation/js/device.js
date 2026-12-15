// Link to the Staffline Max for Live device over a local WebSocket.
// The device runs a tiny server (Node for Max) on 127.0.0.1:8723.
// Browser -> device: {type:'score', notes:{ch:[tick,dur,pitch,vel,...]}, names:{ch:name}}
// Device -> browser: {type:'transport', tick, playing, tempo}
//                    {type:'note', ch, pitch, vel, tick, on}

export const DEVICE_URL = 'ws://127.0.0.1:8723';

export class DeviceLink {
  constructor(h) {
    this.h = h;
    this.ws = null;
    this.enabled = false;
    this.timer = null;
    this.connected = false;
  }

  connect() {
    this.enabled = true;
    this.open();
  }

  disconnect() {
    this.enabled = false;
    clearTimeout(this.timer);
    if (this.ws) this.ws.close();
    this.ws = null;
    this.setConnected(false, 'Off');
  }

  setConnected(v, msg) {
    this.connected = v;
    this.h.onStatus(msg, v);
  }

  open() {
    if (!this.enabled || this.ws) return;
    let ws;
    try {
      ws = new WebSocket(DEVICE_URL);
    } catch (e) {
      this.retry();
      return;
    }
    this.ws = ws;
    this.h.onStatus('Looking for the device in Live…', false);
    ws.onopen = () => {
      this.setConnected(true, 'Connected to the Max for Live device');
      this.h.onOpen();
    };
    ws.onmessage = (e) => {
      let m;
      try {
        m = JSON.parse(e.data);
      } catch (err) {
        return;
      }
      if (m.type === 'transport') this.h.onTransport(m);
      else if (m.type === 'note') this.h.onNote(m);
    };
    ws.onclose = () => {
      this.ws = null;
      if (this.connected) this.h.onTransport({ tick: 0, playing: false, tempo: 0 });
      this.setConnected(false, this.enabled ? 'Device not found. Is it on a track in Live?' : 'Off');
      this.retry();
    };
    ws.onerror = () => {};
  }

  retry() {
    clearTimeout(this.timer);
    if (this.enabled) this.timer = setTimeout(() => this.open(), 4000);
  }

  send(obj) {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(obj));
  }
}
