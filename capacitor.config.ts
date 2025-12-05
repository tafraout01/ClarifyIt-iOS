import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.clarifyit.app',
  appName: 'ClarifyIt',
  webDir: 'dist',
  server: {
    iosScheme: 'clarifyit', // Deep link scheme for iOS
    androidScheme: 'clarifyit', // Deep link scheme for Android
  },
  plugins: {
    App: {
      // Configure deep link handling
    },
  },
}

export default config

