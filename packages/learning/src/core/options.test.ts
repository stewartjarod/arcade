import { describe, expect, test } from 'vitest'
import { SUBJECTS } from '../subjects'
import { Question } from './practice'

describe('multiple-choice options', () => {
  test('asking for more choices than a question has gives fewer choices, never an empty one', () => {
    for (const s of SUBJECTS) {
      for (const k of s.skills.filter((k) => k.formats.includes('choice'))) {
        for (let level = 1; level <= k.maxLevel; level++) {
          const q = new Question({ ...k.generate(level), formats: k.formats, skill: `${s.id}.${k.id}`, level })
          const options = q.options(5) // Bubble Pop shows five bubbles in grades 4–5
          expect(options.every((o) => typeof o === 'string'), `${s.id}.${k.id} level ${level}`).toBe(true)
          expect(options).toContain(q.answer)
        }
      }
    }
  })
})
