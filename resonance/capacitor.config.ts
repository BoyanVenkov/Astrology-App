import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.venkovdigital.resonance',
  appName: 'Resonance',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    // The app is dark in either system theme: keep the clock and icons light, or on a phone in
    // light mode they draw dark grey on the night sky and all but vanish.
    SystemBars: {
      style: 'DARK',
    },
    LocalNotifications: {
      // Add android/app/src/main/res/drawable/ic_stat_icon.png before release.
      smallIcon: 'ic_stat_icon',
      iconColor: '#d4af37',
    },
  },
}

export default config
