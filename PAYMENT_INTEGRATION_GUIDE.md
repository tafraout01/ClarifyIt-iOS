# Payment Integration Guide - RevenueCat & Stripe

## Overview

This guide explains how payment integration works in ClarifyIt across different platforms (iOS, Android, Web).

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    CLARIFYIT APP                         │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   iOS App    │  │ Android App  │  │   Web App    │ │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘ │
│         │                 │                  │          │
│         │                 │                  │          │
│  ┌──────▼─────────────────▼──────────────────▼──────┐ │
│  │           REVENUECAT (Unified Platform)          │ │
│  │  - iOS: App Store In-App Purchases                 │ │
│  │  - Android: Google Play Billing                    │ │
│  │  - Web: Stripe (via RevenueCat - TODO)            │ │
│  └──────┬─────────────────┬──────────────────┬──────┘ │
│         │                 │                  │          │
│         │                 │                  │          │
│  ┌──────▼──────┐  ┌───────▼──────┐  ┌───────▼──────┐ │
│  │ App Store   │  │ Google Play  │  │   Stripe     │ │
│  │ Connect     │  │ Console      │  │   Dashboard  │ │
│  └─────────────┘  └──────────────┘  └──────────────┘ │
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │         SUPABASE (Backend)                        │   │
│  │  - Database (subscriptions table)                 │   │
│  │  - Edge Functions (webhooks)                       │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

## Platform-Specific Payment Flows

### iOS (App Store)
- **Payment Method**: App Store In-App Purchases
- **SDK**: RevenueCat Capacitor Plugin (`@revenuecat/purchases-capacitor`)
- **Payment Processing**: Apple handles all payments
- **User Experience**: Native iOS payment sheet
- **Supported Methods**: Credit/Debit cards, Apple Pay, App Store credit

### Android (Google Play)
- **Payment Method**: Google Play Billing
- **SDK**: RevenueCat Capacitor Plugin (`@revenuecat/purchases-capacitor`)
- **Payment Processing**: Google handles all payments
- **User Experience**: Native Android payment sheet
- **Supported Methods**: Credit/Debit cards, Google Pay, Play Store credit

### Web (Stripe)
- **Payment Method**: Stripe Checkout (via RevenueCat)
- **Status**: ⚠️ **Not yet implemented** - Requires additional setup
- **Payment Processing**: Stripe handles all payments
- **User Experience**: Stripe Checkout redirect
- **Supported Methods**: Credit/Debit cards, Apple Pay, Google Pay, PayPal

## Current Implementation Status

### ✅ Completed
1. **Payment Service** (`src/services/payment.service.ts`)
   - RevenueCat initialization
   - Platform detection (iOS/Android/Web)
   - Purchase flow for native platforms
   - Restore purchases functionality
   - Customer info retrieval

2. **Pricing Page** (`src/pages/PricingPage.tsx`)
   - Displays subscription plans
   - Integrates with RevenueCat for native platforms
   - Shows platform-specific messages
   - Handles purchase flow

3. **RevenueCat Webhook** (Already configured)
   - Supabase Edge Function receives RevenueCat events
   - Updates `subscriptions` table automatically
   - Handles subscription lifecycle events

### ⚠️ Pending (Web Platform)
1. **Stripe Integration for Web**
   - RevenueCat web SDK setup
   - Stripe Checkout integration
   - Web payment flow implementation

## Setup Instructions

### Step 1: Install Dependencies

```bash
npm install @revenuecat/purchases-capacitor
```

### Step 2: Configure Environment Variables

Add to `.env.local`:

```bash
# RevenueCat API Keys (get from RevenueCat Dashboard)
VITE_REVENUECAT_IOS_API_KEY=your_ios_api_key_here
VITE_REVENUECAT_ANDROID_API_KEY=your_android_api_key_here
VITE_REVENUECAT_WEB_API_KEY=your_web_api_key_here
```

### Step 3: Configure RevenueCat Products

In RevenueCat Dashboard:
1. Go to **Products** → **Your Products**
2. Ensure products match your plan IDs:
   - `pro_monthly` → Package identifier: `monthly`
   - `pro_annual` → Package identifier: `annual`
3. Configure entitlements:
   - Create entitlement: `pro`
   - Attach products to entitlement

### Step 4: Configure App Store Connect (iOS)

1. Create In-App Purchase subscriptions:
   - Monthly subscription: `pro_monthly`
   - Annual subscription: `pro_annual`
2. Set prices and availability
3. Submit for review

### Step 5: Configure Google Play Console (Android)

1. Create subscription products:
   - Monthly subscription: `pro_monthly`
   - Annual subscription: `pro_annual`
2. Set prices and availability
3. Activate products

### Step 6: Configure RevenueCat Webhook

1. In RevenueCat Dashboard → **Project Settings** → **Webhooks**
2. Add webhook URL: `https://your-supabase-project.supabase.co/functions/v1/revenuecat-webhook`
3. Select events to send:
   - `INITIAL_PURCHASE`
   - `RENEWAL`
   - `CANCELLATION`
   - `UNCANCELLATION`
   - `BILLING_ISSUE`
   - `PRODUCT_CHANGE`

## Payment Flow

### Native Platforms (iOS/Android)

```
User clicks "Upgrade Now"
    ↓
Initialize RevenueCat (if not already)
    ↓
Get available offerings from RevenueCat
    ↓
User selects plan (monthly/annual)
    ↓
Call RevenueCat purchasePackage()
    ↓
┌─────────────────────────────────────┐
│  Platform-specific payment sheet:   │
│  - iOS: App Store payment sheet      │
│  - Android: Google Play payment     │
└─────────────────────────────────────┘
    ↓
Payment processed by platform
    ↓
RevenueCat receives confirmation
    ↓
RevenueCat webhook → Supabase Edge Function
    ↓
Update subscriptions table
    ↓
App refreshes subscription status
    ↓
User sees Pro features unlocked
```

### Web Platform (Future Implementation)

```
User clicks "Upgrade Now"
    ↓
Redirect to Stripe Checkout
    ↓
User enters payment information
    ↓
Stripe processes payment
    ↓
RevenueCat receives confirmation
    ↓
RevenueCat webhook → Supabase Edge Function
    ↓
Update subscriptions table
    ↓
Redirect back to app
    ↓
User sees Pro features unlocked
```

## Multiple Payment Methods

### iOS
- ✅ Credit/Debit cards (via App Store)
- ✅ Apple Pay
- ✅ App Store credit
- ✅ Carrier billing (in some regions)

### Android
- ✅ Credit/Debit cards (via Google Play)
- ✅ Google Pay
- ✅ Play Store credit
- ✅ Carrier billing (in some regions)

### Web (When Implemented)
- ⏳ Credit/Debit cards (via Stripe)
- ⏳ Apple Pay (via Stripe)
- ⏳ Google Pay (via Stripe)
- ⏳ PayPal (via Stripe)

## Important Notes

1. **iOS App Store**: 
   - ⚠️ **MUST** use App Store In-App Purchases
   - ❌ Cannot use Stripe directly on iOS
   - ✅ RevenueCat handles this automatically

2. **Android**:
   - ⚠️ **MUST** use Google Play Billing
   - ❌ Cannot use Stripe directly on Android
   - ✅ RevenueCat handles this automatically

3. **Web**:
   - ✅ Can use Stripe directly
   - ⚠️ Requires RevenueCat web SDK setup (not yet implemented)
   - ⏳ Currently shows message to use native app

4. **RevenueCat**:
   - ✅ Unified API across all platforms
   - ✅ Handles platform-specific payment flows
   - ✅ Webhook keeps Supabase in sync

5. **Webhooks**:
   - ✅ Already configured in Supabase
   - ✅ Automatically updates `subscriptions` table
   - ✅ Handles subscription lifecycle events

## Testing

### iOS (Sandbox)
1. Create sandbox test account in App Store Connect
2. Sign out of App Store on device
3. Run app and attempt purchase
4. Sign in with sandbox account when prompted
5. Verify subscription in RevenueCat Dashboard

### Android (Test Track)
1. Upload app to Google Play Console (Internal Testing)
2. Add testers to test track
3. Test purchases with test accounts
4. Verify subscription in RevenueCat Dashboard

### Web (Future)
1. Use Stripe test mode
2. Test with test card numbers
3. Verify webhook receives events
4. Check Supabase database updates

## Troubleshooting

### "Payment system not initialized"
- Check environment variables are set
- Verify RevenueCat API keys are correct
- Check user is authenticated

### "Subscription plan not found"
- Verify products exist in RevenueCat Dashboard
- Check package identifiers match (`monthly`, `annual`)
- Ensure products are attached to entitlements

### "Purchase failed"
- Check network connection
- Verify App Store/Play Store account is signed in
- Check RevenueCat Dashboard for errors
- Review console logs for detailed error messages

### Web Platform Shows Error
- This is expected - web payments not yet implemented
- Users should use iOS or Android app for now
- Web integration requires additional Stripe setup

## Next Steps for Web Integration

1. Install RevenueCat web SDK (when available)
2. Set up Stripe account and products
3. Configure Stripe Checkout
4. Implement web purchase flow
5. Test web payment flow
6. Update PricingPage to support web purchases

## Support

For issues or questions:
- RevenueCat Documentation: https://docs.revenuecat.com
- Stripe Documentation: https://stripe.com/docs
- Contact: info@clarifyit.app

