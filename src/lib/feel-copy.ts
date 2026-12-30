/**
 * Every word the sound and vibration controls show or announce (Enamel §7). A copy module: copy-audit.test.ts reads
 * it, and holds it to the extra rule that nothing here names spending or winning (§9 row 26). The header imports this
 * file on every route, so the two labels only the result page shows (Replay and the sound plate) live beside the
 * reveal, in src/app/b/[id]/result/reveal-copy.ts, under the same rule: they cost the break page's first load nothing.
 */
export const SOUND_LABEL = "Sound";
export const VIBRATION_LABEL = "Vibration";
export const FEEL_TITLE = "Sound and vibration";
export const SOUND_NOTE = "Thuds, chalk and the crowd. Off until you turn it on.";
export const VIBRATION_NOTE = "A short buzz when you tap. Never for what other people do.";
export const soundSaid = (on: boolean) => (on ? "Sound on." : "Sound off.");
export const vibrationSaid = (on: boolean) => (on ? "Vibration on." : "Vibration off.");
