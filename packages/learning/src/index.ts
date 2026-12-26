/**
 * @arcade/learning — i+1 practice in every subject, saved on each player's profile.
 *
 * In a game, the easy way:      await challenge({ title: 'Bonus!' })
 * Your own way of asking:       startPractice() → practice.moment() → moment.ask() → moment.check()
 * Adding a subject:             write a Subject (subjects/) and list it in subjects/index.ts
 */

// Core: what's the same for every subject.
export type { Format, Item, ItemSpec, Prompt, Skill, Subject, Teach } from './core/types'
export { learner, peekLearner, Learner, MAX_MOMENT_DROP, type Fact, type LegacyMath } from './core/learner'
export { pickItem, canPick, type PickOptions } from './core/scheduler'
export { lessonFor } from './core/teach'
export { LOOK_FIRST, RE_PICK, SLOW_DOWN_WAITS } from './core/smash'
export { startPractice, Practice, Moment, Question, normalize, type PracticeOptions } from './core/practice'
export { skillSummary, subjectSummary, subjectDepth, subjectGrowth, ixlGradeFor, ixlReport, practiceGrade, playStyleFor, smartScore, gradeName, type SkillInfo, type SubjectInfo, type ReportSkill, type ReportSubject, type Smart, type ScoreBand, type PlayStyle } from './core/summary'
export { ixlRef, IXL_LEVELS, type IxlRef } from './ixl/map'
export { ixlScore, scoreLabel, startLevel, itemGrade, POINTS_PER_GRADE } from './ixl/placement'

// Subjects.
export { SUBJECTS, findSkill, findSubject } from './subjects'
export { PLANETS, PLANET_CARDS, PLANET_MNEMONIC, SPACE_ANSWERS, SPACE_QUESTIONS, type PlanetCard } from './subjects/space'

// Ready-made UI.
export { challenge, mathChallenge, type ChallengeOptions, type ChallengeResult } from './ui/challenge'
export { numberPad, type NumberPad } from './ui/numberPad'
export { choicePad, type ChoicePad } from './ui/choicePad'
export { teachCard, type TeachCardOptions } from './ui/teachCard'
export { letterPad, type LetterPad } from './ui/letterPad'
export { renderPrompt, problemHTML, escapeHTML, spokenText, isWideSvg, emojiRem, emojiHTML } from './ui/prompt'
export { speak, canSpeak } from './ui/speak'
export { slowDown } from './ui/slowDown'
export { learningLines, listenOnlyLines } from './voiceLines'
export { sentences, sentencePieces, clipName, shortHash, mathWords } from './ui/clips'
