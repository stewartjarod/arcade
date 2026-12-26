import clipList from './clipList.json'

/**
 * Recorded voice clips (made by `pnpm voices`). Each sentence we can say has an mp3 in
 * public/voices/. The file name comes from the text, so the game can work out where a clip is.
 * There are thousands, so games only load a short list of codes (clipList.json) saying which
 * sentences have one, and fetch a clip when it's time to say it.
 */

/** Break text into sentences, keeping the ending marks ("Yes! Mars!" → ["Yes!", "Mars!"]). The dot in "3.5" isn't an ending. */
export function sentences(text: string): string[] {
  const parts = text.replace(/\s+/g, ' ').trim().match(/(?:\d\.\d|[^.!?])+[.!?]*/g) ?? []
  return parts.map((p) => p.trim()).filter((p) => /[a-z0-9]/i.test(p))
}

const PARTS = ['', '', 'half', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']

/** "3/4" → "3 fourths", "1/2" → "1 half". Voices read the line as "slash". */
function fractionWords(top: string, bottom: string): string {
  const part = PARTS[Number(bottom)]
  if (!part) return `${top} over ${bottom}`
  return `${top} ${top === '1' ? part : part === 'half' ? 'halves' : part + 's'}`
}

/** "$5" → "5 dollars", "$3.50" → "3 dollars and 50 cents". Voices say "dollar five". */
function moneyWords(dollars: string, cents = '00'): string {
  const count = (n: string, name: string) => `${n} ${name}${n === '1' ? '' : 's'}`
  const c = `${Number(cents)}`
  if (c === '0') return count(dollars, 'dollar')
  return dollars === '0' ? count(c, 'cent') : `${count(dollars, 'dollar')} and ${count(c, 'cent')}`
}

/**
 * Math signs spelled out as words ("7 − 3 = ?" → "7 minus 3 equals what number?"). Voices skip signs they
 * can't read, so "7 − 3" came out as "7 3". Every sign is changed, not just the first one.
 * A dash between words ("blue-green") is left alone; only a dash with spaces around it means minus.
 */
export function mathWords(text: string): string {
  return text
    .replace(/\$(\d+(?:,\d{3})*)(?:\.(\d{1,2}))?(?!\d|\.\d)/g, (_, dollars, cents) => moneyWords(dollars, cents?.padEnd(2, '0')))
    .replace(/(\d) (\d+\/\d)/g, '$1 and $2') // "2 1/4" → "2 and 1 fourth"
    .replace(/(?<![\d/])(\d+)\/(\d+)(?![\d/])/g, (_, top, bottom) => fractionWords(top, bottom))
    .replace(/\b(\d{1,2}):00\b/g, "$1 o'clock") // voices say "three zero zero"
    .replace(/\b(\d{1,2}):0(\d)\b/g, '$1 oh $2')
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

/** A number inside a sentence: "427", "1,204", "3:15", "0.5". (Not the 2 in "2nd" or "2-digit".) */
const NUMBER = /(?<![\w-])\d[\d,]*(?:[.:]\d+)?(?![\w-])/g

/** Say a big number in two parts, so we don't need a clip for every one: "4,273" → "4 thousand" and "273". */
function numberPieces(number: string): string[] {
  const n = number.replace(/,/g, '')
  if (!/^\d{4,6}$/.test(n)) return [n]
  const rest = Number(n) % 1000
  return [`${Math.floor(Number(n) / 1000)} thousand`, ...(rest ? [`${rest}`] : [])]
}

/**
 * Cut a sentence with numbers into pieces we can play one after another: "427 minus 193" → "427," "minus," "193."
 * There are far too many sums to record each one, but they're all made of the same numbers and words.
 * The comma tells the voice there's more to come; only the last piece sounds like an ending.
 */
export function sentencePieces(text: string): string[] {
  const end = text.match(/[.!?]+$/)?.[0] ?? '.'
  const body = text.replace(/[.!?]+$/, '')
  const parts: string[] = []
  let from = 0
  const addWords = (words: string) => {
    const w = words.replace(/^[\s,;:]+|[\s,;:]+$/g, '')
    if (w) parts.push(w)
  }
  for (const m of body.matchAll(NUMBER)) {
    addWords(body.slice(from, m.index))
    parts.push(...numberPieces(m[0].replace(/,$/, '')))
    from = m.index + m[0].length
  }
  addWords(body.slice(from))
  // A number at the end of a question can share the clip of a number that ends a sentence.
  return parts.map((p, i) => (i < parts.length - 1 ? `${p},` : /^[\d.:]+$/.test(p) ? `${p}.` : p + end))
}

/** A small, stable number made from text — keeps "Yes!" and "Yes?" from sharing a file. */
export function shortHash(text: string): string {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = (h * 33 + text.charCodeAt(i)) >>> 0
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

const isRecorded = (line: string) => recorded.has(shortHash(line))

/** The recorded line that says this. "16 minus 4" and "16 minus 4." sound the same, so either clip will do. */
function recordedLine(line: string): string | undefined {
  const twin = line.endsWith('.') ? line.slice(0, -1) : `${line}.`
  return [line, twin].find(isRecorded)
}

/** The clip URLs for this text: one per sentence, or a few when we join a sentence from pieces. Null if any part has no clip. */
export function clipsFor(text: string): string[] | null {
  const lines = sentences(text).flatMap((s) => (recordedLine(s) ? [s] : sentencePieces(s))).map(recordedLine)
  return lines.length && lines.every((line) => line !== undefined) ? lines.map((line) => folder + clipName(line)) : null
}

export const hasAnyClips = () => recorded.size > 0
