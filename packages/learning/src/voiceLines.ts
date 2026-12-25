import { SUBJECTS } from './subjects'
import { kidLabel, sentence } from './core/teach'
import { itemGrade } from './ixl/placement'
import { mathWords, sentences } from './ui/clips'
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

/** "427 minus 193" has thousands of versions. A level with more sentences than this isn't worth recording. */
const TOO_MANY = 150

/**
 * Everything the questions and "Something new!" cards say out loud: the to-do list for `pnpm voices`.
 * The most useful lines come first (up to 2nd grade before 3rd, reading before the rest, questions before cards).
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
          add(cards, `The answer is ${q.answer}.`)
        }
        const order = (grade < 3 ? 0 : 10) + (subject.id === 'reading' ? 0 : 1)
        if (questions.size <= TOO_MANY || subject.id === 'reading') batches.push({ order, lines: questions })
        if (cards.size <= TOO_MANY) batches.push({ order: order + 5, lines: cards })
      }
    }
  }
  batches.sort((a, b) => a.order - b.order)
  return [...new Set(batches.flatMap((b) => [...b.lines]))]
}
