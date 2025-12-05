# Troubleshooting: "Failed to resolve host network app id to config" Error

## ✅ Verified Configurations

1. **AASA File:** ✅ Accessible and correct
   - URL: `https://clarifyit-v2-58478039-f00ab.firebaseapp.com/.well-known/apple-app-site-association`
   - Contains: `HLS84XA75Y.com.clarifyit.app` ✅
   - Paths configured correctly ✅

2. **Entitlements:** ✅ Correctly configured
   - `applinks:clarifyit-v2-58478039-f00ab.firebaseapp.com` ✅
   - `applinks:clarifyit.app` ✅

3. **Bundle ID:** ✅ Matches
   - Xcode: `com.clarifyit.app`
   - Firebase: `com.clarifyit.app`
   - AASA: `HLS84XA75Y.com.clarifyit.app` ✅

## 🔧 Troubleshooting Steps

The error persists, which suggests iOS might be caching the old configuration or the app needs a complete rebuild. Follow these steps **in order**:

### Step 1: Complete Clean and Rebuild

1. **In Xcode:**
   - Product → Clean Build Folder (Shift+Cmd+K)
   - Close Xcode completely

2. **Delete Derived Data:**
   ```bash
   rm -rf ~/Library/Developer/Xcode/DerivedData
   ```

3. **Delete Build Folder:**
   ```bash
   cd "/Users/lhassanelmilki/ClarifyIt v2/ClarifyIt v2main/ios/App"
   rm -rf build
   ```

4. **Reopen Xcode and rebuild**

### Step 2: Delete App from Simulator/Device

**If using Simulator:**
1. Long press the app icon
2. Delete the app completely
3. Restart the simulator

**If using Physical Device:**
1. Delete the app from the device
2. Restart the device (optional but recommended)

### Step 3: Verify Entitlements in Xcode

1. Open Xcode
2. Select your project in the navigator
3. Select the "App" target
4. Go to "Signing & Capabilities" tab
5. Verify:
   - ✅ "Sign in with Apple" capability is present
   - ✅ "Associated Domains" capability is present
   - ✅ Under Associated Domains, you see:
     - `applinks:clarifyit-v2-58478039-f00ab.firebaseapp.com`
     - `applinks:clarifyit.app`

**If you see the domains WITHOUT the `applinks:` prefix in Xcode UI:**
- Click the "+" button
- Add: `applinks:clarifyit-v2-58478039-f00ab.firebaseapp.com`
- Remove the old entry without prefix
- Repeat for `clarifyit.app`

### Step 4: Reinstall Pods

```bash
cd "/Users/lhassanelmilki/ClarifyIt v2/ClarifyIt v2main/ios/App"
pod deintegrate
pod install
```

### Step 5: Build and Run Fresh

1. In Xcode: Product → Clean Build Folder
2. Build and Run (Cmd+R)
3. **On first launch, try authentication immediately** (before iOS caches anything)

### Step 6: Check Console for Detailed Errors

When you try to sign in, look for:
- `[AUTH]` prefixed logs (our enhanced logging)
- Any Firebase-related errors
- Any WebKit/network errors

## 🔍 Additional Checks

### Check if the Error Happens During Sign-In

The error might be appearing at app launch but not actually affecting authentication. Try:

1. Launch the app
2. Wait for it to fully load
3. Click "Sign in with Google" or "Sign in with Apple"
4. Check if authentication actually works despite the error message

**If authentication works despite the error:**
- The error might be a benign warning
- You can monitor it but it's not blocking functionality

**If authentication fails:**
- The error is blocking the flow
- Continue with troubleshooting steps above

### Verify Apple Developer Account

1. Go to [Apple Developer Console](https://developer.apple.com/account/resources/identifiers/list/appId)
2. Find your App ID: `com.clarifyit.app`
3. Verify:
   - ✅ "Sign In with Apple" capability is enabled
   - ✅ "Associated Domains" capability is enabled
4. If not enabled, enable them and regenerate your provisioning profile

### Check Provisioning Profile

1. In Xcode → Signing & Capabilities
2. Check if "Automatically manage signing" is enabled
3. If not, ensure your provisioning profile includes:
   - Associated Domains entitlement
   - Sign in with Apple entitlement

## 🐛 If Error Persists

If after all these steps the error still appears:

1. **Try on a physical device** (simulators sometimes have network/caching issues)
2. **Check iOS version** - ensure you're testing on iOS 14.0+ (your deployment target)
3. **Verify network connectivity** - the error mentions network, ensure device has internet
4. **Check Firebase Console** - verify all authentication methods are still enabled

## 📝 Expected Behavior After Fix

After following these steps, you should:
- ✅ Not see the "Failed to resolve host network app id" error
- ✅ Be able to sign in with Google
- ✅ Be able to sign in with Apple
- ✅ See `[AUTH_SUCCESS]` logs in console

## 🆘 Still Not Working?

If authentication still fails after these steps, please provide:
1. Full Xcode console output when trying to sign in
2. Screenshot of Xcode → Signing & Capabilities → Associated Domains
3. Whether you're testing on simulator or physical device
4. iOS version of the device/simulator

