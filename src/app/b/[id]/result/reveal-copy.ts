/**
 * The two labels only the result page shows for the feel controls (Enamel §6.2, §7): Replay, which always reads
 * "Replay" and never changes a setting, and the sound plate beside it. A copy module: copy-audit.test.ts reads it and
 * holds it, with src/lib/feel-copy.ts, to the rule that nothing here names spending or winning (§9 row 26). It is a
 * file of its own so these words stay out of the break page's first load (the header imports feel-copy.ts everywhere).
 */
export const REPLAY = "Replay";
export const soundPlate = (on: boolean) => (on ? "Turn sound off" : "Turn sound on");
