# Staffline

A small music notation editor in the browser that works with Ableton Live 12 through Web MIDI.

- Write notes from the keyboard (Dorico-style shortcuts), a MIDI keyboard, or by recording a Live clip.
- Follows Live's transport over MIDI Clock and plays the score through Live's instruments in sync.
- Tuplets (3:2, 2:3, 5:4, 6:4), articulations, fermatas, slurs, dynamics and hairpins, all heard on playback.
- Transposing instruments (B♭, A, F, E♭, octave), with a transposed or concert-pitch score view.
- Imports and exports MIDI files. Exports MusicXML for Dorico, Sibelius and MuseScore. Prints to PDF.
- A Max for Live device (`m4l/Staffline`) that plays each part inside Live, locked to Live's
  transport, and sends track notes back for recording. Rebuild it with `python3 notation/m4l/build_device.py`.

Open `notation/` on the site in Chrome or Edge (Web MIDI needs HTTPS or localhost). To run it locally:
`python3 -m http.server` in the repository folder, then open http://localhost:8000/notation/.
Click "Connect to Live" in the app for the setup steps.

Engraving uses VexFlow 4.2.5 (MIT, see `vendor/VEXFLOW-LICENSE.txt`) with the Bravura font.
