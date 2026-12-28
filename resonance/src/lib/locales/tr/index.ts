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
 * Türkçe. Her modül eksiksiz bir `Record<…Key, string>` olduğundan, eksik bir
 * çeviri derleme hatası verir. `{name}` yer tutucuları `lib/i18n` içindeki
 * `translate()` tarafından doldurulur.
 */
export const tr: Partial<Record<MessageKey, string>> = {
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
