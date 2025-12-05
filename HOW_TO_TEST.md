# How to Test Authentication and See Console Logs

## Step-by-Step Instructions

### 1. Make Sure Latest Code is Built
```bash
cd "/Users/lhassanelmilki/ClarifyIt v2/ClarifyIt v2main"
npm run build
npx cap sync ios
```

### 2. In Xcode
1. **Open the project:** `ios/App/App.xcworkspace`
2. **Show Console:**
   - Press `Cmd+Shift+Y` (or View → Debug Area → Show Debug Area)
   - Click the **Console** tab at the bottom (not Variables tab)
3. **Clear Console:** Press `Cmd+K`

### 3. Build and Run
1. Select your target (simulator or device)
2. Press `Cmd+R` to build and run
3. Wait for app to fully load

### 4. Test Authentication
1. **In the app**, click the **"Continue with Google"** button
2. **Watch the Xcode console** - you should immediately see:
   ```
   [APP] Google sign-in button clicked
   [APP] Is native platform? true
   [APP] Platform info: ios
   [APP] Calling signInWithGoogle()...
   [AUTH] Starting Google sign-in on native platform...
   ```

### 5. What to Look For

**If you see `[APP]` logs:**
- ✅ Button click is working
- ✅ Code is running
- Continue watching for `[AUTH]` logs

**If you DON'T see `[APP]` logs:**
- The button click might not be working
- Check if the app UI is responding
- Try clicking the button again

**If you see `[AUTH_PLUGIN_ERROR]`:**
- This is the actual error we need to see
- Copy the full error message

**If you see `[AUTH_SUCCESS]`:**
- Authentication worked! 🎉
- The "Failed to resolve host network app id" error is just a warning

## Troubleshooting

### Console Not Showing Logs?
1. Make sure you're on the **Console** tab (not Variables)
2. Check if console is filtered - look for a filter/search bar
3. Try scrolling up in the console to see if logs appeared earlier

### Button Not Working?
1. Check if the app UI is responsive
2. Look at the "Status" text in the app - does it change when you click?
3. Try clicking multiple times

### Still Not Seeing Logs?
1. Rebuild the app completely:
   - Product → Clean Build Folder (Shift+Cmd+K)
   - Build and Run again
2. Make sure you synced Capacitor:
   ```bash
   npx cap sync ios
   ```

## What to Share

When you click the sign-in button, copy **ALL** console output that appears, especially:
- `[APP]` logs
- `[AUTH]` logs  
- `[AUTH_PLUGIN_ERROR]` logs
- Any error messages

Even if it's just one line, share it!

