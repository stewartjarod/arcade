import { expect, it } from 'vitest'
import clipList from './clipList.json'
import { clipName, clipsFor, mathWords, sentencePieces, sentences, shortHash } from './clips'

const files = Object.keys(import.meta.glob('/public/voices/*.mp3', { query: '?url' })).map((p) => p.slice(p.lastIndexOf('/') + 1))

it('the list of clips matches the clips we have', () => {
  const codes = files.map((f) => f.slice(f.lastIndexOf('-') + 1, -'.mp3'.length)).sort()
  expect(clipList.split(' ')).toEqual(codes)
})

it('finds a clip for each sentence, and none when a sentence was never recorded', () => {
  expect(files).toContain(clipName('Nice try!'))
  expect(clipList.split(' ')).toContain(shortHash('Nice try!'))
  expect(clipsFor('Nice try!')).toEqual([`/voices/${clipName('Nice try!')}`])
  expect(clipsFor('Nice try! Nobody ever recorded this one.')).toBeNull()
})

it("a missing full stop doesn't stop us finding the clip", () => {
  expect(clipsFor('16 minus 4.')).not.toBeNull()
  expect(clipsFor('16 minus 4')).toEqual(clipsFor('16 minus 4.'))
})

it('cuts a sentence with numbers into pieces we can join', () => {
  expect(sentencePieces('427 minus 193')).toEqual(['427,', 'minus,', '193.'])
  expect(sentencePieces('58 plus 36 equals what number?')).toEqual(['58,', 'plus,', '36,', 'equals what number?'])
  expect(sentencePieces('What is 10 less than 238?')).toEqual(['What is,', '10,', 'less than,', '238.'])
  expect(sentencePieces('Round 4,273 to the nearest hundred.')).toEqual(['Round,', '4 thousand,', '273,', 'to the nearest hundred.'])
  expect(sentencePieces('5,000 plus 40')).toEqual(['5 thousand,', 'plus,', '40.'])
  expect(sentencePieces('It starts at 3:15 and ends at 4:20.')).toEqual(['It starts at,', '3:15,', 'and ends at,', '4:20.'])
  expect(sentencePieces('Which 2-digit number is 45?')).toEqual(['Which 2-digit number is,', '45.'])
  expect(sentencePieces('Which is least?')).toEqual(['Which is least?']) // no numbers: still one piece
})

it('spells out money, fractions and times, which voices read wrong', () => {
  expect(mathWords('Sam has $12.')).toBe('Sam has 12 dollars.')
  expect(mathWords('$1 or $1,204')).toBe('1 dollar or 1,204 dollars')
  expect(mathWords('It costs $3.50.')).toBe('It costs 3 dollars and 50 cents.')
  expect(mathWords('$0.05')).toBe('5 cents')
  expect(mathWords('Which is more, 1/2 or 3/4?')).toBe('Which is more, 1 half or 3 fourths?')
  expect(mathWords('From 3:00 to 4:05, not 4:15')).toBe("From 3 o'clock to 4 oh 5, not 4:15")
  expect(mathWords('$1.5')).toBe('1 dollar and 50 cents')
  expect(mathWords('2 1/4 cups')).toBe('2 and 1 fourth cups')
  expect(mathWords('5/16')).toBe('5 over 16')
})

it('gives every picture its own clip', () => {
  expect(shortHash('The answer is 🔵.')).not.toBe(shortHash('The answer is 🔺.'))
})

it('keeps a decimal in one sentence', () => {
  expect(sentences('It is 3.5 cm. How long is it?')).toEqual(['It is 3.5 cm.', 'How long is it?'])
})
