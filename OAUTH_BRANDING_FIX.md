# Fix Google OAuth Branding ("ixuncdnqgctstxquioum.supabase.co" → "ClarifyIt")

## Problem
When signing in with Google, users see "You're signing back in to: ixuncdnqgctstxquioum.supabase.co" instead of "ClarifyIt". This is unprofessional and confusing.

## Solution
The OAuth consent screen name is controlled by **Google Cloud Console**, not the code. We need to update the OAuth application settings in Google Cloud Console.

## Steps to Fix

### Step 1: Go to Google Cloud Console
1. Open your browser
2. Go to: **https://console.cloud.google.com**
3. Log in with your Google account
4. Select your project (the one with OAuth credentials for ClarifyIt)

### Step 2: Navigate to OAuth Consent Screen
1. In the **left sidebar**, click **"APIs & Services"**
2. Click **"OAuth consent screen"** (under Credentials section)
3. You should see your OAuth app configuration

### Step 3: Update Application Name
1. Click **"Edit App"** (or **"EDIT APP"** button)
2. In the **"Application name"** field, enter: **`ClarifyIt`**
   - Make sure there's NO "Supabase" text
   - It should be exactly: **ClarifyIt**
3. In the **"Application home page"** field, enter: **`https://clarifyit.app`**
4. In the **"Application privacy policy link"** field, enter: **`https://clarifyit.app/privacy`**
5. In the **"Application terms of service link"** field, enter: **`https://clarifyit.app/terms`**
6. In the **"Support email"** field, enter: **`info@clarifyit.com`** (or your support email)

### Step 4: Update Authorized Domains
1. Scroll down to **"Authorized domains"** section
2. Click **"+ ADD DOMAIN"**
3. Add: **`clarifyit.app`**
4. Also make sure **`supabase.co`** is in the list (required for Supabase redirects)
   - If it's not there, add it as well

### Step 5: Save and Verify
1. Scroll down and click **"SAVE AND CONTINUE"**
2. Complete the rest of the OAuth consent screen setup if needed
3. If you see **"App verification"** section, you might need to submit for verification
4. For testing, you can add test users in the **"Test users"** section

### Step 6: Wait for Changes to Propagate
1. Changes to OAuth consent screen might take **a few minutes** to propagate
2. Clear browser cache and cookies
3. Try signing in with Google again
4. The consent screen should now show: **"You're signing back in to: ClarifyIt"**

## Important Notes

### About the Supabase Domain
- The **"You're signing back in to: ixuncdnqgctstxquioum.supabase.co"** text might still appear in some cases
- This is because Google shows the **redirect domain** (Supabase's domain) in the OAuth flow
- However, the **application name** at the top should say **"ClarifyIt"** instead of "ClarifyIt Supabase"
- The redirect domain text is a limitation of using Supabase's hosted OAuth - it's expected behavior

### Alternative Solution (Custom Domain)
If you want to completely remove the Supabase domain from the OAuth flow:
1. Set up a **custom domain** for Supabase (requires Supabase Pro plan)
2. Configure the custom domain in Supabase Dashboard
3. Update OAuth redirect URLs to use the custom domain
4. This is more complex and requires additional setup

### For Now
The current solution (updating the application name in Google Cloud Console) is sufficient and will make the OAuth flow more professional. The Supabase domain in the redirect URL is expected and acceptable.

## Verification Checklist
- [ ] Application name in Google Cloud Console is set to "ClarifyIt" (not "ClarifyIt Supabase")
- [ ] Application home page is set to `https://clarifyit.app`
- [ ] Privacy policy link is set to `https://clarifyit.app/privacy`
- [ ] Terms of service link is set to `https://clarifyit.app/terms`
- [ ] Support email is set to `info@clarifyit.com`
- [ ] Authorized domains include `clarifyit.app` and `supabase.co`
- [ ] Changes are saved in Google Cloud Console
- [ ] Browser cache and cookies are cleared
- [ ] Test sign-in with Google shows "ClarifyIt" in the consent screen

## Troubleshooting

### If the changes don't appear:
1. Wait **5-10 minutes** for changes to propagate
2. Clear browser cache and cookies completely
3. Try signing in with a different browser or incognito mode
4. Check if you're using the correct Google Cloud project
5. Verify the OAuth client ID matches the one in your app

### If you see "ClarifyIt Supabase" instead of "ClarifyIt":
1. Check the **Application name** field in Google Cloud Console
2. Make sure there's no "Supabase" text in the name
3. Check if Supabase is appending "Supabase" to the name (this shouldn't happen)
4. Verify the Supabase Site URL is set to `https://clarifyit.app` in Supabase Dashboard

## Related Files
- `src/services/auth.service.ts` - OAuth sign-in implementation
- `src/lib/native-auth-config.ts` - Native OAuth configuration
- `REMOVE_SUPABASE_BRANDING.md` - Previous documentation on this topic

