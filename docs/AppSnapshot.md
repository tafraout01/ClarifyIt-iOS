# ClarifyIt App Snapshot (iOS + Capacitor)

This snapshot captures the current state of the app configuration, dependencies, authentication flows, and iOS project setup for quick reference.

## Identity
- App Name: ClarifyIt
- App ID (bundle identifier): `com.clarifyit.app`
- Platform: Capacitor iOS (Capacitor 7.4.x)

## Capacitor Config
- File: `ios/App/App/capacitor.config.json`
- `appId`: `com.clarifyit.app`
- `appName`: `ClarifyIt`
- `webDir`: `dist`
- `server.iosScheme`: `capacitor`
- Plugins: `FirebaseAuthentication` with providers `["apple.com", "google.com"]`, and `PurchasesPlugin` present in `packageClassList`.

## Firebase Configuration
- Web SDK: Modular (`firebase/app`, `firebase/auth`, etc.) via `src/lib/firebase.ts`.
- Web config file: `src/lib/firebase-config.ts` (contains project keys for web SDK).
- Native iOS config: `ios/App/App/GoogleService-Info.plist` with `BUNDLE_ID = com.clarifyit.app`.
- Native initialization: `FirebaseApp.configure()` in `ios/App/App/AppDelegate.swift`.

## URL Schemes / Sign-In
- File: `ios/App/App/Info.plist`
- `CFBundleURLTypes` includes Google reversed client ID:
  - `com.googleusercontent.apps.206057242321-2l26osj84mi1idqoe7n13d5j5t981hps`
- Apple Sign In entitlement:
  - File: `ios/App/App/AppDebug.entitlements`
  - Key: `com.apple.developer.applesignin = Default`

## Authentication Flows (Web Code)
- File: `src/services/auth.service.ts`
- Google (native on iOS):
  - `FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true })`
  - Extracts `idToken`, builds `GoogleAuthProvider` credential, signs in with `signInWithCredential`.
- Apple (native on iOS):
  - `FirebaseAuthentication.signInWithApple({ skipNativeAuth: true })`
  - Extracts `idToken` and `nonce`, builds `OAuthProvider('apple.com')` credential with `{ idToken, rawNonce }`, signs in with `signInWithCredential`.
- Web fallback (non-native): uses `signInWithPopup` for both Google and Apple.

## iOS Project Setup
- Podfile (`ios/App/Podfile`):
  - `platform :ios, '15.0'`
  - `use_frameworks! :linkage => :static`
  - Pods: `Capacitor`, `CapacitorCordova`, `CapacitorFirebaseAuthentication`, `RevenuecatPurchasesCapacitor`.
- Podfile.lock:
  - `FirebaseAuth (11.7.0)` as dependency of `CapacitorFirebaseAuthentication`.
  - RevenueCat hybrid common `17.13.0`, `RevenueCat 5.46.0`.
  - CocoaPods version: `1.16.2`.
- Xcode project (`ios/App/App.xcodeproj`):
  - Target `App` uses Cocoapods xcconfigs.
  - Swift Packages for `firebase-ios-sdk` removed to prevent duplicate linking with CocoaPods.

## Web Build / Assets
- Built web assets are copied under `ios/App/App/public/`.
- Index HTML: `ios/App/App/public/index.html` loads bundle `assets/index-auzoxUNA.js` and stylesheet `assets/index-Cx_W9Xsr.css`.

## NPM Dependencies (key)
- File: `package.json`
- App deps:
  - `@capacitor-firebase/authentication`: `^7.4.0`
  - `@capacitor/core` / `@capacitor/ios`: `^7.4.4`
  - `firebase`: `^11.10.0`
  - `@revenuecat/purchases-capacitor`: `^11.2.10`
  - React/Ionic: `react@^19.1.1`, `@ionic/react@^8.7.9`
- Scripts: `dev`, `build` (TypeScript build + Vite), `preview`, `lint`.

## Build Status Summary
- Current state: Builds succeed for simulator after removing SwiftPM linkage of `FirebaseAuth` (to avoid duplicate symbols) and relying on CocoaPods static linkage.
- Common warning: `[CP] Copy Pods Resources` and `[CP] Embed Pods Frameworks` script phases missing explicit outputs (harmless with current CocoaPods config).

## Known/Benign Simulator Logs
- WebKit networking host resolve errors and RTI input messages are benign.
- Occasional message: `Warning: Firebase is already defined in the global scope` appears in built asset logs—ensure only modular SDK is loaded to avoid mixing compat.

## How to Run
- Web dev: `npm run dev` then open `http://localhost:5174/ai_studio_web/index.html?v=5`.
- iOS:
  1. Open `ios/App/App.xcworkspace` in Xcode.
  2. Select scheme `App`, device `iPhone 16e` (or current simulator).
  3. Product → Clean Build Folder, then Run.
  4. If issues persist, erase simulator content and settings and reinstall.

## Notes
- Avoid mixing Firebase via CocoaPods and Swift Package Manager in the same target.
- For simulator auth hiccups, consider `preferEphemeralSession: true` on native sign-in methods.