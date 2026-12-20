/** A song from before the recordings: old enough to belong to everybody. */
export interface Tune {
  title: string;
  /** Beats per minute. */
  tempo: number;
  /** Beats in each bar. */
  bar: number;
  /** Beats in one step of the lamps. */
  pulse: number;
  /** Notes and beats, as in `C5:1.5`. A dot is silence. */
  melody: string;
  /** Chords and beats, as in `G7:3`. */
  harmony: string;
}

export const TUNES: readonly Tune[] = [
  {
    title: 'Noite Feliz',
    // Franz Xaver Gruber, 1818
    tempo: 104,
    bar: 6,
    pulse: 3,
    melody: `
      G5:1.5 A5:.5 G5:1 E5:3  G5:1.5 A5:.5 G5:1 E5:3
      D6:2 D6:1 B5:3  C6:2 C6:1 G5:3
      A5:2 A5:1 C6:1.5 B5:.5 A5:1  G5:1.5 A5:.5 G5:1 E5:3
      A5:2 A5:1 C6:1.5 B5:.5 A5:1  G5:1.5 A5:.5 G5:1 E5:3
      D6:2 D6:1 F6:1.5 D6:.5 B5:1  C6:3 E6:3
      C6:1.5 G5:.5 E5:1 G5:1.5 F5:.5 D5:1  C5:3 .:3`,
    harmony: 'C:12 G7:6 C:6 F:6 C:6 F:6 C:6 G7:6 C:6 C:3 G7:3 C:6',
  },
  {
    title: 'Bate o Sino',
    // Jingle Bells, James Lord Pierpont, 1857
    tempo: 168,
    bar: 4,
    pulse: 2,
    melody: `
      G4:1 E5:1 D5:1 C5:1 G4:3 G4:.5 G4:.5  G4:1 E5:1 D5:1 C5:1 A4:4
      A4:1 F5:1 E5:1 D5:1 B4:4  G5:1 G5:1 F5:1 D5:1 E5:4
      G4:1 E5:1 D5:1 C5:1 G4:4  G4:1 E5:1 D5:1 C5:1 A4:3 A4:1
      A4:1 F5:1 E5:1 D5:1 G5:1 G5:1 G5:1 G5:1  A5:1 G5:1 F5:1 D5:1 C5:2 G5:2
      E5:1 E5:1 E5:2 E5:1 E5:1 E5:2  E5:1 G5:1 C5:1.5 D5:.5 E5:4
      F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5  E5:1 D5:1 D5:1 E5:1 D5:2 G5:2
      E5:1 E5:1 E5:2 E5:1 E5:1 E5:2  E5:1 G5:1 C5:1.5 D5:.5 E5:4
      F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5  G5:1 G5:1 F5:1 D5:1 C5:4`,
    harmony: `
      C:12 F:4 Dm:4 G7:4 G7:4 C:4  C:12 F:4 Dm:4 G7:4 G7:4 C:4
      C:16 F:4 C:4 G7:4 G7:4  C:16 F:4 C:4 G7:4 C:4`,
  },
  {
    title: 'Pinheirinho',
    // O Tannenbaum, folk melody
    tempo: 96,
    bar: 3,
    pulse: 1.5,
    melody: `
      F5:.75 F5:.25 F5:1.5 G5:.5  A5:.75 A5:.25 A5:1.5 A5:.5
      G5:.5 A5:.5 Bb5:1 E5:1  G5:1 F5:1 .:.5 C6:.5
      C6:.5 A5:.5 D6:1.5 C6:.5  C6:.5 Bb5:.5 Bb5:1.5 Bb5:.5
      Bb5:.5 G5:.5 C6:1.5 Bb5:.5  Bb5:.5 A5:.5 A5:1 .:.5 C5:.5
      F5:.75 F5:.25 F5:1.5 G5:.5  A5:.75 A5:.25 A5:1.5 A5:.5
      G5:.5 A5:.5 Bb5:1 E5:1  G5:1 F5:1 .:.5 C5:.5`,
    harmony: 'F:3 F:3 Gm:1 C7:2 F:3 F:3 C7:3 C7:3 F:3 F:3 F:3 Gm:1 C7:2 F:3',
  },
];
