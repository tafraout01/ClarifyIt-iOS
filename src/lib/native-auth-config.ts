const DEFAULT_GOOGLE_IOS_CLIENT_ID =
  '1030168142289-7pfrou6i5vufo33j919mpu5omne3r15u.apps.googleusercontent.com'
const DEFAULT_GOOGLE_WEB_CLIENT_ID =
  '1030168142289-mnfuralfrqn89mfnvmeimfj5n95159qc.apps.googleusercontent.com'
const DEFAULT_GOOGLE_ANDROID_CLIENT_ID =
  '1030168142289-t1tn0vc3vr68a3u6h58r98haf06r76fr.apps.googleusercontent.com'

const env = import.meta.env

const GOOGLE_IOS_CLIENT_ID =
  env?.VITE_GOOGLE_IOS_CLIENT_ID ?? DEFAULT_GOOGLE_IOS_CLIENT_ID
const GOOGLE_WEB_CLIENT_ID =
  env?.VITE_GOOGLE_WEB_CLIENT_ID ??
  env?.VITE_GOOGLE_IOS_CLIENT_ID ??
  DEFAULT_GOOGLE_WEB_CLIENT_ID
const GOOGLE_ANDROID_CLIENT_ID =
  env?.VITE_GOOGLE_ANDROID_CLIENT_ID ?? DEFAULT_GOOGLE_ANDROID_CLIENT_ID

const APPLE_SERVICES_ID = env?.VITE_APPLE_SERVICES_ID ?? 'com.clarifyit.app.signin'

export const nativeAuthConfig = {
  google: {
    iOSClientId: GOOGLE_IOS_CLIENT_ID,
    iOSServerClientId: GOOGLE_WEB_CLIENT_ID,
    webClientId: GOOGLE_WEB_CLIENT_ID,
    androidClientId: GOOGLE_ANDROID_CLIENT_ID,
    mode: 'online' as const,
  },
  apple: {
    clientId: APPLE_SERVICES_ID,
    redirectUrl: '', // For iOS, use empty string to avoid redirecting out of the app
    useProperTokenExchange: false, // Disable plugin redirect, we handle token exchange manually
  },
}

export type NativeAuthConfig = typeof nativeAuthConfig

