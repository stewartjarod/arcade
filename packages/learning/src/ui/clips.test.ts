import { expect, it } from 'vitest'
import clipList from './clipList.json'
import { clipName, clipsFor, shortHash } from './clips'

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
