# Remove "Supabase" from OAuth Consent Screen

## Problem
When signing in with Google, users see "Choose an account to continue to: ClarifyIt Supabase" instead of just "ClarifyIt".

## Solution

The "Supabase" text is coming from the OAuth application name. We need to configure it in two places:

### Option 1: Update Supabase Site URL (Recommended)

The OAuth consent screen uses your Supabase project's site URL or name. Let's configure it properly:

#### Step 1: Update Supabase Site URL
1. Go to **Supabase Dashboard** → **Authentication** → **URL Configuration**
2. Find the **Site URL** field
3. Update it to your production domain:
   ```
   https://clarifyit.app
   ```
   Or your actual domain where the app is hosted

#### Step 2: Update Supabase Project Settings
1. Go to **Supabase Dashboard** → **Settings** → **General**
2. Find **Project Name** or **Display Name**
3. Make sure it says **ClarifyIt** (not "ClarifyIt Supabase")
4. Save changes

### Option 2: Update Google OAuth Consent Screen (More Control)

The OAuth consent screen name is actually controlled by Google Cloud Console, not Supabase. However, Supabase might be adding "Supabase" as a suffix.

#### Step 1: Check Google Cloud Console
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project
3. Go to **APIs & Services** → **OAuth consent screen**
4. Check the **Application name** field
5. It should say **ClarifyIt** (not "ClarifyIt Supabase")

#### Step 2: Update Application Name
1. In the **OAuth consent screen** page
2. Click **Edit App**
3. In the **Application name** field, enter: `ClarifyIt`
4. In the **Application home page** field, enter: `https://clarifyit.app`
5. In the **Application privacy policy link** field, enter: `https://clarifyit.app/privacy`
6. In the **Application terms of service link** field, enter: `https://clarifyit.app/terms`
7. Click **Save and Continue**
8. Complete the OAuth consent screen configuration
9. Submit for verification (if needed)

#### Step 3: Update Authorized Domains
1. In the same **OAuth consent screen** page
2. Scroll to **Authorized domains**
3. Add your domain: `clarifyit.app`
4. Add Supabase domain: `supabase.co` (required for Supabase to work)
5. Save changes

### Option 3: Create Custom OAuth App (Advanced)

If you want full control, you can create your own OAuth application in Google Cloud Console and use it with Supabase:

#### Step 1: Create OAuth Credentials
1. Go to **Google Cloud Console** → **APIs & Services** → **Credentials**
2. Click **Create Credentials** → **OAuth client ID**
3. Select **Web application**
4. Name it: **ClarifyIt Web**
5. Add authorized redirect URIs:
   - `https://ixuncdnqgctstxquioum.supabase.co/auth/v1/callback`
   - `https://yourdomain.com/auth-callback`
6. Click **Create**
7. Copy the **Client ID** and **Client Secret**

#### Step 2: Update Supabase
1. Go to **Supabase Dashboard** → **Authentication** → **Providers** → **Google**
2. Update **Client ID (for OAuth)** with your new Client ID
3. Update **Client Secret (for OAuth)** with your new Client Secret
4. Save changes

#### Step 3: Update OAuth Consent Screen
1. Go to **OAuth consent screen** in Google Cloud Console
2. Set **Application name** to: `ClarifyIt`
3. Set **Support email** to: `info@clarifyit.com`
4. Add **Authorized domains**: `clarifyit.app`
5. Save and submit for verification

## Quick Fix (Temporary)

If you want to fix it quickly without changing OAuth apps:

1. **Update Supabase Site URL:**
   - Go to **Authentication** → **URL Configuration**
   - Set **Site URL** to: `https://clarifyit.app`
   - This might remove "Supabase" from the consent screen

2. **Update Google OAuth Consent Screen:**
   - Go to **Google Cloud Console** → **OAuth consent screen**
   - Set **Application name** to: `ClarifyIt`
   - Save changes

## Verification

After making changes:
1. Clear browser cache and cookies
2. Try signing in with Google again
3. The consent screen should now show: "Choose an account to continue to: ClarifyIt"
4. No "Supabase" text should appear

## Notes

- The OAuth consent screen name is controlled by Google Cloud Console, not Supabase
- Supabase might append "Supabase" if the site URL is not configured properly
- Creating a custom OAuth app gives you full control over the branding
- Changes to OAuth consent screen might take a few minutes to propagate

## Apple Sign-In

For Apple Sign-In, the app name is controlled by:
1. **Apple Developer Console** → **App ID** → **App Name**
2. **App Store Connect** → **App Information** → **Name**

Make sure both are set to **ClarifyIt** (not "ClarifyIt Supabase").

