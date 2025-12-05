# iOS Build Fix: Undefined Symbol _main

## Problem
- Build error: "Undefined symbol: _main"
- Linker command failed with exit code 1

## Root Cause
The iOS project was missing a proper entry point. Capacitor iOS apps need either:
1. `@main` annotation on AppDelegate (modern Swift)
2. OR `Main.swift` file with `UIApplicationMain` (traditional)
3. OR `UIMainStoryboardFile` in Info.plist with proper project settings

## Solution Applied

### 1. ✅ Created Main.swift
Created `ios/App/App/Main.swift` with:
```swift
import UIKit

UIApplicationMain(
    CommandLine.argc,
    CommandLine.unsafeArgv,
    nil,
    NSStringFromClass(AppDelegate.self)
)
```

### 2. ✅ Updated Info.plist
Added `UIMainStoryboardFile` key pointing to "Main":
```xml
<key>UIMainStoryboardFile</key>
<string>Main</string>
```

### 3. ✅ AppDelegate.swift
- Removed `@main` annotation (using Main.swift as entry point)
- AppDelegate handles URL opening and Universal Links
- Compatible with Capacitor

## Next Steps in Xcode

### 1. Add Main.swift to Xcode Project
1. Right-click on "App" folder in Xcode project navigator
2. Select "Add Files to App..."
3. Navigate to `ios/App/App/Main.swift`
4. Make sure "Copy items if needed" is unchecked
5. Make sure "App" target is selected
6. Click "Add"

### 2. Verify Build Settings
1. Select "App" target in Xcode
2. Go to "Build Settings"
3. Search for "Swift Compiler - Code Generation"
4. Verify "Compilation Mode" is set correctly
5. Verify "Optimization Level" is set correctly

### 3. Clean and Rebuild
1. Product → Clean Build Folder (Shift+Cmd+K)
2. Close Xcode
3. Delete DerivedData: `rm -rf ~/Library/Developer/Xcode/DerivedData`
4. Reopen Xcode
5. Build again (Cmd+R)

## Alternative Solution (if Main.swift doesn't work)

If Main.swift still doesn't work, try using `@main` on AppDelegate:

### Option 1: Use @main on AppDelegate
1. Remove `Main.swift`
2. Add `@main` annotation to `AppDelegate.swift`:
   ```swift
   @main
   class AppDelegate: UIResponder, UIApplicationDelegate {
       // ...
   }
   ```
3. Keep `UIMainStoryboardFile` in Info.plist
4. iOS will automatically load the storyboard

### Option 2: Load Storyboard Programmatically
1. Use `@main` on AppDelegate
2. Remove `UIMainStoryboardFile` from Info.plist
3. Load storyboard in `didFinishLaunchingWithOptions`:
   ```swift
   func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
       let storyboard = UIStoryboard(name: "Main", bundle: nil)
       window?.rootViewController = storyboard.instantiateInitialViewController()
       window?.makeKeyAndVisible()
       return true
   }
   ```

## Verification

After applying the fix, verify:
- ✅ Project builds without "Undefined symbol: _main" error
- ✅ App launches on simulator/device
- ✅ Capacitor bridge loads correctly
- ✅ Web assets load from `public/` folder
- ✅ Authentication deep links work (`clarifyit://auth-callback`)

## Files Modified
- ✅ `ios/App/App/Main.swift` (created)
- ✅ `ios/App/App/Info.plist` (added UIMainStoryboardFile)
- ✅ `ios/App/App/AppDelegate.swift` (removed @main)

