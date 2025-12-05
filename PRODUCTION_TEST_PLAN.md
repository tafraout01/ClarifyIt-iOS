# ClarifyIt App - Production Readiness Test Plan

**Version:** 2.0  
**Last Updated:** January 2025  
**Testing Platform:** iOS (Primary), Android (Secondary)

---

## Pre-Testing Checklist

- [ ] App is built and deployed to TestFlight/Internal Testing
- [ ] Test user accounts created (Free, Pro, Premium tiers)
- [ ] RevenueCat Sandbox accounts configured
- [ ] Test files prepared (PDF, images, audio files)
- [ ] Network conditions tested (WiFi, Cellular, Airplane mode)
- [ ] Device variations (iPhone SE, iPhone 13/14/15, iPad if supported)

---

## 1. Authentication & Onboarding

### 1.1 Apple Sign-In
- [ ] Sign in with Apple (first time) - native flow works
- [ ] Sign in with Apple (subsequent) - single authentication prompt
- [ ] Verify user profile is created in Supabase
- [ ] Verify user is redirected to dashboard after sign-in
- [ ] Sign out and sign in again - no duplicate accounts
- [ ] Test on iOS 15+ devices
- [ ] Test with existing Apple ID that was previously used

### 1.2 Google Sign-In (if implemented)
- [ ] Sign in with Google works
- [ ] User profile created correctly
- [ ] Redirect to dashboard works

### 1.3 Error Handling
- [ ] Handle network errors during sign-in gracefully
- [ ] Handle cancelled authentication
- [ ] Error messages are user-friendly

### 1.4 Deep Linking
- [ ] Auth callback deep link works (`clarifyit://auth-callback`)
- [ ] App handles deep link when closed
- [ ] App handles deep link when in background
- [ ] No redirect loops or multiple prompts

---

## 2. Subscription & Payment System

### 2.1 Subscription Tiers Display
- [ ] Free tier shows correct limits
- [ ] Pro tier shows correct features and pricing
- [ ] Premium tier shows correct features and pricing
- [ ] Current plan is highlighted correctly
- [ ] "Current Plan" badge shows correct tier

### 2.2 Purchase Flow
- [ ] Purchase Pro Monthly works
- [ ] Purchase Pro Annual works
- [ ] Purchase Premium Monthly works
- [ ] Purchase Premium Annual works
- [ ] Loading state shows correctly (only selected plan shows "Processing...")
- [ ] Purchase completes successfully
- [ ] Subscription status updates immediately after purchase
- [ ] Subscription persists after app restart

### 2.3 Subscription Refresh
- [ ] Subscription status refreshes on Pricing page load
- [ ] Subscription status refreshes on Settings page load
- [ ] Subscription status refreshes on Dashboard load
- [ ] Periodic refresh works (every 30 seconds on active pages)
- [ ] Subscription updates correctly after upgrade
- [ ] Subscription updates correctly after downgrade

### 2.4 Subscription Management
- [ ] "Cancel Subscription" button appears for paid users
- [ ] Cancel subscription flow works (shows instructions modal)
- [ ] Subscription pause option works (if implemented)
- [ ] "Restore Purchases" button works
- [ ] Restore purchases refreshes subscription status

### 2.5 Subscription Limits Enforcement
- [ ] Free tier: 1 toolkit/month limit enforced
- [ ] Free tier: 2 math problems/month limit enforced
- [ ] Free tier: 2 chat messages/month limit enforced
- [ ] Free tier: 5 flashcards/quiz questions max enforced
- [ ] Pro tier: 6 toolkits/month limit enforced
- [ ] Pro tier: 8 math problems/month limit enforced
- [ ] Premium tier: 12 toolkits/month limit enforced
- [ ] Premium tier: 20 math problems/month limit enforced
- [ ] Premium tier: Unlimited chat messages
- [ ] Upgrade prompts appear when limits are reached

### 2.6 Subscription Status Display
- [ ] Settings page shows correct tier (Free/Pro/Premium)
- [ ] Dashboard shows correct tier
- [ ] Pricing page shows correct "Current Plan"
- [ ] Profile icon reflects subscription tier

---

## 3. Analysis Page (Study Toolkit)

### 3.1 Text Input
- [ ] Text area accepts input
- [ ] Character counter works (max 15,000 characters)
- [ ] Chunk counter shows correctly
- [ ] Clear button works
- [ ] Text persists when navigating away and returning

### 3.2 File Upload
- [ ] PDF files can be uploaded
- [ ] Image files can be uploaded (PNG, JPG, etc.)
- [ ] Spreadsheet files can be uploaded (XLSX, CSV)
- [ ] Audio files can be uploaded (MP3, M4A, WAV) - Pro/Premium only
- [ ] Multiple files can be uploaded
- [ ] File size limits enforced (45MB for docs, 100MB for audio)
- [ ] File list displays correctly
- [ ] Files can be removed from list
- [ ] File names display correctly

### 3.3 Audio Transcription (Pro/Premium Only)
- [ ] Audio transcription works
- [ ] Transcription text appears in analysis
- [ ] "Export Transcription PDF" button appears when transcription is ready
- [ ] PDF export works
- [ ] Transcription warning message appears
- [ ] Free tier shows upgrade prompt for audio

### 3.4 Analysis Generation
- [ ] "Generate Learning Toolkit" button works
- [ ] Progress percentage displays correctly (centered, not shifting)
- [ ] Progress ring animation works
- [ ] Loading state shows "Analyzing your documents..." message
- [ ] Analysis completes successfully
- [ ] Summary is generated
- [ ] Key points are generated
- [ ] Flashcards are generated (within tier limits)
- [ ] Quiz questions are generated (within tier limits)
- [ ] Error handling works for failed analysis
- [ ] Error messages are user-friendly

### 3.5 PDF Processing
- [ ] Text-based PDFs extract text correctly
- [ ] Scanned PDFs show appropriate error/fallback message
- [ ] PDFs with images are processed (if supported)

### 3.6 Image Processing
- [ ] Images are converted to base64 correctly
- [ ] Images are sent to AI vision model
- [ ] Image content is analyzed correctly

### 3.7 Spreadsheet Processing
- [ ] XLSX files are parsed correctly
- [ ] CSV files are parsed correctly
- [ ] Spreadsheet data is included in analysis

### 3.8 Analysis Results Display
- [ ] Summary section displays correctly
- [ ] Key points list displays correctly
- [ ] "Ask questions about this project in Chat" link works
- [ ] Dark mode styling works correctly
- [ ] Text is readable in both light and dark modes

### 3.9 Project Saving
- [ ] "Save Project" button appears after analysis
- [ ] Title suggestion modal appears
- [ ] Can accept suggested title
- [ ] Can enter custom title
- [ ] Project saves successfully
- [ ] Project appears in History page
- [ ] Project can be loaded from History

### 3.10 Study Tools Access
- [ ] "Open Flashcards" button works (when flashcards generated)
- [ ] "Open Quiz" button works (when quiz generated)
- [ ] "Start New Analysis" button clears current analysis
- [ ] Navigation to flashcards/quiz works

---

## 4. Math Solver Page

### 4.1 Text Input Mode
- [ ] Math problem text input works
- [ ] Can input various math problems (algebra, calculus, geometry)
- [ ] "Solve" button works
- [ ] Progress percentage displays correctly
- [ ] Solution displays correctly with steps
- [ ] Step-by-step explanation is clear

### 4.2 Image Upload Mode
- [ ] Can upload image of math problem
- [ ] Image processing works
- [ ] Math problem from image is recognized
- [ ] Solution is generated correctly
- [ ] Free tier: image upload shows upgrade prompt

### 4.3 Visual Diagrams
- [ ] Visual explanations render correctly (Pro/Premium)
- [ ] Diagrams are properly sized and responsive
- [ ] SVG diagrams don't contain NaN values
- [ ] Diagrams fit within container

### 4.4 Practice Mode
- [ ] Grade selection works (3rd Grade - College)
- [ ] Practice quiz generates correctly
- [ ] Questions display correctly
- [ ] Answers can be selected
- [ ] Submit answer works
- [ ] Explanation shows after submission
- [ ] Next question works
- [ ] Score calculation works
- [ ] Restart quiz works
- [ ] Last selected grade persists in settings

### 4.5 Limits Enforcement
- [ ] Free tier: 2 math problems/month limit enforced
- [ ] Pro tier: 8 math problems/month limit enforced
- [ ] Premium tier: 20 math problems/month limit enforced
- [ ] Upgrade prompts appear when limits reached
- [ ] Counter resets at start of new month

### 4.6 Math Project Saving
- [ ] Can save math solution as project
- [ ] Project saves with correct title
- [ ] Project appears in History

---

## 5. Chat/Specialist Page

### 5.1 Chat Functionality
- [ ] Chat interface loads correctly
- [ ] Can send messages
- [ ] AI responses are generated
- [ ] Message history displays correctly
- [ ] Can continue conversation
- [ ] Chat context from analysis page works (summary/key points passed)

### 5.2 Project Context
- [ ] Chat initialized with project summary works
- [ ] Questions about the project are answered correctly
- [ ] Key points are referenced in responses

### 5.3 Limits Enforcement
- [ ] Free tier: 2 messages/month limit enforced
- [ ] Pro tier: 6 messages/month limit enforced
- [ ] Premium tier: Unlimited messages work
- [ ] Upgrade prompts appear when limits reached
- [ ] Counter displays remaining messages

### 5.4 Error Handling
- [ ] Network errors are handled gracefully
- [ ] API errors show user-friendly messages
- [ ] Rate limiting errors are handled

---

## 6. Flashcards Page

### 6.1 Flashcard Display
- [ ] Flashcards load correctly
- [ ] Flip animation works
- [ ] Previous/Next navigation works
- [ ] Card counter displays correctly (e.g., "1 / 10")
- [ ] Card shuffling works (if implemented)

### 6.2 Study Session
- [ ] Mark as "Know It" works
- [ ] Mark as "Study Again" works
- [ ] Progress tracking works
- [ ] Completed flashcards are removed from deck
- [ ] Restart deck works

### 6.3 Settings Integration
- [ ] Number of flashcards respects tier limits (5 for Free, 50 for Pro, 100 for Premium)
- [ ] Settings changes reflect immediately

---

## 7. Quiz Page

### 7.1 Quiz Display
- [ ] Quiz questions load correctly
- [ ] Multiple choice options display correctly
- [ ] Can select answers
- [ ] Submit answer works
- [ ] Correct/incorrect feedback works
- [ ] Explanation displays after submission

### 7.2 Quiz Navigation
- [ ] Next question button works
- [ ] Question counter displays correctly
- [ ] Progress through quiz works
- [ ] Final score displays correctly
- [ ] Suggestions based on score work

### 7.3 Quiz Completion
- [ ] Restart quiz works
- [ ] Quiz results persist
- [ ] Can retake quiz

### 7.4 Settings Integration
- [ ] Number of questions respects tier limits (5 for Free, 50 for Pro, 100 for Premium)
- [ ] Quiz difficulty setting works

---

## 8. History/Projects Page

### 8.1 Project List
- [ ] Saved projects display correctly
- [ ] Project names display correctly
- [ ] Project dates display correctly
- [ ] Projects are sorted by date (newest first)

### 8.2 Project Actions
- [ ] Can view project details
- [ ] Can load project for editing
- [ ] Can delete project
- [ ] Project data loads correctly (summary, flashcards, quiz)

### 8.3 Empty State
- [ ] Empty state message displays when no projects
- [ ] "Go to Analysis" button works

---

## 9. Dashboard Page

### 9.1 Display
- [ ] Dashboard loads correctly
- [ ] Subscription tier displays correctly
- [ ] Profile information displays correctly
- [ ] Study time tracker displays correctly (if implemented)
- [ ] Quick access cards work

### 9.2 Navigation
- [ ] Navigation to Analysis works
- [ ] Navigation to Math works
- [ ] Navigation to Chat works
- [ ] Navigation to History works

### 9.3 Pause Reminder (if subscription is paused)
- [ ] Pause reminder card appears
- [ ] Pause end date displays correctly
- [ ] Resume button works (if implemented)

---

## 10. Settings Page

### 10.1 Profile Settings
- [ ] Profile photo can be uploaded
- [ ] Profile photo displays correctly
- [ ] Email displays correctly
- [ ] Subscription tier displays correctly
- [ ] Subscription expiration date displays (if applicable)

### 10.2 Study Settings
- [ ] Flashcards per set setting works (respects tier limits)
- [ ] Quiz questions setting works (respects tier limits)
- [ ] Quiz difficulty setting works
- [ ] Output language setting works
- [ ] Settings persist after app restart

### 10.3 Subscription Management
- [ ] "Upgrade Now See Plans" button works
- [ ] "Cancel Subscription" button appears for paid users
- [ ] Cancel subscription flow works
- [ ] Subscription management URL works (if implemented)

### 10.4 Other Settings
- [ ] Dark mode toggle works
- [ ] Dark mode persists across app
- [ ] All pages support dark mode
- [ ] Sign out button works
- [ ] Sign out clears session correctly

### 10.5 Legal Pages
- [ ] Privacy Policy link works
- [ ] Terms of Service link works
- [ ] Back button works on legal pages
- [ ] Legal pages are readable (dark mode compatible)

---

## 11. Pricing Page

### 11.1 Display
- [ ] All plans display correctly
- [ ] Pricing shows correctly (monthly/annual toggle)
- [ ] Features list shows correctly for each tier
- [ ] Current plan is highlighted
- [ ] "Current Plan" badge shows correctly

### 11.2 Billing Period Toggle
- [ ] Monthly/Annual toggle works
- [ ] Prices update when toggling
- [ ] Savings percentage shows correctly for annual

### 11.3 Purchase Flow
- [ ] Purchase buttons work for all plans
- [ ] Only selected plan shows "Processing..." state
- [ ] Purchase completes successfully
- [ ] Redirect to app after purchase works
- [ ] Subscription status updates after purchase

### 11.4 Navigation
- [ ] Back button works
- [ ] Navigation from Settings works
- [ ] Navigation from Dashboard works

---

## 12. Cancel Subscription Page

### 12.1 Flow
- [ ] Cancel subscription page loads
- [ ] Feedback form displays (if implemented)
- [ ] Pause option works (if implemented)
- [ ] Cancel option shows instructions modal
- [ ] Instructions modal is readable (dark mode compatible)
- [ ] Back button returns to Settings

### 12.2 Options
- [ ] Pause subscription works
- [ ] Pause end date can be set
- [ ] Cancel subscription shows instructions
- [ ] Instructions are clear and accurate

---

## 13. Navigation & UI/UX

### 13.1 Bottom Navigation
- [ ] Home button works
- [ ] Analysis button works
- [ ] Math button works
- [ ] Chat button works
- [ ] Active tab is highlighted
- [ ] Navigation is accessible on all pages

### 13.2 Header Navigation
- [ ] Back button appears on non-dashboard pages
- [ ] Back button returns to previous page (not hardcoded home)
- [ ] Settings button (three dots) works
- [ ] Logo displays correctly

### 13.3 Deep Linking
- [ ] App handles deep links when closed
- [ ] App handles deep links when in background
- [ ] Deep links navigate correctly

### 13.4 Responsive Design
- [ ] Layout works on iPhone SE (small screen)
- [ ] Layout works on iPhone 13/14/15 (standard screen)
- [ ] Layout works on iPhone Pro Max (large screen)
- [ ] Safe area insets are respected
- [ ] No content hidden behind notch or home indicator

---

## 14. Error Handling & Edge Cases

### 14.1 Network Errors
- [ ] Offline mode shows appropriate message
- [ ] Slow network is handled gracefully
- [ ] Request timeouts are handled
- [ ] Error messages are user-friendly

### 14.2 API Errors
- [ ] Supabase errors are handled
- [ ] OpenRouter API errors are handled
- [ ] RevenueCat errors are handled
- [ ] Quota exceeded errors are handled gracefully

### 14.3 File Errors
- [ ] Corrupted files are handled
- [ ] Password-protected PDFs show error message
- [ ] Unsupported file types show error message
- [ ] File size limits show clear error message

### 14.4 Data Errors
- [ ] Missing data doesn't crash app
- [ ] Invalid subscription data is handled
- [ ] Corrupted project data is handled

### 14.5 App State
- [ ] App handles backgrounding gracefully
- [ ] App handles foregrounding gracefully
- [ ] App handles termination gracefully
- [ ] State persists across app restarts
- [ ] Session expires correctly

---

## 15. Performance & Stability

### 15.1 Load Times
- [ ] Splash screen displays correctly
- [ ] Initial load is acceptable (< 3 seconds)
- [ ] Page transitions are smooth
- [ ] Images load efficiently

### 15.2 Memory Usage
- [ ] No memory leaks during extended use
- [ ] Large files don't cause crashes
- [ ] Multiple projects don't cause performance issues

### 15.3 Battery Usage
- [ ] App doesn't drain battery excessively
- [ ] Background activity is minimal

### 15.4 Crashes
- [ ] No crashes during normal use
- [ ] Error boundary catches React errors
- [ ] Crash logs are helpful (if implemented)

---

## 16. Legal & Compliance

### 16.1 Privacy Policy
- [ ] Privacy Policy is accessible
- [ ] Privacy Policy mentions analytics collection
- [ ] Privacy Policy mentions data retention
- [ ] No opt-out clause (as per requirements)

### 16.2 Terms of Service
- [ ] Terms of Service is accessible
- [ ] Terms mention subscription terms
- [ ] Terms mention user responsibilities

### 16.3 App Store Compliance
- [ ] Apple Sign-In is in-app (not Safari redirect)
- [ ] Account deletion option is available (if required)
- [ ] Subscription management is accessible
- [ ] Terms and Privacy links work

---

## 17. Dark Mode

### 17.1 Theme Consistency
- [ ] All pages support dark mode
- [ ] Text is readable in dark mode
- [ ] Colors have sufficient contrast
- [ ] Images/icons are visible in dark mode

### 17.2 Theme Persistence
- [ ] Dark mode preference persists
- [ ] Theme applies on app startup
- [ ] Theme toggle works immediately

---

## 18. Study Time Tracking (if implemented)

### 18.1 Tracking
- [ ] Study time tracks correctly
- [ ] Time increments during active use
- [ ] Time pauses when app is backgrounded
- [ ] Daily/weekly/monthly totals work

### 18.2 Display
- [ ] Study time displays on Dashboard
- [ ] Study time is accurate
- [ ] Study time resets at correct intervals

---

## 19. Production-Specific Tests

### 19.1 Environment Variables
- [ ] All required environment variables are set
- [ ] API keys are valid for production
- [ ] Supabase project is production instance
- [ ] RevenueCat is configured for production

### 19.2 Analytics
- [ ] Analytics events are tracked correctly
- [ ] No PII is sent to analytics
- [ ] Analytics don't impact performance

### 19.3 Logging
- [ ] Debug logs are disabled in production
- [ ] Error logs are captured
- [ ] Logs don't contain sensitive data

---

## 20. Regression Tests

### 20.1 Critical Path
- [ ] Sign in → Generate Analysis → Save Project → View History → Load Project
- [ ] Sign in → Solve Math → Save Project
- [ ] Sign in → Chat → Ask Questions
- [ ] Sign in → Upgrade Subscription → Use Premium Features

### 20.2 Known Issues (from previous fixes)
- [ ] Subscription status updates correctly after upgrade/downgrade
- [ ] PDF processing works (no boot errors)
- [ ] Apple Sign-In works without "Nonces mismatch"
- [ ] Progress percentage is centered (not shifting)
- [ ] Back button returns to previous page (not hardcoded home)

---

## Test Execution Checklist

### Test Accounts Needed
- [ ] Free tier test account
- [ ] Pro tier test account (Sandbox)
- [ ] Premium tier test account (Sandbox)
- [ ] New user account (first-time sign-in)

### Test Devices
- [ ] iPhone SE (iOS 15+)
- [ ] iPhone 13/14/15 (iOS 15+)
- [ ] iPhone Pro Max (iOS 15+)

### Test Files Needed
- [ ] Text-based PDF (5-10 pages)
- [ ] Scanned PDF (image-based)
- [ ] Image files (PNG, JPG)
- [ ] Spreadsheet files (XLSX, CSV)
- [ ] Audio file (MP3, ~5-10 minutes)

---

## Critical Issues to Verify Before Production

### Must Fix (Blockers)
- [ ] No crashes during normal use
- [ ] Authentication works reliably
- [ ] Payments work correctly
- [ ] Subscription limits are enforced
- [ ] No data loss
- [ ] Error messages are user-friendly

### Should Fix (High Priority)
- [ ] Performance is acceptable
- [ ] Dark mode works everywhere
- [ ] Navigation is intuitive
- [ ] All features work as advertised

### Nice to Have (Low Priority)
- [ ] Smooth animations
- [ ] Polished UI details
- [ ] Additional error handling

---

## Sign-Off

**Tester Name:** _________________________  
**Date:** _________________________  
**Status:** ☐ Pass  ☐ Fail  ☐ Conditional Pass  
**Notes:** _______________________________________________


---

## Notes & Issues Log

### Issue #1
- **Description:**
- **Severity:** High/Medium/Low
- **Status:** Open/Resolved
- **Resolution:**

### Issue #2
- **Description:**
- **Severity:** High/Medium/Low
- **Status:** Open/Resolved
- **Resolution:**

---

**END OF TEST PLAN**
