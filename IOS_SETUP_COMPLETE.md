# iOS Setup Complete ✅

## What Was Done

### 1. ✅ Capacitor Installation
- Installed all required Capacitor packages:
  - `@capacitor/core`, `@capacitor/cli`, `@capacitor/ios`, `@capacitor/app`
  - `@capacitor/preferences` (for storage)
  - `@capgo/capacitor-social-login` (for native OAuth)

### 2. ✅ Configuration Files Created
- **`capacitor.config.ts`**: Configured with `clarifyit://` deep link scheme
- **`src/lib/native-auth-config.ts`**: OAuth configuration for Google and Apple

### 3. ✅ Code Updates
- **`src/services/auth.service.ts`**: Updated with native OAuth support
  - Native Google/Apple sign-in using `@capgo/capacitor-social-login`
  - Falls back to OAuth redirect if native fails
  - Uses `clarifyit://auth-callback` for native deep links
- **`src/lib/supabase.ts`**: Updated for Capacitor platform detection
- **`src/pages/AuthCallbackPage.tsx`**: Updated to handle deep links

### 4. ✅ iOS Project Setup
- Copied iOS configuration files from old project:
  - `Info.plist` (with `clarifyit://` URL scheme)
  - `AppDebug.entitlements` (Apple Sign In + Associated Domains)
  - `Podfile` (Capacitor pods)
  - `AppDelegate.swift` (URL handling)
- Installed CocoaPods dependencies
- Built web assets and copied to iOS project

## Next Steps

### 1. Update Supabase Redirect URLs
In your Supabase Dashboard → Authentication → URL Configuration, add:
- **Web**: `https://yourdomain.com/auth-callback` (your web domain)
- **iOS**: `clarifyit://auth-callback`
- **Android**: `clarifyit://auth-callback`

### 2. Update Apple Developer Services ID
In Apple Developer Console → Services IDs → `com.clarifyit.app.signin`:
- Add Return URL: `clarifyit://auth-callback`
- Ensure Associated Domains include: `applinks:ixuncdnqgctstxquioum.supabase.co`

### 3. Open in Xcode
```bash
npm run cap:open
```

Or manually:
```bash
open ios/App/App.xcworkspace
```

### 4. Configure Xcode Project
1. **Signing & Capabilities**:
   - Select your Team
   - Ensure Bundle Identifier: `com.clarifyit.app`
   - Verify "Sign in with Apple" capability
   - Verify "Associated Domains" with:
     - `applinks:clarifyit.app`
     - `applinks:ixuncdnqgctstxquioum.supabase.co`

2. **Build Settings**:
   - Deployment Target: iOS 15.0 (matches Podfile)

### 5. Test Authentication
1. Build and run in Xcode (Cmd+R)
2. Test Google Sign-In:
   - Should use native Google Sign-In on iOS
   - Should redirect back to app (not Safari)
3. Test Apple Sign-In:
   - Should use native Apple Sign-In
   - Should redirect back to app

## How It Works

### Native Authentication Flow
1. User taps "Sign in with Google/Apple"
2. App detects it's running on iOS (`Capacitor.isNativePlatform()`)
3. Initializes `@capgo/capacitor-social-login`
4. Shows native iOS sign-in UI
5. Gets ID token from provider
6. Exchanges token with Supabase using `signInWithIdToken()`
7. User is signed in without leaving the app

### Fallback OAuth Flow (if native fails)
1. Falls back to Supabase OAuth redirect
2. Opens Safari for authentication
3. Redirects to `clarifyit://auth-callback`
4. App handles deep link and exchanges code for session
5. User is signed in

## Troubleshooting

### Issue: "Failed to resolve host network app id"
- This is a simulator warning, usually harmless
- Test on a physical device for best results

### Issue: Authentication opens Safari instead of native UI
- Check that `@capgo/capacitor-social-login` is properly initialized
- Verify Google/Apple OAuth credentials in `native-auth-config.ts`
- Check Xcode console for initialization errors

### Issue: Deep link not working
- Verify `clarifyit://` is in `Info.plist` → `CFBundleURLSchemes`
- Verify `capacitor.config.json` has `iosScheme: "clarifyit"`
- Check that Supabase redirect URL includes `clarifyit://auth-callback`

### Issue: Pod install fails
- Set encoding: `export LANG=en_US.UTF-8`
- Run `pod install` from `ios/App/` directory

## Files Modified/Created

### New Files:
- `capacitor.config.ts`
- `src/lib/native-auth-config.ts`
- `ios/` (entire iOS project)

### Modified Files:
- `package.json` (added Capacitor packages and scripts)
- `src/services/auth.service.ts` (native OAuth support)
- `src/lib/supabase.ts` (Capacitor detection)
- `src/pages/AuthCallbackPage.tsx` (deep link handling)

## Scripts Added

```json
{
  "cap:sync": "npm run build && npx cap sync ios",
  "cap:open": "npx cap open ios"
}
```

## Notes

- The iOS project uses the same bundle ID (`com.clarifyit.app`) as your old project
- All Apple Developer settings (certificates, provisioning profiles) should work
- The app will use native authentication on iOS, providing a better UX
- Web version continues to work as before with OAuth redirects

