# Quick Setup Checklist

Use this checklist to ensure everything is configured correctly.

## App Store Connect Products

- [ ] **Pro Monthly**
  - Product ID: `com.clarifyit.pro.monthly`
  - Price: $14.99 USD
  - Duration: 1 Month
  - Status: Ready to Submit

- [ ] **Pro Annual**
  - Product ID: `com.clarifyit.pro.annual`
  - Price: $119.00 USD
  - Duration: 1 Year
  - Status: Ready to Submit

- [ ] **Premium Monthly**
  - Product ID: `com.clarifyit.premium.monthly`
  - Price: $19.99 USD
  - Duration: 1 Month
  - Status: Ready to Submit

- [ ] **Premium Annual**
  - Product ID: `com.clarifyit.premium.annual`
  - Price: $199.00 USD
  - Duration: 1 Year
  - Status: Ready to Submit

- [ ] All products in same subscription group
- [ ] All products submitted for App Review

## RevenueCat Products

- [ ] **Pro Monthly Product**
  - Identifier: `com.clarifyit.pro.monthly`
  - App Store Product ID: `com.clarifyit.pro.monthly`
  - Attached to `pro` entitlement

- [ ] **Pro Annual Product**
  - Identifier: `com.clarifyit.pro.annual`
  - App Store Product ID: `com.clarifyit.pro.annual`
  - Attached to `pro` entitlement

- [ ] **Premium Monthly Product**
  - Identifier: `com.clarifyit.premium.monthly`
  - App Store Product ID: `com.clarifyit.premium.monthly`
  - Attached to `premium` entitlement

- [ ] **Premium Annual Product**
  - Identifier: `com.clarifyit.premium.annual`
  - App Store Product ID: `com.clarifyit.premium.annual`
  - Attached to `premium` entitlement

## RevenueCat Entitlements

- [ ] **`pro` Entitlement**
  - Products: `com.clarifyit.pro.monthly`, `com.clarifyit.pro.annual`

- [ ] **`premium` Entitlement**
  - Products: `com.clarifyit.premium.monthly`, `com.clarifyit.premium.annual`

## RevenueCat Offering Packages

- [ ] **Package: `$rc_monthly`**
  - Product: `com.clarifyit.pro.monthly`
  - Entitlement: `pro`
  - Type: Monthly

- [ ] **Package: `$rc_annual`**
  - Product: `com.clarifyit.pro.annual`
  - Entitlement: `pro`
  - Type: Annual

- [ ] **Package: `$rc_premium_monthly`**
  - Product: `com.clarifyit.premium.monthly`
  - Entitlement: `premium`
  - Type: Monthly

- [ ] **Package: `$rc_premium_annual`**
  - Product: `com.clarifyit.premium.annual`
  - Entitlement: `premium`
  - Type: Annual

## Code Verification

- [ ] Package identifiers in `PricingPage.tsx` match RevenueCat
- [ ] `mapEntitlementToTier` handles all product IDs correctly
- [ ] Subscription tier types include `premium_monthly` and `premium_annual`

## Testing

- [ ] Sandbox tester account created
- [ ] Pro Monthly purchase tested
- [ ] Pro Annual purchase tested
- [ ] Premium Monthly purchase tested
- [ ] Premium Annual purchase tested
- [ ] Restore purchases tested
- [ ] Subscription status persists correctly

## Final Steps

- [ ] All products approved in App Store Connect
- [ ] App update submitted with new subscription products
- [ ] Monitor RevenueCat dashboard for purchase events


