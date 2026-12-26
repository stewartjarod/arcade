// Makes the voice clips: `pnpm voices` (add --force to redo them all, e.g. after changing the voice;
// add --games to record only what the games themselves say, from each games/*/src/lines.ts,
// plus the questions you can only answer by hearing them).
// Finds every line the games say out loud, and records the ones we don't have yet with Kokoro
// (a free voice that runs on this computer), saving small mp3 files in public/voices/.
// Other flags: --index only rebuilds the list of clips; --clean deletes clips nothing says any more.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'

const root = new URL('..', import.meta.url).pathname
const outDir = join(root, 'public/voices')
const cacheDir = join(root, '.voices') // Python + voice model (~350 MB) live here; git ignores it
const VOICE = process.env.VOICE ?? 'af_bella'
const SPEED = process.env.SPEED ?? '0.9' // a little slow is kind to new readers
const force = process.argv.includes('--force')
const gamesOnly = process.argv.includes('--games')
const indexOnly = process.argv.includes('--index')
const clean = process.argv.includes('--clean')

// Kokoro lives in a python venv so it doesn't touch the rest of the machine.
const py = join(cacheDir, 'venv/bin/python')
if (!existsSync(py)) {
  console.log('Setting up Kokoro (one time)…')
  mkdirSync(cacheDir, { recursive: true })
  execFileSync('python3', ['-m', 'venv', join(cacheDir, 'venv')], { stdio: 'inherit' })
  execFileSync(py, ['-m', 'pip', 'install', '-q', 'kokoro-onnx', 'soundfile'], { stdio: 'inherit' })
}
const base = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0'
for (const file of ['kokoro-v1.0.onnx', 'voices-v1.0.bin']) {
  if (!existsSync(join(cacheDir, file))) {
    console.log(`Downloading ${file}…`)
    execFileSync('curl', ['-fL', '-o', join(cacheDir, file), `${base}/${file}`], { stdio: 'inherit' })
  }
}

// Load the game code through Vite so we can read the TypeScript lists directly.
const vite = await createServer({ root, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' })
const learning = await vite.ssrLoadModule('/packages/learning/src/index.ts')
const lines = new Set(learning.learningLines())
const gameLines = new Set()
for (const game of readdirSync(join(root, 'games'))) {
  const file = join(root, 'games', game, 'src/lines.ts')
  if (existsSync(file)) {
    const mod = await vite.ssrLoadModule(file)
    for (const line of mod.LINES) learning.sentences(learning.mathWords(line)).forEach((s) => (lines.add(s), gameLines.add(s)))
  }
}
learning.listenOnlyLines().forEach((s) => (lines.add(s), gameLines.add(s)))
await vite.close()

mkdirSync(outDir, { recursive: true })
const wanted = new Map([...lines].map((text) => [learning.clipName(text), text]))
const todo = indexOnly ? [] : [...wanted].filter(([name, text]) => (force || !existsSync(join(outDir, name))) && (!gamesOnly || gameLines.has(text)))

// Record in small batches, so if we stop halfway the finished clips are kept and the next run carries on.
const BATCH = 200
if (todo.length) console.log(`Recording ${todo.length} lines…`)
for (let start = 0; start < todo.length; start += BATCH) {
  const batch = todo.slice(start, start + BATCH)
  const tmp = mkdtempSync(join(tmpdir(), 'voices-'))
  const jobs = Object.fromEntries(batch.map(([name, text]) => [join(tmp, name + '.wav'), text]))
  execFileSync(py, [join(root, 'scripts/voices.py'), cacheDir, VOICE, SPEED], {
    input: JSON.stringify(jobs),
    stdio: ['pipe', 'inherit', 'inherit'],
    env: { ...process.env, PYTHONWARNINGS: 'ignore' },
  })
  for (const [name] of batch) {
    // Small mono mp3 — words are only a few KB.
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(tmp, name + '.wav'), '-ac', '1', '-ar', '24000', '-b:a', '48k', join(outDir, name)])
  }
  rmSync(tmp, { recursive: true })
  console.log(`${start + batch.length} of ${todo.length} done`)
}

const linesFile = join(root, 'packages/learning/audio/lines.txt')
const before = existsSync(linesFile) ? readFileSync(linesFile, 'utf8').split('\n').filter(Boolean) : []

// Clips for lines that no longer exist waste space. Only with --clean: questions are made at random,
// so a run can miss a line that's still in use, and we'd delete a good clip.
const stale = clean ? readdirSync(outDir).filter((f) => f.endsWith('.mp3') && !wanted.has(f)) : []
for (const f of stale) unlinkSync(join(outDir, f))

for (const text of before) wanted.set(learning.clipName(text), text) // keep listing clips this run didn't happen to ask for
const recorded = [...wanted].filter(([name]) => existsSync(join(outDir, name))).map(([, text]) => text)
writeFileSync(linesFile, recorded.sort().join('\n') + '\n') // what has a clip: handy to read, not used by the games
// The list the games load: one short code per clip, taken from the end of its file name.
const codes = readdirSync(outDir).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(f.lastIndexOf('-') + 1, -'.mp3'.length)).sort()
writeFileSync(join(root, 'packages/learning/src/ui/clipList.json'), JSON.stringify(codes.join(' ')) + '\n')
console.log(`${wanted.size} lines wanted, ${codes.length} clips (${todo.length} just recorded), ${stale.length} old ones removed.`)
