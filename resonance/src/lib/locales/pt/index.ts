import type { MessageKey } from '../en'
import { chrome } from './chrome'
import { astro } from './astro'
import { mantra } from './mantra'
import { practice } from './practice'
import { meditation } from './meditation'
import { crystals } from './crystals'
import { reading } from './reading'
import { deepReading } from './deepReading'
import { tarot } from './tarot'
import { spreadReading } from './spreadReading'
import { runes } from './runes'
import { rewards } from './rewards'
import { screens } from './screens'
import { oracle } from './oracle'
import { yoga } from './yoga'
import { path } from './path'
import { collect } from './collect'
import { more } from './more'

/**
 * Português (Brasil). Every module is a complete `Record<…Key, string>`, so a
 * missing translation is a compile error. `{name}` placeholders are filled by
 * `translate()` in `lib/i18n`.
 */
export const pt: Partial<Record<MessageKey, string>> = {
  ...chrome,
  ...astro,
  ...mantra,
  ...practice,
  ...meditation,
  ...crystals,
  ...reading,
  ...deepReading,
  ...tarot,
  ...spreadReading,
  ...runes,
  ...rewards,
  ...screens,
  ...oracle,
  ...yoga,
  ...path,
  ...collect,
  ...more,
}
