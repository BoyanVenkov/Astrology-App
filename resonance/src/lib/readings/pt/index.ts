import type { ReadingLibrary } from '../types'
import { part as sun } from './sun'
import { part as moon } from './moon'
import { part as mercury } from './mercury'
import { part as venus } from './venus'
import { part as mars } from './mars'
import { part as jupiter } from './jupiter'
import { part as saturn } from './saturn'
import { part as uranus } from './uranus'
import { part as neptune } from './neptune'
import { part as pluto } from './pluto'
export { moodLines } from './moods'

/** Every hand-written transit reading in this language (missing ones fall back to the composed reading). */
export const library: ReadingLibrary = {
  ...sun,
  ...moon,
  ...mercury,
  ...venus,
  ...mars,
  ...jupiter,
  ...saturn,
  ...uranus,
  ...neptune,
  ...pluto,
}
