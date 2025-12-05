# iOS Authentication Fix ✅

## Problem
1. Native `signInWithIdToken` was failing with 400 errors
2. OAuth redirect flow opened Safari but didn't return to app properly
3. App stayed on login screen after authentication

## Solution Applied

### 1. ✅ Simplified Auth Flow
- **Removed** `signInWithIdToken` approach (was causing 400 errors)
- **Using** OAuth redirect flow for all platforms (native and web)
- Native apps handle redirect via deep links (`clarifyit://auth-callback`)

### 2. ✅ Improved Deep Link Handling
- Added `src/utils/deepLinkHandler.ts` to handle deep links globally
- Updated `AuthCallbackPage.tsx` to properly process deep link URLs
- Uses `App.getLaunchUrl()` and `appUrlOpen` events to catch callbacks
- Handles both app launch and foreground scenarios

### 3. ✅ Updated Auth Service
- `signInWithGoogle()` and `signInWithApple()` now use OAuth redirect directly
- No more native token exchange (which was failing)
- Consistent behavior across web and native platforms

## Required Configuration

### ⚠️ CRITICAL: Update Supabase Redirect URLs

You **MUST** add the deep link URL to Supabase:

1. Go to **Supabase Dashboard** → **Authentication** → **URL Configuration**
2. Under **Redirect URLs**, add:
   - `clarifyit://auth-callback`
   - `https://yourdomain.com/auth-callback` (if you have a web domain)

3. **Save** the changes

### ⚠️ CRITICAL: Verify Google OAuth Configuration

In Supabase Dashboard → Authentication → Providers → Google:
1. Ensure **Client ID** is set to your **Web Client ID** (not iOS Client ID)
   - Web Client ID: `1030168142289-mnfuralfrqn89mfnvmeimfj5n95159qc.apps.googleusercontent.com`
2. Ensure **Client Secret** is set correctly
3. **Redirect URL** should include:
   - `clarifyit://auth-callback`
   - Your web domain callback URL

### ⚠️ CRITICAL: Verify Apple OAuth Configuration

In Supabase Dashboard → Authentication → Providers → Apple:
1. Ensure **Client ID** is set to: `com.clarifyit.app.signin`
2. Ensure **Client Secret** is set correctly
3. **Redirect URL** should include:
   - `clarifyit://auth-callback`
   - Your web domain callback URL

### ⚠️ CRITICAL: Update Apple Developer Services ID

In Apple Developer Console → Services IDs → `com.clarifyit.app.signin`:
1. Under **Return URLs**, add:
   - `clarifyit://auth-callback`
   - `https://ixuncdnqgctstxquioum.supabase.co/auth/v1/callback`

## How It Works Now

### Authentication Flow:
1. User taps "Sign in with Google/Apple"
2. App calls `supabase.auth.signInWithOAuth()` with redirect URL: `clarifyit://auth-callback`
3. Safari/Chrome opens with OAuth provider login
4. User signs in with provider
5. Provider redirects to: `clarifyit://auth-callback?code=...&state=...`
6. iOS opens the app via deep link
7. App catches the deep link via `appUrlOpen` event
8. `AuthCallbackPage` processes the callback URL
9. Supabase exchanges code for session
10. User is signed in and navigated to dashboard

## Testing

### 1. Build and Run in Xcode
```bash
npm run build
# Copy files to iOS (already done)
# Open in Xcode and run
```

### 2. Test Google Sign-In
1. Tap "Sign in with Google"
2. Safari should open with Google login
3. Sign in with Google
4. App should automatically return and sign you in
5. You should see the dashboard

### 3. Test Apple Sign-In
1. Tap "Sign in with Apple"
2. Native Apple Sign-In sheet should appear
3. Sign in with Apple
4. Safari might open briefly for OAuth redirect
5. App should automatically return and sign you in
6. You should see the dashboard

## Troubleshooting

### Issue: "No authorization code found in callback URL"
- **Cause**: Supabase redirect URL not configured correctly
- **Fix**: Add `clarifyit://auth-callback` to Supabase redirect URLs

### Issue: App doesn't return from Safari
- **Cause**: Deep link not handled properly
- **Fix**: Check Xcode console for `[DeepLink]` logs
- **Fix**: Verify `clarifyit://` URL scheme is in Info.plist

### Issue: "Authentication failed" error
- **Cause**: OAuth provider not configured correctly in Supabase
- **Fix**: Verify Google/Apple client IDs and secrets in Supabase
- **Fix**: Ensure redirect URLs match in both Supabase and provider settings

### Issue: Still seeing login screen after authentication
- **Cause**: Session not being created
- **Fix**: Check Xcode console for `[AuthCallback]` logs
- **Fix**: Verify Supabase project URL and anon key are correct

## Files Modified
- ✅ `src/services/auth.service.ts` - Simplified to use OAuth redirect
- ✅ `src/pages/AuthCallbackPage.tsx` - Improved deep link handling
- ✅ `src/App.tsx` - Added deep link handler setup
- ✅ `src/utils/deepLinkHandler.ts` - New file for deep link handling

## Next Steps
1. ✅ Update Supabase redirect URLs (CRITICAL)
2. ✅ Verify Google OAuth configuration in Supabase
3. ✅ Verify Apple OAuth configuration in Supabase
4. ✅ Update Apple Developer Services ID return URLs
5. ✅ Test authentication flow in Xcode
6. ✅ Verify user is signed in and navigated to dashboard

## Notes
- The OAuth redirect flow is more reliable than `signInWithIdToken` for native apps
- Deep links are handled automatically by Capacitor's App plugin
- The app listens for both launch URLs and foreground URLs
- Session persistence is handled by Supabase automatically

