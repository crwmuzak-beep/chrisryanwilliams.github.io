# Staffline

A small music notation editor in the browser that works with Ableton Live 12 through Web MIDI.

- Write notes from the keyboard (Dorico-style shortcuts), a MIDI keyboard, or by recording a Live clip.
- Follows Live's transport over MIDI Clock and plays the score through Live's instruments in sync.
- Imports and exports MIDI files. Exports MusicXML for Dorico, Sibelius and MuseScore. Prints to PDF.

Open `notation/` on the site in Chrome or Edge (Web MIDI needs HTTPS or localhost). To run it locally:
`python3 -m http.server` in the repository folder, then open http://localhost:8000/notation/.
Click "Connect to Live" in the app for the setup steps.

Engraving uses VexFlow 4.2.5 (MIT, see `vendor/VEXFLOW-LICENSE.txt`) with the Bravura font.
