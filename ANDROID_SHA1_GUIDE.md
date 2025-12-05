# Android SHA-1 Fingerprint Guide

## Getting Your SHA-1 Fingerprint

The SHA-1 fingerprint is needed for Google OAuth credentials setup. Follow these steps once Android Studio has finished syncing:

### Option 1: Using Keytool (Once Debug Keystore Exists)

Once Android Studio has created the debug keystore (it happens automatically on first build), run:

```bash
keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android
```

Look for the **SHA1** line in the output. It will look like:
```
SHA1: A1:B2:C3:D4:E5:F6:...
```

### Option 2: Using Gradle (Once Java is Set Up)

From the `android` directory, run:

```bash
cd android
./gradlew signingReport
```

Or from project root:

```bash
cd "/Users/lhassanelmilki/Desktop/Cursor Hostinger/ClarifyIt v2_hostinger"
cd android && ./gradlew signingReport
```

Look for the **SHA1** value under "Variant: debug".

### Option 3: Using Android Studio's Terminal

1. Open Android Studio
2. Open the Terminal tab at the bottom
3. Run the keytool or gradlew command
4. The SHA1 will appear in the output

### Option 4: Using Android Studio's Gradle Panel

1. Open Android Studio
2. Go to the right sidebar → **Gradle**
3. Expand: **YourProject** → **app** → **Tasks** → **android**
4. Double-click **signingReport**
5. Check the **Build** output at the bottom for the SHA-1 value

## What to Do with the SHA-1

Once you have your SHA-1 fingerprint:

1. **For Testing (Debug SHA-1):**
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Navigate to **APIs & Services** → **Credentials**
   - Create a new **Android OAuth Client**
   - Package name: `com.clarifyit.app`
   - SHA-1: Paste your debug SHA-1 here
   - Copy the Android Client ID

2. **Add to Supabase:**
   - Go to [Supabase Dashboard](https://supabase.com/dashboard)
   - Navigate to **Authentication** → **Providers** → **Google**
   - Add the Android Client ID to **Authorized Client IDs**
   - Save

## For Production (Release SHA-1)

When ready for production, you'll need to:
1. Create a release keystore
2. Get the release SHA-1 fingerprint
3. Add it as a separate Android OAuth Client in Google Cloud Console
4. Add that Client ID to Supabase as well

## Current Status

- ✅ Android platform added to project
- ✅ AndroidManifest.xml configured with permissions and deep links
- ⏳ Waiting for Android Studio Gradle sync to complete
- ⏳ Waiting for debug keystore to be created (happens automatically on first build)

Once Android Studio finishes syncing and you build the app once, the debug keystore will be created at:
```
~/.android/debug.keystore
```

Then you can run the keytool command to get your SHA-1 fingerprint.


