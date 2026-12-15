#!/usr/bin/env python3
"""Builds the Staffline Max for Live device.

Writes Staffline/staffline.maxpat (the patch as plain Max JSON), Staffline/Staffline.amxd
(the same patch wrapped as an unfrozen Max MIDI Effect) and Staffline-M4L.zip.
Run from anywhere: python3 notation/m4l/build_device.py
"""
import json
import os
import struct
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
DEV = os.path.join(HERE, 'Staffline')

boxes = []
lines = []


def box(id, text=None, maxclass='newobj', ins=1, outs=0, outtype=None, rect=(0, 0, 100, 22), pres=None, **extra):
    b = {
        'id': id,
        'maxclass': maxclass,
        'numinlets': ins,
        'numoutlets': outs,
        'patching_rect': list(rect),
    }
    if text is not None:
        b['text'] = text
    if outs:
        b['outlettype'] = outtype or [''] * outs
    if pres:
        b['presentation'] = 1
        b['presentation_rect'] = list(pres)
    b.update(extra)
    boxes.append({'box': b})


def wire(src, so, dst, di):
    lines.append({'patchline': {'source': [src, so], 'destination': [dst, di]}})


# --- UI (presentation) ---
box('title', 'STAFFLINE', 'comment', rect=(20, 10, 120, 20), pres=(6, 4, 120, 18), fontsize=12.0, fontface=1)
box('chlabel', 'Instrument channel', 'comment', rect=(20, 40, 110, 20), pres=(6, 26, 110, 18))
box('channel', None, 'live.numbox', ins=1, outs=2, outtype=['', 'float'], rect=(140, 40, 44, 15), pres=(118, 27, 40, 15),
    parameter_enable=1, varname='Channel',
    saved_attribute_attributes={'valueof': {
        'parameter_longname': 'Channel', 'parameter_shortname': 'Ch', 'parameter_type': 1,
        'parameter_mmin': 1.0, 'parameter_mmax': 16.0, 'parameter_initial': [1], 'parameter_initial_enable': 1,
        'parameter_unitstyle': 0}})
box('thrulabel', 'Pass track MIDI through', 'comment', rect=(20, 64, 130, 20), pres=(26, 46, 150, 18))
box('thru', None, 'live.toggle', ins=1, outs=1, rect=(140, 64, 15, 15), pres=(8, 48, 14, 14),
    parameter_enable=1, varname='Thru',
    saved_attribute_attributes={'valueof': {
        'parameter_longname': 'Thru', 'parameter_shortname': 'Thru', 'parameter_type': 2,
        'parameter_mmax': 1.0, 'parameter_enum': ['off', 'on'], 'parameter_initial': [1], 'parameter_initial_enable': 1}})
box('display', 'Ch 1', 'comment', rect=(420, 420, 260, 34), pres=(6, 68, 200, 46), linecount=3)
box('netstatus', 'starting…', 'comment', rect=(420, 470, 260, 20), pres=(6, 118, 200, 30), linecount=2, textcolor=[0.6, 0.6, 0.6, 1.0])

# --- init ---
box('thisdevice', 'live.thisdevice', ins=1, outs=3, outtype=['bang', 'int', 'int'], rect=(220, 10, 90, 22))
box('initT', 't b b b', ins=1, outs=3, outtype=['bang', 'bang', 'bang'], rect=(220, 40, 60, 22))
box('hello', 'hello', 'message', ins=2, outs=1, rect=(300, 70, 40, 22))
wire('thisdevice', 0, 'initT', 0)
wire('initT', 2, 'channel', 0)
wire('initT', 1, 'thru', 0)
wire('initT', 0, 'hello', 0)

# --- channel / thru ---
box('setch', 'prepend setchannel', ins=1, outs=1, rect=(140, 100, 110, 22))
wire('channel', 0, 'setch', 0)

box('midiin', 'midiin', ins=1, outs=1, outtype=['int'], rect=(20, 140, 50, 22))
box('gate', 'gate 1 1', ins=2, outs=1, rect=(20, 200, 60, 22))
box('midiout', 'midiout', ins=1, outs=0, rect=(20, 420, 55, 22))
wire('thru', 0, 'gate', 0)
wire('midiin', 0, 'gate', 1)
wire('gate', 0, 'midiout', 0)

box('midiparse', 'midiparse', ins=1, outs=8, rect=(100, 170, 120, 22))
box('notein', 'prepend notein', ins=1, outs=1, rect=(100, 200, 90, 22))
wire('midiin', 0, 'midiparse', 0)
wire('midiparse', 0, 'notein', 0)

# --- transport ---
box('metro', 'metro 1 @active 1', ins=2, outs=1, outtype=['bang'], rect=(300, 120, 110, 22))
box('transport', 'transport', ins=2, outs=9, outtype=['int', 'int', 'float', 'float', 'float', '', 'int', 'int', 'float'], rect=(300, 150, 300, 22))
box('pack', 'pack 0 0 0. 0 0. 0 0 0 0.', ins=9, outs=1, rect=(300, 190, 300, 22))
box('preT', 'prepend transport', ins=1, outs=1, rect=(300, 220, 110, 22))
wire('metro', 0, 'transport', 0)
for i in range(9):
    wire('transport', i, 'pack', i)
wire('pack', 0, 'preT', 0)

# --- player ---
box('player', 'js staffline-player.js', ins=1, outs=4, rect=(100, 300, 300, 22))
wire('setch', 0, 'player', 0)
wire('notein', 0, 'player', 0)
wire('preT', 0, 'player', 0)
box('midiformat', 'midiformat', ins=7, outs=2, outtype=['int', ''], rect=(100, 360, 100, 22))
wire('player', 0, 'midiformat', 0)
wire('midiformat', 0, 'midiout', 0)
wire('player', 3, 'display', 0)

# --- networking ---
box('sendOut', 's staffline_out', ins=1, outs=0, rect=(240, 360, 100, 22))
box('recvOut', 'r staffline_out', ins=0, outs=1, rect=(460, 250, 100, 22))
box('node', 'node.script staffline-server.js @autostart 1', ins=1, outs=2, rect=(420, 300, 260, 22))
box('route', 'route status', ins=2, outs=2, rect=(420, 340, 90, 22))
box('preSet', 'prepend set', ins=1, outs=1, rect=(420, 380, 80, 22))
box('sendScore', 's staffline_score', ins=1, outs=0, rect=(540, 380, 110, 22))
box('recvScore', 'r staffline_score', ins=0, outs=1, rect=(100, 260, 110, 22))
wire('player', 2, 'sendOut', 0)
wire('hello', 0, 'sendOut', 0)
wire('player', 1, 'node', 0)
wire('recvOut', 0, 'node', 0)
wire('node', 0, 'route', 0)
wire('route', 0, 'preSet', 0)
wire('preSet', 0, 'netstatus', 0)
wire('route', 1, 'sendScore', 0)
wire('recvScore', 0, 'player', 0)

box('about', 'Staffline link: plays the Staffline instrument on the chosen channel in time with Live, '
    'and sends this track\'s notes to Staffline while recording. Keep the .js files next to this device.',
    'comment', rect=(20, 500, 600, 34), linecount=2)

patcher = {
    'patcher': {
        'fileversion': 1,
        'appversion': {'major': 8, 'minor': 6, 'revision': 0, 'architecture': 'x64', 'modernui': 1},
        'classnamespace': 'box',
        'rect': [80.0, 80.0, 760.0, 560.0],
        'openinpresentation': 1,
        'default_fontsize': 10.0,
        'default_fontface': 0,
        'default_fontname': 'Arial Bold',
        'gridonopen': 1,
        'gridsize': [8.0, 8.0],
        'boxes': boxes,
        'lines': lines,
        'dependency_cache': [
            {'name': 'staffline-player.js', 'bootpath': '.', 'type': 'TEXT', 'implicit': 1},
            {'name': 'staffline-server.js', 'bootpath': '.', 'type': 'TEXT', 'implicit': 1},
        ],
        'latency': 0,
        'is_mpe': 0,
        'minimum_live_version': '',
        'minimum_max_version': '',
        'platform_compatibility': 0,
        'autosave': 0,
        'amxdtype': 1835887981,  # 'mmmm' = MIDI effect
        'devicewidth': 216.0,
        'description': 'Links a Live track to the Staffline notation editor.',
        'digest': 'Staffline link',
        'tags': 'notation',
    }
}

os.makedirs(DEV, exist_ok=True)
text = json.dumps(patcher, indent='\t', ensure_ascii=False)
with open(os.path.join(DEV, 'staffline.maxpat'), 'w', encoding='utf-8') as f:
    f.write(text + '\n')

# Unfrozen .amxd: 'ampf' header, device type, empty meta chunk, then the patcher JSON.
data = text.encode('utf-8') + b'\n\x00'
amxd = (b'ampf' + struct.pack('<I', 4) + b'mmmm'
        + b'meta' + struct.pack('<I', 4) + b'\x00\x00\x00\x00'
        + b'ptch' + struct.pack('<I', len(data)) + data)
with open(os.path.join(DEV, 'Staffline.amxd'), 'wb') as f:
    f.write(amxd)

with zipfile.ZipFile(os.path.join(HERE, 'Staffline-M4L.zip'), 'w', zipfile.ZIP_DEFLATED) as z:
    for name in ['Staffline.amxd', 'staffline.maxpat', 'staffline-player.js', 'staffline-server.js', 'README.txt']:
        z.write(os.path.join(DEV, name), arcname='Staffline/' + name)

print('built', len(boxes), 'boxes,', len(lines), 'cables')
