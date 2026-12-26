import { expect, it } from 'vitest'
import clipList from './clipList.json'
import { clipName, clipsFor, sentencePieces, shortHash } from './clips'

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

it('cuts a sentence with numbers into pieces we can join', () => {
  expect(sentencePieces('427 minus 193')).toEqual(['427,', 'minus,', '193.'])
  expect(sentencePieces('58 plus 36 equals what number?')).toEqual(['58,', 'plus,', '36,', 'equals what number?'])
  expect(sentencePieces('What is 10 less than 238?')).toEqual(['What is,', '10,', 'less than,', '238.'])
  expect(sentencePieces('Round 4,273 to the nearest hundred.')).toEqual(['Round,', '4 thousand,', '273,', 'to the nearest hundred.'])
  expect(sentencePieces('5,000 plus 40')).toEqual(['5 thousand,', 'plus,', '40.'])
  expect(sentencePieces('It starts at 3:15 and costs $5.')).toEqual(['It starts at,', '3:15,', 'and costs,', '$5.'])
  expect(sentencePieces('Which 2-digit number is 45?')).toEqual(['Which 2-digit number is,', '45.'])
  expect(sentencePieces('Which is least?')).toEqual(['Which is least?']) // no numbers: still one piece
})
