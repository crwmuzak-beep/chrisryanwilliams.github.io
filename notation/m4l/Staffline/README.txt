STAFFLINE: MAX FOR LIVE DEVICE
================================

Links Ableton Live 12 tracks to the Staffline notation editor (open it in Chrome or Edge).
Requires Live Suite, or Live Standard with the Max for Live add-on.

INSTALL
1. Keep these four files together in one folder:
     Staffline.amxd, staffline-player.js, staffline-server.js, staffline.maxpat
   Put the folder in your Live User Library (or any folder in Live's browser).
2. Drag Staffline.amxd onto a MIDI track, before the instrument.
3. Set the device's "Instrument channel" to the channel of the Staffline
   instrument this track should play (shown next to each instrument in Staffline).
   Add one device per track/instrument.
4. In Staffline, tick "Use the Staffline Max for Live device".
   The device should show "Staffline connected". If Chrome asks whether the page may
   reach devices on your local network, allow it.

USE
- Press play in Live: every Staffline device plays its instrument's part in time with
  Live, and the playhead in Staffline follows. Editing the score updates the devices
  straight away.
- "Score starts at Live bar" in Staffline moves the score to a later bar of your song.
- Recording: put the device on a track whose clip (or MIDI input) you want transcribed,
  press the record button in Staffline (it arms), then press play in Live. When Live stops,
  the notes are written into the Staffline instrument on that device's channel.
- "Pass track MIDI through" lets the track's own clips and input reach the instrument
  as well as the score. Turn it off to hear only the score.

IF THE .AMXD WON'T OPEN
Add an empty "Max MIDI Effect" to a track and click its Edit button. In Max, open
staffline.maxpat, select all and copy, paste into the device's editor, then save it as
Staffline.amxd in this folder. Once it works, you can use Freeze in the Max editor to
pack the .js files into the device.

NETWORK
The device listens only on this computer (127.0.0.1, port 8723). The first Staffline
device in a set runs the link. The others use it, and take over if it is removed.
