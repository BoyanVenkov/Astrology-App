import { Geolocation } from '@capacitor/geolocation'
import type { GeoPoint } from '../types/resonance'

/**
 * The user's current position — used for the "sky above you now" chart, local
 * sunrise/sunset, and to make the daily reading reflect where they actually
 * are rather than where they were born. `@capacitor/geolocation` uses the
 * browser Geolocation API on web and the native one on device.
 */
export async function requestCurrentLocation(): Promise<GeoPoint | null> {
  try {
    // Approximate location only (the manifest declares just COARSE).
    // requestPermissions isn't implemented on web — getCurrentPosition prompts.
    await Geolocation.requestPermissions({ permissions: ['coarseLocation'] }).catch(
      () => undefined,
    )
    let pos
    try {
      // Fast, battery-friendly fix from Wi-Fi / mobile network.
      pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: false,
        timeout: 12_000,
        maximumAge: 5 * 60_000,
      })
    } catch (e) {
      // No network location (e.g. Google Location Accuracy is off): one GPS
      // try. With only COARSE granted, Android still rounds the result to
      // ~2 km, so this never asks for precise location. Skip it when the
      // permission was refused, so the prompt doesn't pop up a second time.
      if ((await locationPermissionState()) !== 'granted') throw e
      pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 15_000,
        maximumAge: 5 * 60_000,
      })
    }
    return {
      lat: pos.coords.latitude,
      lon: pos.coords.longitude,
      label: 'Current location',
      at: new Date().toISOString(),
    }
  } catch {
    return null
  }
}

export async function locationPermissionState(): Promise<
  'granted' | 'denied' | 'prompt' | 'unknown'
> {
  try {
    const res = await Geolocation.checkPermissions()
    // `location` also covers FINE, which the app no longer declares, so it
    // would never read "granted"; the coarse alias is the one that matters.
    return (res.coarseLocation ?? res.location) as 'granted' | 'denied' | 'prompt'
  } catch {
    return 'unknown'
  }
}

/** True while a stored fix is still worth trusting for astrology (a day). */
export const locationIsFresh = (point: GeoPoint | null): boolean => {
  if (!point) return false
  return Date.now() - new Date(point.at).getTime() < 24 * 60 * 60_000
}
