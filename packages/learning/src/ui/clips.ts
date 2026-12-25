import clipList from './clipList.json'

/**
 * Recorded voice clips (made by `pnpm voices`). Each sentence we can say has an mp3 in
 * public/voices/. The file name comes from the text, so the game can work out where a clip is.
 * There are thousands, so games only load a short list of codes (clipList.json) saying which
 * sentences have one, and fetch a clip when it's time to say it.
 */

/** Break text into sentences, keeping the ending marks ("Yes! Mars!" → ["Yes!", "Mars!"]). */
export function sentences(text: string): string[] {
  const parts = text.replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]*/g) ?? []
  return parts.map((p) => p.trim()).filter((p) => /[a-z0-9]/i.test(p))
}

/**
 * Math signs spelled out as words ("7 − 3 = ?" → "7 minus 3 equals what number?"). Voices skip signs they
 * can't read, so "7 − 3" came out as "7 3". Every sign is changed, not just the first one.
 * A dash between words ("blue-green") is left alone; only a dash with spaces around it means minus.
 */
export function mathWords(text: string): string {
  return text
    .replace(/__+/g, ' what number ') // only math uses "__" (word blanks are said as "blank")
    // A "?" stands for the missing number only when it sits in a sum ("3 + ? = 7", "8 − 3 = ?") or a list ("10, 20, ?").
    // Elsewhere ("the ? box") it is a picture of the box, so it is left for the sentence around it.
    .replace(/([−+×÷=<>,]|\s-)\s*\?/g, '$1 what number')
    .replace(/(^|\s)\?(?=\s*[−+×÷=<>])/g, '$1what number')
    .replace(/−| - /g, ' minus ')
    .replace(/\+/g, ' plus ')
    .replace(/×/g, ' times ')
    .replace(/÷/g, ' divided by ')
    .replace(/=/g, ' equals ')
    .replace(/</g, ' is less than ')
    .replace(/>/g, ' is greater than ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/ what( number)?$/, ' what$1?') // still a question. ("what number?", not a bare "what?": voices stretch that into "wahhh")
}

/** A small, stable number made from text — keeps "Yes!" and "Yes?" from sharing a file. */
export function shortHash(text: string): string {
  let h = 5381
  for (const ch of text) h = (h * 33 + ch.charCodeAt(0)) >>> 0
  return h.toString(36)
}

/** The mp3 file name (no folder) for one sentence: readable start + hash, e.g. "the-cat-sat-1x2y3z.mp3". */
export function clipName(sentence: string): string {
  const slug = sentence.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
  return `${slug || 'clip'}-${shortHash(sentence)}.mp3`
}

const recorded = new Set(clipList.split(' ').filter(Boolean))

// Where the clips live. In the built site this code sits in assets/, next door to voices/.
const folder = import.meta.env.DEV ? '/voices/' : new URL(/* @vite-ignore */ '../voices/', import.meta.url).href

/** The clip URLs for this text, one per sentence — or null if any sentence has no clip yet. */
export function clipsFor(text: string): string[] | null {
  const parts = sentences(text)
  if (!parts.length || !parts.every((s) => recorded.has(shortHash(s)))) return null
  return parts.map((s) => folder + clipName(s))
}

export const hasAnyClips = () => recorded.size > 0
