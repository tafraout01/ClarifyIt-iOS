# Supabase Redirect URL Setup Guide

## Step-by-Step Instructions

### Step 1: Access Supabase Dashboard
1. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Log in with your Supabase account
3. Select your project: **ClarifyIt** (or your project name)

### Step 2: Navigate to Authentication Settings
1. In the left sidebar, click **Authentication**
2. Click **URL Configuration** (under Configuration section)
3. You should see a section called **Redirect URLs**

### Step 3: Add Redirect URLs
1. Under **Redirect URLs**, you'll see a list of allowed redirect URLs
2. Click the **+ Add URL** button (or **Add new redirect URL**)
3. Add the following URLs one by one:

   **For iOS/Android:**
   ```
   clarifyit://auth-callback
   ```

   **For Web (if you have a domain):**
   ```
   https://yourdomain.com/auth-callback
   ```
   Replace `yourdomain.com` with your actual domain name

   **For local development (optional):**
   ```
   http://localhost:5173/auth-callback
   ```

4. Click **Save** after adding each URL
5. Make sure all URLs are saved and appear in the list

### Step 4: Verify Site URL
1. In the same **URL Configuration** page
2. Check the **Site URL** field
3. It should be set to your production domain or `http://localhost:5173` for development
4. If needed, update it to match your actual domain

### Step 5: Verify Google OAuth Configuration
1. In the left sidebar, click **Authentication** → **Providers**
2. Find **Google** in the list and click on it
3. Verify:
   - **Enabled** toggle is ON (green)
   - **Client ID (for OAuth)** is set to your **Web Client ID**:
     ```
     1030168142289-mnfuralfrqn89mfnvmeimfj5n95159qc.apps.googleusercontent.com
     ```
   - **Client Secret (for OAuth)** is set correctly
   - **Authorized Client IDs** should include your iOS Client ID if needed

### Step 6: Verify Apple OAuth Configuration
1. In the same **Providers** page
2. Find **Apple** in the list and click on it
3. Verify:
   - **Enabled** toggle is ON (green)
   - **Services ID** is set to: `com.clarifyit.app.signin`
   - **Secret Key** is set correctly
   - **Team ID** is set correctly

### Step 7: Save All Changes
1. After making all changes, click **Save** at the bottom of each page
2. Wait for the confirmation message
3. Changes should take effect immediately

## Visual Guide

### Redirect URLs Section
```
Redirect URLs
├── https://yourdomain.com/auth-callback
├── clarifyit://auth-callback
└── http://localhost:5173/auth-callback (optional)
```

### Site URL
```
Site URL: https://yourdomain.com
```

## Troubleshooting

### Issue: "Redirect URL not allowed" error
- **Cause**: The redirect URL is not in the allowed list
- **Fix**: Add the exact URL to the Redirect URLs list in Supabase

### Issue: Changes not saving
- **Cause**: Network error or permission issue
- **Fix**: Refresh the page and try again. Make sure you have admin access.

### Issue: Can't find URL Configuration
- **Cause**: Looking in wrong section
- **Fix**: Go to Authentication → URL Configuration (not Providers)

## Verification

After setup, test the authentication:
1. Build and run the app in Xcode
2. Try signing in with Google
3. Check Xcode console for any redirect URL errors
4. If successful, you should be redirected back to the app after signing in

