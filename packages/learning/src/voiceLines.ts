import { SUBJECTS } from './subjects'
import { kidLabel, sentence } from './core/teach'
import { itemGrade } from './ixl/placement'
import { mathWords, sentencePieces, sentences } from './ui/clips'
import { spokenText } from './ui/prompt'

/** Lines for questions you can only answer by hearing them ("Listen. Which number is it?"), so these need clips most. */
export function listenOnlyLines(tries = 400): string[] {
  const lines = new Set<string>()
  for (const skill of SUBJECTS.flatMap((s) => s.skills)) {
    for (let level = 1; level <= skill.maxLevel; level++) {
      for (let i = 0; i < tries; i++) {
        const q = skill.generate(level)
        if (q.listen ?? skill.listen) sentences(mathWords(q.prompt.say ?? q.prompt.text)).forEach((s) => lines.add(s))
      }
    }
  }
  return [...lines]
}

/** Kids in 4th and 5th grade read well, so we record questions up to the end of 3rd. */
const TOP_GRADE = 4

/**
 * "427 minus 193" has thousands of versions. When a level has more sentences than this, we record the pieces
 * they're made of ("427," "minus," "193.") and the game joins them.
 */
const TOO_MANY = 150

const PIECES = 8 // after everything up to 2nd grade, before 3rd
const piecesOf = (lines: Set<string>) => new Set([...lines].flatMap(sentencePieces))

/**
 * Everything the questions and "Something new!" cards say out loud: the to-do list for `pnpm voices`.
 * The most useful lines come first (up to 2nd grade before 3rd, reading before the rest, questions before cards),
 * so we can stop at any time and still have the best ones.
 * Questions are made at random, so we ask each skill for lots of them at every level.
 */
export function learningLines(tries = 1000): string[] {
  const batches: { order: number; lines: Set<string> }[] = []
  for (const subject of SUBJECTS) {
    for (const skill of subject.skills) {
      for (let level = 1; level <= skill.maxLevel; level++) {
        const grade = itemGrade(`${subject.id}.${skill.id}`, level) ?? 0
        if (grade >= TOP_GRADE) continue
        const questions = new Set<string>()
        const cards = new Set<string>()
        const add = (to: Set<string>, text: string) => sentences(mathWords(text)).forEach((s) => to.add(s))

        const own = skill.teach?.(level)
        add(cards, own?.say ?? sentence(mathWords(own?.text ?? kidLabel(skill.label(level)))))
        for (let i = 0; i < tries; i++) {
          const q = skill.generate(level)
          add(questions, spokenText(q.prompt))
          if (own?.say) continue // this card says its own words, not an example
          add(cards, sentence(spokenText(q.prompt)))
          add(cards, sentence(`The answer is ${q.answer}`)) // some answers bring their own full stop
        }
        const order = (grade < 3 ? 0 : 10) + (subject.id === 'reading' ? 0 : 1)
        const whole = (lines: Set<string>) => lines.size <= TOO_MANY
        batches.push(whole(questions) || subject.id === 'reading' ? { order, lines: questions } : { order: PIECES, lines: piecesOf(questions) })
        batches.push(whole(cards) ? { order: order + 5, lines: cards } : { order: PIECES, lines: piecesOf(cards) })
      }
    }
  }
  // Every number up to 999, once for the middle of a sentence and once for the end, so no sum is missing one.
  batches.push({ order: PIECES, lines: new Set(Array.from({ length: 1000 }, (_, n) => [`${n},`, `${n}.`]).flat()) })
  batches.sort((a, b) => a.order - b.order)
  return [...new Set(batches.flatMap((b) => [...b.lines]))]
}
