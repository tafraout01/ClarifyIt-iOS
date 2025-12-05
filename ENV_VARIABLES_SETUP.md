# Environment Variables Setup Guide

## Required Environment Variables

Create a `.env.local` file in the project root with the following variables:

```bash
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
VITE_SUPABASE_FUNCTIONS_URL=https://your-project.supabase.co/functions/v1

# Google Gemini API
VITE_GEMINI_API_KEY=your-gemini-api-key-here

# RevenueCat API Keys
# Get these from RevenueCat Dashboard → Project Settings → API Keys
VITE_REVENUECAT_IOS_API_KEY=your-ios-api-key-here
VITE_REVENUECAT_ANDROID_API_KEY=your-android-api-key-here
VITE_REVENUECAT_WEB_API_KEY=your-web-api-key-here

# Google OAuth (Optional - for native sign-in)
VITE_GOOGLE_IOS_CLIENT_ID=your-ios-client-id-here
VITE_GOOGLE_WEB_CLIENT_ID=your-web-client-id-here
VITE_GOOGLE_ANDROID_CLIENT_ID=your-android-client-id-here

# Apple Sign-In (Optional)
VITE_APPLE_SERVICES_ID=com.clarifyit.app.signin
VITE_APPLE_REDIRECT_URL=https://your-project.supabase.co/auth/v1/callback
```

## Where to Get API Keys

### Supabase
1. Go to your Supabase project dashboard
2. Navigate to **Settings** → **API**
3. Copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon/public key** → `VITE_SUPABASE_ANON_KEY`
   - **Functions URL** → `VITE_SUPABASE_FUNCTIONS_URL` (usually same as Project URL + `/functions/v1`)

### Google Gemini
1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Copy the key → `VITE_GEMINI_API_KEY`

### RevenueCat
1. Go to [RevenueCat Dashboard](https://app.revenuecat.com)
2. Select your project
3. Go to **Project Settings** → **API Keys**
4. Copy:
   - **iOS API Key** → `VITE_REVENUECAT_IOS_API_KEY`
   - **Android API Key** → `VITE_REVENUECAT_ANDROID_API_KEY`
   - **Web API Key** → `VITE_REVENUECAT_WEB_API_KEY`

### Google OAuth (Optional)
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Navigate to **APIs & Services** → **Credentials**
3. Find your OAuth 2.0 Client IDs:
   - **iOS Client ID** → `VITE_GOOGLE_IOS_CLIENT_ID`
   - **Web Client ID** → `VITE_GOOGLE_WEB_CLIENT_ID`
   - **Android Client ID** → `VITE_GOOGLE_ANDROID_CLIENT_ID`

### Apple Sign-In (Optional)
- `VITE_APPLE_SERVICES_ID`: Usually `com.clarifyit.app.signin` (matches your App ID)
- `VITE_APPLE_REDIRECT_URL`: Your Supabase callback URL

## Important Notes

1. **Never commit `.env.local` to Git** - It contains sensitive keys
2. **Use different keys for development and production**
3. **RevenueCat keys are platform-specific** - Use the correct key for each platform
4. **Web payments require additional Stripe setup** (not yet implemented)

## Testing

After setting up environment variables:
1. Restart your development server (`npm run dev`)
2. Check browser console for any missing key warnings
3. Test authentication flows
4. Test payment flows (on native platforms)

