# Android Camera Permissions Setup

This document explains how to add camera permissions for Android when you sync your Capacitor project to Android.

## When to Set This Up

When you run `npx cap add android` or `npx cap sync android`, Capacitor will create the Android project. After that, you'll need to add camera permissions.

## Steps to Add Camera Permissions

### 1. Find the AndroidManifest.xml

After syncing Android, the manifest will be located at:
```
android/app/src/main/AndroidManifest.xml
```

### 2. Add Camera and Storage Permissions

Add these permissions inside the `<manifest>` tag, before the `<application>` tag:

```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
<uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
```

**Note for Android 13+ (API 33+):**
- For Android 13+, use `READ_MEDIA_IMAGES` instead of `READ_EXTERNAL_STORAGE`
- `WRITE_EXTERNAL_STORAGE` is only needed for Android 12 and below (maxSdkVersion="32")

### 3. Complete AndroidManifest.xml Example

```xml
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <!-- Camera permissions -->
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
    
    <!-- Other permissions (if any) -->
    
    <application
        android:label="ClarifyIt"
        android:icon="@mipmap/ic_launcher"
        android:allowBackup="true"
        android:supportsRtl="true">
        <!-- Your app configuration -->
    </application>
</manifest>
```

## Requesting Permissions at Runtime

Capacitor handles permission requests automatically when using the `capture="environment"` attribute in file inputs. However, if you need to request permissions programmatically, you can use the Capacitor Camera plugin or the Permissions API.

## Testing

1. Build your Android app
2. Install it on a device or emulator
3. Try to upload a file or take a photo
4. The app should request camera/storage permissions
5. Grant permissions and test camera functionality

## Google Play Store

When uploading to the Google Play Store, you may be asked to provide a privacy policy that explains why your app needs camera access. Make sure to include:
- Why camera access is needed (taking photos of documents, profile pictures)
- How the photos are used (uploaded to Supabase, processed for analysis)
- That photos are stored securely and not shared with third parties

## Troubleshooting

### Camera Not Appearing
- Make sure permissions are added to AndroidManifest.xml
- Check that `capture="environment"` is in your file input
- Verify the app has requested permissions at runtime

### Permission Denied
- Check device settings: Settings → Apps → ClarifyIt → Permissions
- Ensure camera permission is granted
- For storage, grant "Photos and media" permission

### Build Errors
- Make sure Android SDK is properly configured
- Verify all required permissions are declared
- Check that target SDK version is compatible (Android 13+ requires READ_MEDIA_IMAGES)



