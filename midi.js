// node midi.js : écrit les musiques du jeu dans midi/, en fichiers MIDI lisibles partout.
const fs = require('fs'), path = require('path'), { SONGS, toMidi } = require('./js/music.js'), dir = path.join(__dirname, 'midi');
fs.mkdirSync(dir, { recursive: true });
for (const [id, song] of Object.entries(SONGS)) { const data = toMidi(song); fs.writeFileSync(path.join(dir, id + '.mid'), data); console.log(`${id}.mid`.padEnd(20), `${song.name}, ${Math.round(song.bars * song.per * 30 / song.bpm)} s, ${song.tracks.length} pistes, ${data.length} octets`); }
