# Firebase Authentication Fixes for iOS

## Issues Diagnosed and Fixed

### 1. ✅ Missing Shim File for Web Builds
**Problem:** The `vite.config.ts` referenced a shim file (`src/shims/capacitor-firebase-authentication.ts`) that didn't exist, which could cause build errors.

**Fix:** Created the missing shim file that provides a no-op implementation for web builds, since the Capacitor Firebase Authentication plugin only works in native environments.

**File:** `src/shims/capacitor-firebase-authentication.ts`

---

### 2. ✅ Incorrect Credential Handling for Google Sign-In
**Problem:** The authentication service was only using `idToken` when creating Google credentials, but didn't handle `accessToken` when available. This could cause authentication failures.

**Fix:** Updated `signInWithGoogle()` to use both `idToken` and `accessToken` when available, with fallback to just `idToken` if `accessToken` is not provided.

**File:** `src/services/auth.service.ts` (lines 6-38)

**Changes:**
- Now extracts both `idToken` and `accessToken` from the plugin result
- Uses `GoogleAuthProvider.credential(idToken, accessToken)` when both are available
- Falls back to `GoogleAuthProvider.credential(idToken)` if only idToken is available
- Added better error logging with stack traces

---

### 3. ✅ Improved Apple Sign-In Credential Handling
**Problem:** The Apple sign-in was correctly using both `idToken` and `nonce`, but error handling could be improved.

**Fix:** Enhanced error handling and logging for Apple sign-in, ensuring proper credential creation.

**File:** `src/services/auth.service.ts` (lines 40-71)

**Changes:**
- Better error messages
- Improved logging with stack traces
- Proper handling of optional `nonce` parameter

---

### 4. ✅ Firebase Initialization Timing
**Problem:** Firebase was being initialized in `didFinishLaunchingWithOptions`, which might be too late. Some Capacitor plugins might try to use Firebase before it's fully initialized.

**Fix:** Moved Firebase initialization to `willFinishLaunchingWithOptions` to ensure it's ready before Capacitor and its plugins load.

**File:** `ios/App/App/AppDelegate.swift`

**Changes:**
- Added `import FirebaseAuth` for completeness
- Moved `FirebaseApp.configure()` to `willFinishLaunchingWithOptions`
- Added logging to track initialization
- Removed duplicate initialization from `didFinishLaunchingWithOptions`

---

### 5. ✅ Verified Configuration Files
**Status:** All configuration files are correctly set up:

- ✅ **GoogleService-Info.plist**: Present and correctly configured
  - Bundle ID: `com.clarifyit.app`
  - Project ID: `clarifyit-v2-58478039-f00ab`
  - iOS App ID: `1:206057242321:ios:58cd5ebd2e605839a18ff0`
  - REVERSED_CLIENT_ID: `com.googleusercontent.apps.206057242321-2l26osj84mi1idqoe7n13d5j5t981hps`

- ✅ **Info.plist**: URL scheme correctly configured
  - CFBundleURLSchemes includes the REVERSED_CLIENT_ID from GoogleService-Info.plist

- ✅ **AppDebug.entitlements**: Apple Sign In enabled
  - `com.apple.developer.applesignin` is set to `Default`

- ✅ **Podfile**: Firebase dependencies correctly installed
  - `CapacitorFirebaseAuthentication` is included
  - FirebaseAuth and FirebaseCore are properly linked

- ✅ **capacitor.config.ts**: Plugin configuration is correct
  - Providers include `apple.com` and `google.com`

---

## Testing Steps

1. **Clean Build:**
   ```bash
   cd ios/App
   pod install
   ```
   Then in Xcode: Product → Clean Build Folder (Shift+Cmd+K)

2. **Rebuild the App:**
   - Build and run the app in Xcode
   - Check the console logs for "Firebase initialized" message

3. **Test Google Sign-In:**
   - Tap "Continue with Google" button
   - Check Xcode console for any errors
   - Look for `[AUTH_SUCCESS][google]` or `[AUTH_PLUGIN_ERROR][google]` logs

4. **Test Apple Sign-In:**
   - Tap "Continue with Apple" button
   - Check Xcode console for any errors
   - Look for `[AUTH_SUCCESS][apple]` or `[AUTH_PLUGIN_ERROR][apple]` logs

---

## Common Issues and Solutions

### Issue: "Google sign-in failed: missing idToken"
**Possible Causes:**
1. Firebase not initialized properly
2. GoogleService-Info.plist not found or incorrect
3. URL scheme mismatch

**Solutions:**
- Verify Firebase is initialized (check console logs)
- Ensure GoogleService-Info.plist is in the Xcode project and added to the target
- Verify Info.plist has the correct REVERSED_CLIENT_ID in CFBundleURLSchemes

### Issue: "FirebaseAuthentication is only available in native environments"
**Cause:** This error appears when the shim is being used instead of the real plugin.

**Solution:** This is expected in web builds. If you see this in iOS, check that:
- The app is running in a native build (not web)
- `Capacitor.isNativePlatform()` returns `true`

### Issue: Authentication popup doesn't appear
**Possible Causes:**
1. Firebase not initialized
2. URL scheme not configured
3. Google/Apple Sign-In not enabled in Firebase Console

**Solutions:**
- Check Firebase initialization logs
- Verify URL schemes in Info.plist
- In Firebase Console → Authentication → Sign-in method, ensure:
  - Google is enabled
  - Apple is enabled
  - Email/Password is enabled (if using)

---

## Additional Configuration Needed

### Firebase Console Setup
Ensure the following are configured in Firebase Console:

1. **Authentication → Sign-in method:**
   - ✅ Google: Enabled
   - ✅ Apple: Enabled  
   - ✅ Email/Password: Enabled

2. **Project Settings → Your apps:**
   - iOS app with bundle ID: `com.clarifyit.app`
   - Web app (for web version)

3. **OAuth redirect URIs:**
   - For Google: `com.googleusercontent.apps.206057242321-2l26osj84mi1idqoe7n13d5j5t981hps:/`
   - For Apple: Configured via entitlements

### Xcode Project Settings
1. **Signing & Capabilities:**
   - Ensure "Sign in with Apple" capability is added
   - Bundle Identifier: `com.clarifyit.app`

2. **Build Settings:**
   - Verify `GoogleService-Info.plist` is included in the target's "Copy Bundle Resources"

---

## Next Steps for Android

When setting up Android:

1. Download `google-services.json` from Firebase Console
2. Place it in `android/app/`
3. Ensure the Android app is registered in Firebase Console with package name matching your Android app
4. The same authentication service code should work for Android as well

---

## Summary

All critical issues have been fixed:
- ✅ Missing shim file created
- ✅ Credential handling improved for both Google and Apple
- ✅ Firebase initialization moved to earlier lifecycle method
- ✅ All configuration files verified

The app should now be able to authenticate users via Google and Apple Sign-In on iOS. If issues persist, check the Xcode console logs for detailed error messages that will help identify the specific problem.

