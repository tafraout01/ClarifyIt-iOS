# RevenueCat & App Store Connect Setup Guide

This guide will help you set up your subscription products in both RevenueCat and App Store Connect to match the new pricing structure.

## Pricing Structure

- **Pro Monthly**: $14.99/month
- **Pro Annual**: $119/year (34% savings)
- **Premium Monthly**: $19.99/month
- **Premium Annual**: $199/year (17% savings)

## Step 1: App Store Connect Setup

### 1.1 Create In-App Purchase Products

1. Go to [App Store Connect](https://appstoreconnect.apple.com)
2. Navigate to your app → **Features** → **In-App Purchases**
3. Click **+** to create new subscriptions

#### Create Pro Monthly Subscription:
- **Type**: Auto-Renewable Subscription
- **Product ID**: `com.clarifyit.pro.monthly`
- **Reference Name**: Pro Monthly
- **Subscription Group**: Create new group "ClarifyIt Subscriptions" (or use existing)
- **Subscription Duration**: 1 Month
- **Price**: $14.99 USD
- **Display Name**: Pro Monthly
- **Description**: 
  ```
  Unlock Pro features: 6 Study Toolkits/month, 8 Math problems/month with diagrams, 6 Specialist Chat sessions/month, up to 50 flashcards & quiz questions per toolkit, audio transcription, priority processing, and dark mode.
  ```

#### Create Pro Annual Subscription:
- **Type**: Auto-Renewable Subscription
- **Product ID**: `com.clarifyit.pro.annual`
- **Reference Name**: Pro Annual
- **Subscription Group**: Same group as Pro Monthly
- **Subscription Duration**: 1 Year
- **Price**: $119.00 USD
- **Display Name**: Pro Annual
- **Description**: 
  ```
  Save 34% with annual Pro subscription. Includes all Pro features: 6 Study Toolkits/month, 8 Math problems/month with diagrams, 6 Specialist Chat sessions/month, up to 50 flashcards & quiz questions per toolkit, audio transcription, priority processing, and dark mode.
  ```

#### Create Premium Monthly Subscription:
- **Type**: Auto-Renewable Subscription
- **Product ID**: `com.clarifyit.premium.monthly`
- **Reference Name**: Premium Monthly
- **Subscription Group**: Same group as Pro subscriptions
- **Subscription Duration**: 1 Month
- **Price**: $19.99 USD
- **Display Name**: Premium Monthly
- **Description**: 
  ```
  Unlock Premium features: 12 Study Toolkits/month, 20 Math problems/month with priority processing, Unlimited Specialist Chat, up to 100 flashcards & quiz questions per toolkit, audio transcription, priority support, and advanced features.
  ```

#### Create Premium Annual Subscription:
- **Type**: Auto-Renewable Subscription
- **Product ID**: `com.clarifyit.premium.annual`
- **Reference Name**: Premium Annual
- **Subscription Group**: Same group as other subscriptions
- **Subscription Duration**: 1 Year
- **Price**: $199.00 USD
- **Display Name**: Premium Annual
- **Description**: 
  ```
  Save 17% with annual Premium subscription. Includes all Premium features: 12 Study Toolkits/month, 20 Math problems/month with priority processing, Unlimited Specialist Chat, up to 100 flashcards & quiz questions per toolkit, audio transcription, priority support, and advanced features.
  ```

### 1.2 Set Up Subscription Group Hierarchy

In the subscription group, set the order (if applicable):
1. Premium Annual ($199/year)
2. Premium Monthly ($19.99/month)
3. Pro Annual ($119/year)
4. Pro Monthly ($14.99/month)

### 1.3 Submit for Review

- Submit all 4 subscription products for App Review
- Make sure they're all in "Ready to Submit" status before testing

---

## Step 2: RevenueCat Setup

### 2.1 Create Products in RevenueCat

1. Go to [RevenueCat Dashboard](https://app.revenuecat.com)
2. Select your app
3. Navigate to **Products** → **Products**

#### Create Pro Monthly Product:
- **Identifier**: `com.clarifyit.pro.monthly`
- **Type**: Subscription
- **Store**: App Store
- **App Store Product ID**: `com.clarifyit.pro.monthly`
- **Price**: $14.99 USD

#### Create Pro Annual Product:
- **Identifier**: `com.clarifyit.pro.annual`
- **Type**: Subscription
- **Store**: App Store
- **App Store Product ID**: `com.clarifyit.pro.annual`
- **Price**: $119.00 USD

#### Create Premium Monthly Product:
- **Identifier**: `com.clarifyit.premium.monthly`
- **Type**: Subscription
- **Store**: App Store
- **App Store Product ID**: `com.clarifyit.premium.monthly`
- **Price**: $19.99 USD

#### Create Premium Annual Product:
- **Identifier**: `com.clarifyit.premium.annual`
- **Type**: Subscription
- **Store**: App Store
- **App Store Product ID**: `com.clarifyit.premium.annual`
- **Price**: $199.00 USD

### 2.2 Create Entitlements

1. Navigate to **Entitlements** → **Entitlements**

#### Create "pro" Entitlement:
- **Identifier**: `pro`
- **Display Name**: Pro Subscription
- **Attach Products**:
  - `com.clarifyit.pro.monthly`
  - `com.clarifyit.pro.annual`

#### Create "premium" Entitlement:
- **Identifier**: `premium`
- **Display Name**: Premium Subscription
- **Attach Products**:
  - `com.clarifyit.premium.monthly`
  - `com.clarifyit.premium.annual`

### 2.3 Create Offerings

1. Navigate to **Offerings** → **Offerings**
2. Edit the **Default** offering (or create a new one)

#### Create Packages:

**Package 1: Pro Monthly**
- **Identifier**: `$rc_monthly`
- **Package Type**: Monthly
- **Product**: `com.clarifyit.pro.monthly`
- **Entitlement**: `pro`

**Package 2: Pro Annual**
- **Identifier**: `$rc_annual`
- **Package Type**: Annual
- **Product**: `com.clarifyit.pro.annual`
- **Entitlement**: `pro`

**Package 3: Premium Monthly**
- **Identifier**: `$rc_premium_monthly`
- **Package Type**: Monthly
- **Product**: `com.clarifyit.premium.monthly`
- **Entitlement**: `premium`

**Package 4: Premium Annual**
- **Identifier**: `$rc_premium_annual`
- **Package Type**: Annual
- **Product**: `com.clarifyit.premium.annual`
- **Entitlement**: `premium`

### 2.4 Verify Package Identifiers Match Code

Your code expects these package identifiers:
- ✅ `$rc_monthly` → Pro Monthly
- ✅ `$rc_annual` → Pro Annual
- ✅ `$rc_premium_monthly` → Premium Monthly
- ✅ `$rc_premium_annual` → Premium Annual

Make sure these match exactly in RevenueCat!

---

## Step 3: Verification Checklist

### App Store Connect:
- [ ] All 4 subscription products created
- [ ] Product IDs match: `com.clarifyit.pro.monthly`, `com.clarifyit.pro.annual`, `com.clarifyit.premium.monthly`, `com.clarifyit.premium.annual`
- [ ] Prices set correctly: $14.99, $119, $19.99, $199
- [ ] All products in same subscription group
- [ ] All products submitted for review

### RevenueCat:
- [ ] All 4 products created with matching App Store Product IDs
- [ ] Two entitlements created: `pro` and `premium`
- [ ] Products attached to correct entitlements
- [ ] Offering created with 4 packages
- [ ] Package identifiers match: `$rc_monthly`, `$rc_annual`, `$rc_premium_monthly`, `$rc_premium_annual`

### Code Verification:
- [ ] Package identifiers in `PricingPage.tsx` match RevenueCat
- [ ] `mapEntitlementToTier` function handles both `pro` and `premium` entitlements
- [ ] Subscription tier types include `premium_monthly` and `premium_annual`

---

## Step 4: Testing

### Sandbox Testing:
1. Create a sandbox tester account in App Store Connect
2. Sign out of your Apple ID on the test device
3. Test purchases using sandbox account
4. Verify:
   - Pro Monthly purchase works
   - Pro Annual purchase works
   - Premium Monthly purchase works
   - Premium Annual purchase works
   - Entitlements are correctly granted
   - Subscription status shows correctly in app

### Testing Checklist:
- [ ] Pro Monthly purchase completes successfully
- [ ] Pro Annual purchase completes successfully
- [ ] Premium Monthly purchase completes successfully
- [ ] Premium Annual purchase completes successfully
- [ ] App correctly identifies subscription tier after purchase
- [ ] Features unlock based on tier
- [ ] Restore purchases works correctly
- [ ] Subscription status persists across app restarts

---

## Troubleshooting

### Common Issues:

1. **Package not found error**
   - Verify package identifiers match exactly (case-sensitive)
   - Check that packages are in the active offering
   - Ensure offering is set as "Default"

2. **Entitlement not granted**
   - Verify product is attached to entitlement in RevenueCat
   - Check that product ID matches App Store Connect
   - Ensure subscription is active in App Store Connect

3. **Price mismatch**
   - Verify prices in both App Store Connect and RevenueCat
   - RevenueCat should pull prices from App Store, but verify they match

4. **Subscription not recognized**
   - Check `mapEntitlementToTier` function handles all product IDs
   - Verify entitlement identifiers match: `pro` and `premium`

---

## Product ID Reference

| Plan | App Store Product ID | RevenueCat Product ID | Package Identifier | Entitlement |
|------|---------------------|----------------------|-------------------|------------|
| Pro Monthly | `com.clarifyit.pro.monthly` | `com.clarifyit.pro.monthly` | `$rc_monthly` | `pro` |
| Pro Annual | `com.clarifyit.pro.annual` | `com.clarifyit.pro.annual` | `$rc_annual` | `pro` |
| Premium Monthly | `com.clarifyit.premium.monthly` | `com.clarifyit.premium.monthly` | `$rc_premium_monthly` | `premium` |
| Premium Annual | `com.clarifyit.premium.annual` | `com.clarifyit.premium.annual` | `$rc_premium_annual` | `premium` |

---

## Next Steps

After setup:
1. Test all subscription flows in sandbox
2. Verify pricing displays correctly in app
3. Test restore purchases functionality
4. Submit app update with new subscription products
5. Monitor RevenueCat dashboard for purchase events


