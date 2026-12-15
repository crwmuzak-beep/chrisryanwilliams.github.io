// Staffline Max for Live device: plays one Staffline instrument in time with Live.
// Classic Max [js] (ES5).
//
// Inlet messages
//   transport bars beats units resolution tempo num den state ticks   (from [transport] via [pack])
//   notein pitch velocity        (notes arriving on this track, for recording in Staffline)
//   setchannel n                 (which Staffline instrument channel this device plays)
//   begin / iname ch name / add ch tick dur pitch vel ... / end / browsers n   (score from Staffline)
// Outlets
//   0: pitch velocity  -> [midiformat]
//   1: transport tick playing tempo -> local [node.script]
//   2: note ch pitch vel tick on    -> [send staffline_out]
//   3: set <text>                   -> display comment

autowatch = 1;
inlets = 1;
outlets = 4;

var TPQ = 480;
var channel = 1;
var notes = {}; // ch -> flat [tick, dur, pitch, vel, ...]
var names = {};
var building = null;
var buildingNames = null;
var nBrowsers = 0;

var playing = 0;
var nowTick = 0;
var tempo = 120;
var idx = 0; // next note to play (index of note, not of number)
var active = []; // [pitch, offTick]
var lastReport = 0;

function list() {
  return notes[channel] || [];
}

function seek(t) {
  var l = list();
  idx = 0;
  while (idx * 4 < l.length && l[idx * 4] < t) idx++;
}

function allOff() {
  for (var i = 0; i < active.length; i++) outlet(0, active[i][0], 0);
  active = [];
}

function fire(t) {
  // note-offs first
  var keep = [];
  for (var i = 0; i < active.length; i++) {
    if (active[i][1] <= t) outlet(0, active[i][0], 0);
    else keep.push(active[i]);
  }
  active = keep;
  var l = list();
  while (idx * 4 < l.length && l[idx * 4] <= t) {
    var k = idx * 4;
    var pitch = l[k + 2];
    // retrigger cleanly if this pitch is still sounding
    for (var j = active.length - 1; j >= 0; j--) {
      if (active[j][0] === pitch) {
        outlet(0, pitch, 0);
        active.splice(j, 1);
      }
    }
    outlet(0, pitch, l[k + 3]);
    active.push([pitch, l[k] + Math.max(1, l[k + 1])]);
    idx++;
  }
}

function report(force) {
  var now = new Date().getTime();
  if (!force && now - lastReport < 25) return;
  lastReport = now;
  outlet(1, 'transport', nowTick, playing, tempo);
}

function transport() {
  var a = arrayfromargs(arguments);
  var bars = a[0], beats = a[1], units = a[2], res = a[3] || TPQ;
  var bpm = a[4], num = a[5] || 4, den = a[6] || 4, state = a[7] ? 1 : 0, tk = a[8];
  var perBeat = (res * 4) / den;
  var computed = ((bars - 1) * num + (beats - 1)) * perBeat + units;
  var t = typeof tk === 'number' && Math.abs(tk - computed) < res * 4 ? tk : computed;
  t = (t * TPQ) / res;
  if (bpm > 0) tempo = bpm;

  if (state && !playing) {
    playing = 1;
    allOff();
    seek(t);
    nowTick = t;
    report(true);
  } else if (!state && playing) {
    playing = 0;
    allOff();
    nowTick = t;
    report(true);
    return;
  }
  if (!playing) {
    nowTick = t;
    report(false);
    return;
  }
  if (t < nowTick - 1) {
    // loop or jump backwards
    allOff();
    seek(t);
  } else if (t > nowTick + TPQ * 2) {
    // jump forwards
    allOff();
    seek(t);
  }
  nowTick = t;
  fire(t);
  report(false);
}

function notein(pitch, vel) {
  if (!playing) return;
  outlet(2, 'note', channel, pitch, vel, nowTick, vel > 0 ? 1 : 0);
}

function setchannel(n) {
  allOff();
  channel = Math.max(1, Math.min(16, Math.round(n)));
  seek(nowTick);
  display();
}

function begin() {
  building = {};
  buildingNames = {};
}

function iname() {
  var a = arrayfromargs(arguments);
  if (!buildingNames) buildingNames = {};
  buildingNames[a[0]] = a.slice(1).join(' ');
}

function add() {
  var a = arrayfromargs(arguments);
  if (!building) building = {};
  var ch = a[0];
  if (!building[ch]) building[ch] = [];
  for (var i = 1; i < a.length; i++) building[ch].push(a[i]);
}

function end() {
  notes = building || {};
  names = buildingNames || {};
  building = null;
  buildingNames = null;
  allOff();
  seek(nowTick);
  display();
}

function browsers(n) {
  nBrowsers = n;
  display();
}

function display() {
  var label = names[channel] ? names[channel] : 'no instrument on this channel';
  var count = list().length / 4;
  var link = nBrowsers > 0 ? 'Staffline connected' : 'open Staffline in Chrome';
  outlet(3, 'set', 'Ch ' + channel + ': ' + label + ' (' + count + ' notes) · ' + link);
}

function loadbang() {
  display();
}
