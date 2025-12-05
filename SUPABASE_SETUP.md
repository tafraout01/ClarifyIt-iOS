# Supabase Migration Setup Guide

## ✅ Migration Complete

All Firebase code has been removed and replaced with Supabase. Your Supabase credentials have been configured!

## ✅ Credentials Configured

Your Supabase project is already set up:
- **Project URL**: `https://ixuncdnqgctstxquioum.supabase.co`
- **Anon Key**: Configured in `src/lib/supabase-config.ts`

### ⚠️ Security Note: Service Role Key

You have a **service_role key** which should **NEVER** be used in client-side code. It bypasses all security and has full database access.

- ✅ **Use anon key** in client-side code (already configured)
- ❌ **Never use service_role key** in React components or client-side code
- ✅ **Only use service_role key** in secure server-side environments (Node.js APIs, backend services)

The service_role key has been saved in `src/lib/supabase-server-config.ts.example` for reference, but it's not imported anywhere in the client code.

## 3. Enable OAuth Providers in Supabase

### Google Sign-In:
1. Go to Authentication → Providers in Supabase dashboard
2. Enable Google provider
3. Add your Google OAuth credentials:
   - Client ID
   - Client Secret
4. Add redirect URLs:
   - Web: `https://yourdomain.com/auth-callback`
   - iOS: `clarifyit://auth-callback`
   - Android: `clarifyit://auth-callback`

### Apple Sign-In:
1. Enable Apple provider in Supabase dashboard
2. Configure Apple OAuth credentials
3. Add the same redirect URLs as above

## 4. Create Storage Bucket for Avatars

1. Go to Storage in Supabase dashboard
2. Create a new bucket named `avatars`
3. Make it public (or configure RLS policies)
4. Set up policies to allow authenticated users to upload their own avatars

## 5. Configure Deep Links for Native Apps

### iOS:
The app is already configured to handle `clarifyit://` URLs in `capacitor.config.ts`.

### Android:
Make sure your `AndroidManifest.xml` includes intent filters for the `clarifyit://` scheme.

## 6. Create Auth Callback Handler (Web)

For web deployments, create an auth callback page at `/auth-callback` that handles OAuth redirects:

```typescript
// This should be in your routing setup
// The callback will be handled automatically by Supabase
```

## 7. Update Supabase Redirect URLs

In your Supabase project settings, add these redirect URLs:
- `https://clarifyit.app/auth-callback` (your web domain)
- `clarifyit://auth-callback` (iOS/Android deep link)

## 8. Test the Migration

1. Run `npm install` to ensure all dependencies are installed
2. Run `npm run build` to build the project
3. Test authentication flows:
   - Email/password sign-up and sign-in
   - Google OAuth
   - Apple OAuth

## Notes

- **Storage**: Avatar uploads now use Supabase Storage instead of Firebase Storage
- **Auth State**: Supabase handles auth state persistence automatically
- **Native OAuth**: Uses deep links (`clarifyit://auth-callback`) for native platforms
- **Web OAuth**: Uses standard OAuth redirect flow

## Troubleshooting

### OAuth not working on native:
- Ensure deep links are configured correctly
- Check that redirect URLs match in Supabase dashboard
- Verify the app scheme is `clarifyit` in `capacitor.config.ts`

### Storage uploads failing:
- Check that the `avatars` bucket exists in Supabase
- Verify bucket policies allow authenticated uploads
- Ensure the bucket is public or RLS policies are configured

### Auth state not persisting:
- Supabase uses localStorage by default, which should work automatically
- Check browser/device storage permissions

