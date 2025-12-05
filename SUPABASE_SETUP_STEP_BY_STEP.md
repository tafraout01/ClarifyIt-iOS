# Supabase Setup - Step by Step Guide

## 🎯 Part 1: Add Redirect URLs to Supabase

### Step 1: Log into Supabase Dashboard
1. Open your browser
2. Go to: **https://app.supabase.com**
3. Log in with your Supabase account
4. You should see your projects list

### Step 2: Select Your Project
1. Click on your **ClarifyIt** project (or the project name you're using)
2. Wait for the dashboard to load

### Step 3: Navigate to Authentication Settings
1. In the **left sidebar**, look for **Authentication** (usually has a lock icon 🔒)
2. Click on **Authentication**
3. You should see a menu with options like:
   - Users
   - Policies
   - Providers
   - URL Configuration ← **Click this one**

### Step 4: Add Redirect URLs
1. You should now see a page titled **"URL Configuration"**
2. Look for a section called **"Redirect URLs"** or **"Redirect URL Whitelist"**
3. You'll see a list of URLs (might be empty)
4. Click the **"Add URL"** button (usually a **+** button or **"Add new redirect URL"**)

### Step 5: Add the iOS Deep Link URL
1. In the text field that appears, type:
   ```
   clarifyit://auth-callback
   ```
2. Click **"Save"** or **"Add"**
3. The URL should now appear in the list

### Step 6: Add Web URL (if you have a domain)
1. Click **"Add URL"** again
2. Type your web domain:
   ```
   https://yourdomain.com/auth-callback
   ```
   Replace `yourdomain.com` with your actual domain (e.g., `clarifyit.app`)
3. Click **"Save"**

### Step 7: Verify Site URL
1. On the same page, look for **"Site URL"** field
2. It should be set to your production domain or:
   ```
   https://clarifyit.app
   ```
   (or your actual domain)
3. If it's incorrect, update it and click **"Save"**

### Step 8: Save All Changes
1. Make sure all changes are saved
2. You should see a confirmation message
3. Changes take effect immediately (no need to wait)

---

## 🎯 Part 2: Remove "Supabase" from OAuth Screen

### Option A: Update Google Cloud Console (Recommended)

#### Step 1: Go to Google Cloud Console
1. Open your browser
2. Go to: **https://console.cloud.google.com**
3. Log in with your Google account
4. Make sure you're in the correct project (the one with your OAuth credentials)

#### Step 2: Navigate to OAuth Consent Screen
1. In the **left sidebar**, click **"APIs & Services"**
2. Click **"OAuth consent screen"** (under Credentials section)
3. You should see your OAuth app configuration

#### Step 3: Update Application Name
1. Look for **"Application name"** field
2. It might say something like "ClarifyIt Supabase" or "Supabase"
3. Change it to just: **ClarifyIt**
4. Make sure there's no "Supabase" text

#### Step 4: Update Application Details
1. **Support email**: Set to `info@clarifyit.com` (or your support email)
2. **Application home page**: Set to `https://clarifyit.app` (or your domain)
3. **Application privacy policy link**: Set to `https://clarifyit.app/privacy`
4. **Application terms of service link**: Set to `https://clarifyit.app/terms`
5. **Authorized domains**: Add `clarifyit.app` (your domain)

#### Step 5: Save Changes
1. Scroll down and click **"Save and Continue"**
2. Complete the rest of the OAuth consent screen setup
3. If you see "App verification" section, you might need to submit for verification
4. For testing, you can add test users in the "Test users" section

### Option B: Update Supabase Site URL

#### Step 1: Go to Supabase Settings
1. In Supabase Dashboard, go to **Settings** (gear icon ⚙️ in left sidebar)
2. Click **"General"** or **"API"**

#### Step 2: Update Site URL
1. Look for **"Site URL"** or **"Reference ID"** field
2. Update it to: `https://clarifyit.app` (or your domain)
3. This might help remove "Supabase" from the OAuth screen

#### Step 3: Update Project Name
1. Look for **"Project Name"** or **"Display Name"** field
2. Make sure it says **"ClarifyIt"** (not "ClarifyIt Supabase")
3. Save changes

---

## 🎯 Part 3: Verify Google OAuth Configuration in Supabase

### Step 1: Go to Authentication Providers
1. In Supabase Dashboard, go to **Authentication** → **Providers**
2. Find **Google** in the list
3. Click on it to expand

### Step 2: Verify Google Settings
1. **Enabled**: Should be **ON** (green toggle)
2. **Client ID (for OAuth)**: Should be your **Web Client ID**:
   ```
   1030168142289-mnfuralfrqn89mfnvmeimfj5n95159qc.apps.googleusercontent.com
   ```
3. **Client Secret (for OAuth)**: Should be set correctly
4. **Authorized Client IDs**: Should include your iOS Client ID if needed

### Step 3: Save Changes
1. If you made any changes, click **"Save"**
2. Wait for confirmation

---

## 🎯 Part 4: Verify Apple OAuth Configuration

### Step 1: Go to Authentication Providers
1. In Supabase Dashboard, go to **Authentication** → **Providers**
2. Find **Apple** in the list
3. Click on it to expand

### Step 2: Verify Apple Settings
1. **Enabled**: Should be **ON** (green toggle)
2. **Services ID**: Should be `com.clarifyit.app.signin`
3. **Secret Key**: Should be set correctly
4. **Team ID**: Should be set correctly (e.g., `HLS84XA75Y`)

### Step 3: Save Changes
1. If you made any changes, click **"Save"**
2. Wait for confirmation

---

## ✅ Verification Checklist

After completing all steps, verify:

- [ ] Redirect URL `clarifyit://auth-callback` is added to Supabase
- [ ] Site URL is set to your domain (e.g., `https://clarifyit.app`)
- [ ] Google OAuth Application name is set to "ClarifyIt" (no "Supabase")
- [ ] Google OAuth is enabled in Supabase
- [ ] Apple OAuth is enabled in Supabase
- [ ] All changes are saved

---

## 🧪 Testing

### Test Google Sign-In
1. Build and run the app in Xcode
2. Tap "Sign in with Google"
3. Check the OAuth consent screen:
   - Should say: **"Choose an account to continue to: ClarifyIt"**
   - Should NOT say: "ClarifyIt Supabase"
4. Sign in with Google
5. App should return and sign you in successfully

### Test Apple Sign-In
1. Tap "Sign in with Apple"
2. Native Apple Sign-In should appear
3. Sign in with Apple
4. App should return and sign you in successfully

---

## 🔧 Troubleshooting

### Issue: "Redirect URL not allowed" error
- **Solution**: Make sure `clarifyit://auth-callback` is exactly in the Redirect URLs list
- **Check**: Go to Authentication → URL Configuration → Redirect URLs

### Issue: Still seeing "Supabase" in OAuth screen
- **Solution 1**: Update Google Cloud Console → OAuth consent screen → Application name
- **Solution 2**: Update Supabase → Settings → Site URL to your domain
- **Solution 3**: Clear browser cache and try again

### Issue: Can't find URL Configuration
- **Solution**: Make sure you're in Authentication → URL Configuration (not Providers)
- **Path**: Authentication (left sidebar) → URL Configuration (submenu)

### Issue: Changes not saving
- **Solution**: Refresh the page and try again
- **Check**: Make sure you have admin access to the project

---

## 📝 Notes

- **Redirect URLs** are case-sensitive - make sure they match exactly
- **Site URL** should be your production domain, not `localhost`
- **OAuth consent screen** changes might take a few minutes to propagate
- **Test users** can be added in Google Cloud Console for testing without verification
- **Authorized domains** must include both your domain and `supabase.co` for Supabase to work

---

## 🆘 Need Help?

If you're stuck:
1. Check the Xcode console for error messages
2. Check Supabase Dashboard → Logs for authentication errors
3. Verify all URLs match exactly (no typos)
4. Make sure all changes are saved
5. Try clearing browser cache and cookies

