// The instruments you can add. Ranges are written pitch (what the player reads).
// trans = [steps, semitones] from written to sounding pitch: a B♭ clarinet sounds [-1, -2].
export const TRANSPOSITIONS = [
  ['C', [0, 0]], ['B♭', [-1, -2]], ['B♭, octave lower', [-8, -14]], ['A', [-2, -3]],
  ['E♭, lower', [-5, -9]], ['E♭, octave lower', [-12, -21]], ['E♭, higher', [2, 3]],
  ['F', [-4, -7]], ['G', [-3, -5]], ['C, octave lower', [-7, -12]], ['C, octave higher', [7, 12]], ['C, 2 octaves higher', [14, 24]],
];
export const CLEFS = [['Treble', 'G2'], ['Bass', 'F4'], ['Alto', 'C3'], ['Tenor', 'C4']];
const [C, Bb, Bb8, A, Eb, Eb8, EbUp, F, G, C8, Cup, Cup2] = TRANSPOSITIONS.map(t => t[1]);

// name, short name, clef, range, transposition
export const FAMILIES = {
  Strings: [
    ['Violin', 'Vln.', 'G2', 'G3', 'A7', C], ['Viola', 'Vla.', 'C3', 'C3', 'E6', C],
    ['Cello', 'Vc.', 'F4', 'C2', 'C6', C], ['Double bass', 'D.B.', 'F4', 'E2', 'G4', C8],
    ['Guitar', 'Gtr.', 'G2', 'E3', 'E6', C8], ['Bass guitar', 'B. Gtr.', 'F4', 'E2', 'G4', C8], ['Ukulele', 'Uke.', 'G2', 'C4', 'A5', C],
  ],
  Keyboard: [['Piano', 'Pno.', 'grand', 'A0', 'C8', C]],
  Woodwind: [
    ['Piccolo', 'Picc.', 'G2', 'D4', 'C7', Cup], ['Flute', 'Fl.', 'G2', 'C4', 'C7', C], ['Alto flute', 'A. Fl.', 'G2', 'C4', 'C7', G],
    ['Oboe', 'Ob.', 'G2', 'Bb3', 'G6', C],
    ['Clarinet in B♭', 'Cl.', 'G2', 'E3', 'C7', Bb], ['Clarinet in A', 'Cl.', 'G2', 'E3', 'C7', A],
    ['Clarinet in E♭', 'E♭ Cl.', 'G2', 'E3', 'C7', EbUp], ['Bass clarinet', 'B. Cl.', 'G2', 'Eb3', 'G6', Bb8],
    ['Bassoon', 'Bsn.', 'F4', 'Bb1', 'Eb5', C],
    ['Soprano sax', 'S. Sax.', 'G2', 'Bb3', 'F#6', Bb], ['Alto sax', 'A. Sax.', 'G2', 'Bb3', 'F#6', Eb],
    ['Tenor sax', 'T. Sax.', 'G2', 'Bb3', 'F#6', Bb8], ['Baritone sax', 'B. Sax.', 'G2', 'A3', 'F#6', Eb8],
    ['Soprano recorder', 'S. Rec.', 'G2', 'C4', 'D6', Cup], ['Alto recorder', 'A. Rec.', 'G2', 'F4', 'G6', C],
  ],
  Brass: [
    ['Trumpet in B♭', 'Tpt.', 'G2', 'F#3', 'C6', Bb], ['Trumpet in C', 'Tpt.', 'G2', 'F#3', 'C6', C],
    ['Horn in F', 'Hn.', 'G2', 'F#2', 'C6', F], ['Trombone', 'Tbn.', 'F4', 'E2', 'Bb4', C],
    ['Euphonium', 'Euph.', 'F4', 'E2', 'Bb4', C], ['Tuba', 'Tba.', 'F4', 'E1', 'F4', C],
  ],
  Voice: [
    ['Soprano', 'S.', 'G2', 'C4', 'C6', C], ['Alto', 'A.', 'G2', 'F3', 'F5', C],
    ['Tenor', 'T.', 'G2', 'C4', 'A5', C8], ['Bass', 'B.', 'F4', 'E2', 'E4', C],
  ],
  Percussion: [
    ['Glockenspiel', 'Glk.', 'G2', 'G3', 'C6', Cup2], ['Xylophone', 'Xyl.', 'G2', 'F3', 'C7', Cup], ['Vibraphone', 'Vib.', 'G2', 'F3', 'F6', C],
  ],
};
const ALL = Object.values(FAMILIES).flat();

// New part(s) for an instrument. A piano is two parts in a row: the first has grand:true, the second lower:true.
export function newParts(inst, name = inst) {
  const [, , clef, low, high, trans] = ALL.find(i => i[0] === inst);
  const part = { name, inst, clef, low, high, trans: [...trans] };
  return clef === 'grand' ? [{ ...part, clef: 'G2', grand: true }, { ...part, clef: 'F4', lower: true }] : [part];
}
// "Violin 1" -> "Vln. 1"; no short name once an instrument has been renamed to something else
export function shortName(part) {
  const i = ALL.find(x => x[0] === part.inst);
  return i && part.name.startsWith(i[0]) ? i[1] + part.name.slice(i[0].length) : '';
}
