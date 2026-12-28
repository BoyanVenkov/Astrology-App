import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'

/**
 * A soft tap for the moments that should be felt: Light earned, a step of the
 * ritual done, a gift opened, a level reached. Silent in the browser.
 */
export function haptic(kind: 'tap' | 'success' = 'tap'): void {
  if (!Capacitor.isNativePlatform()) return
  const run =
    kind === 'success'
      ? Haptics.notification({ type: NotificationType.Success })
      : Haptics.impact({ style: ImpactStyle.Light })
  void run.catch(() => undefined)
}
