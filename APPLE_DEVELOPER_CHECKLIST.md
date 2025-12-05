# Apple Developer Console Configuration Checklist

## 🔍 Critical Checks for Sign in with Apple

### 1. App ID Configuration

**Location:** [Apple Developer Console → Certificates, Identifiers & Profiles → Identifiers → App IDs](https://developer.apple.com/account/resources/identifiers/list/appId)

**Find:** `com.clarifyit.app` (or your App ID)

**Verify:**
- ✅ **"Sign In with Apple"** capability is **ENABLED**
- ✅ **"Associated Domains"** capability is **ENABLED**
- ✅ **Team ID** matches: `HLS84XA75Y`

**If not enabled:**
1. Click on your App ID
2. Edit the capabilities
3. Enable "Sign In with Apple" and "Associated Domains"
4. Save
5. **Regenerate your provisioning profile** (Xcode should do this automatically if "Automatically manage signing" is enabled)

---

### 2. Services ID Configuration (CRITICAL)

**Location:** [Apple Developer Console → Certificates, Identifiers & Profiles → Identifiers → Services IDs](https://developer.apple.com/account/resources/identifiers/list/serviceId)

**Find:** `com.clarifyit.app.signin` (or your Services ID)

**Verify:**

#### A. Primary App ID
- Should be: `com.clarifyit.app` (or your main App ID)
- Team ID: `HLS84XA75Y`

#### B. Website URLs - Domains and Subdomains
Must include:
- ✅ `clarifyit-v2-58478039-f00ab.firebaseapp.com`
- ✅ `clarifyit-v2-58478039-f00ab.web.app`
- ✅ `clarifyit.app` (if using custom domain)

#### C. Website URLs - Return URLs (MOST CRITICAL)
**This is likely where the problem is!**

Must include **EXACTLY**:
```
https://clarifyit-v2-58478039-f00ab.firebaseapp.com/__/auth/handler
```

**Common mistakes:**
- ❌ Missing the `/__/auth/handler` path
- ❌ Using single underscore `_` instead of double `__`
- ❌ Missing `https://` protocol
- ❌ Extra trailing slash
- ❌ Wrong domain

**Correct format:**
- ✅ `https://clarifyit-v2-58478039-f00ab.firebaseapp.com/__/auth/handler`
- ❌ `https://clarifyit-v2-58478039-f00ab.firebaseapp.com` (missing path)
- ❌ `https://clarifyit-v2-58478039-f00ab.firebaseapp.com/_/auth/handler` (single underscore)
- ❌ `clarifyit-v2-58478039-f00ab.firebaseapp.com/__/auth/handler` (missing https://)

---

### 3. Key Configuration (for Apple Sign-In)

**Location:** [Apple Developer Console → Certificates, Identifiers & Profiles → Keys](https://developer.apple.com/account/resources/authkeys/list)

**Find:** Key with ID `7MXS5PL58M`

**Verify:**
- ✅ "Sign In with Apple" is enabled
- ✅ Key is active (not revoked)
- ✅ Team ID matches: `HLS84XA75Y`

**In Firebase Console, verify:**
- ✅ Key ID: `7MXS5PL58M` matches
- ✅ Team ID: `HLS84XA75Y` matches
- ✅ Private key is uploaded correctly

---

### 4. Provisioning Profile

**Location:** [Apple Developer Console → Certificates, Identifiers & Profiles → Profiles](https://developer.apple.com/account/resources/profiles/list)

**For Development:**
- Find your Development provisioning profile
- Verify it includes:
  - ✅ App ID: `com.clarifyit.app`
  - ✅ "Sign In with Apple" entitlement
  - ✅ "Associated Domains" entitlement

**If entitlements are missing:**
1. Delete the old provisioning profile
2. Let Xcode regenerate it automatically, OR
3. Create a new one with the correct entitlements

---

## 🚨 Most Common Issues

### Issue 1: Return URL Missing or Incorrect
**Symptom:** "Failed to resolve host network app id to config" error

**Fix:**
1. Go to Services ID configuration
2. Check Return URLs
3. Ensure it includes: `https://clarifyit-v2-58478039-f00ab.firebaseapp.com/__/auth/handler`
4. Use **double underscore** `__` (not single `_`)

### Issue 2: Associated Domains Not Enabled in App ID
**Symptom:** Universal Links don't work

**Fix:**
1. Go to App ID configuration
2. Enable "Associated Domains" capability
3. Regenerate provisioning profile

### Issue 3: Services ID Not Linked to App ID
**Symptom:** Apple Sign-In fails

**Fix:**
1. In Services ID configuration
2. Ensure "Primary App ID" is set to `com.clarifyit.app`
3. Save changes

### Issue 4: Wrong Team ID
**Symptom:** Signing errors

**Fix:**
- Verify Team ID `HLS84XA75Y` is consistent across:
  - App ID
  - Services ID
  - Key
  - Xcode project settings

---

## ✅ Step-by-Step Fix

### Step 1: Verify App ID
1. Go to [App IDs](https://developer.apple.com/account/resources/identifiers/list/appId)
2. Find `com.clarifyit.app`
3. Click "Edit"
4. Ensure:
   - ✅ Sign In with Apple: **Enabled**
   - ✅ Associated Domains: **Enabled**
5. Save

### Step 2: Fix Services ID Return URL
1. Go to [Services IDs](https://developer.apple.com/account/resources/identifiers/list/serviceId)
2. Find `com.clarifyit.app.signin`
3. Click "Edit"
4. Scroll to "Website URLs"
5. Under "Return URLs", check if you have:
   ```
   https://clarifyit-v2-58478039-f00ab.firebaseapp.com/__/auth/handler
   ```
6. **If missing or incorrect:**
   - Remove incorrect URLs
   - Click "+" to add new Return URL
   - Enter: `https://clarifyit-v2-58478039-f00ab.firebaseapp.com/__/auth/handler`
   - **Important:** Use double underscore `__`
7. Under "Domains and Subdomains", ensure you have:
   - `clarifyit-v2-58478039-f00ab.firebaseapp.com`
   - `clarifyit-v2-58478039-f00ab.web.app`
   - `clarifyit.app` (if using)
8. Click "Continue"
9. Click "Save"

### Step 3: Regenerate Provisioning Profile
1. In Xcode → Signing & Capabilities
2. If "Automatically manage signing" is enabled, Xcode will regenerate automatically
3. If not, go to [Profiles](https://developer.apple.com/account/resources/profiles/list)
4. Delete old Development profile
5. Create new one with correct entitlements

### Step 4: Clean and Rebuild
1. Delete app from device/simulator
2. In Xcode: Product → Clean Build Folder
3. Rebuild and run

---

## 🔍 Verification Checklist

After making changes, verify:

- [ ] App ID has "Sign In with Apple" enabled
- [ ] App ID has "Associated Domains" enabled
- [ ] Services ID has correct Return URL: `https://clarifyit-v2-58478039-f00ab.firebaseapp.com/__/auth/handler`
- [ ] Services ID has correct domains listed
- [ ] Services ID Primary App ID is `com.clarifyit.app`
- [ ] Key ID `7MXS5PL58M` is active
- [ ] Team ID `HLS84XA75Y` is consistent everywhere
- [ ] Provisioning profile includes both entitlements
- [ ] Xcode project uses correct bundle ID: `com.clarifyit.app`

---

## 📞 Still Not Working?

If after fixing all of the above, authentication still fails:

1. **Wait 5-10 minutes** after making changes (Apple's servers need to sync)
2. **Delete and reinstall the app** completely
3. **Test on a physical device** (simulators can have issues)
4. **Check Xcode console** for specific error messages
5. **Verify Firebase Console** - ensure Apple Sign-In is still enabled

---

## 🎯 Most Likely Issue

Based on the error you're seeing, the **most likely problem** is:

**The Return URL in Services ID is missing or incorrect.**

Make sure it's **exactly**:
```
https://clarifyit-v2-58478039-f00ab.firebaseapp.com/__/auth/handler
```

With:
- ✅ `https://` protocol
- ✅ Double underscore `__` (not single `_`)
- ✅ Full path `/__/auth/handler`
- ✅ No trailing slash

