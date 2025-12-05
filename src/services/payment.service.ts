import { Capacitor } from '@capacitor/core'
import { supabase } from '../lib/supabase'
import { debugLog, debugError, debugWarn } from '../utils/debug'

// Export types for use in other files
export type CustomerInfo = {
  entitlements: {
    active: Record<string, {
      identifier: string
      productIdentifier: string
      isActive: boolean
      willRenew: boolean
      periodType: string
      latestPurchaseDate: string
      originalPurchaseDate: string
      expirationDate: string | null
      store: string
      unsubscribeDetectedAt: string | null
      billingIssueDetectedAt: string | null
    }>
    all: Record<string, any>
  }
  activeSubscriptions: string[]
  allPurchasedProductIdentifiers: string[]
  allExpirationDates?: Record<string, string | number> // Expiration dates by product ID
  nonSubscriptionTransactions: any[]
  firstSeen: string
  originalAppUserId: string
  managementURL: string | null
  requestDate: string
}

export type Offering = {
  identifier: string
  serverDescription: string
  metadata: Record<string, any>
  availablePackages: Package[]
  lifetime: Package | null
  annual: Package | null
  sixMonth: Package | null
  threeMonth: Package | null
  twoMonth: Package | null
  monthly: Package | null
  weekly: Package | null
}

export type Package = {
  identifier: string
  packageType: string
  product: {
    identifier: string
    description: string
    title: string
    price: number
    priceString: string
    currencyCode: string
    introPrice: any
    discounts: any[]
  }
  offeringIdentifier: string
}

// Platform-specific RevenueCat initialization
let Purchases: any = null
let isInitialized = false

async function getRevenueCatSDK() {
  debugLog('[Payment] getRevenueCatSDK called, Purchases cached:', Purchases ? 'YES' : 'NO')
  
  if (Purchases) {
    debugLog('[Payment] Returning cached Purchases SDK')
    debugLog('[Payment] SDK object type:', typeof Purchases)
    debugLog('[Payment] SDK is object:', Purchases !== null && typeof Purchases === 'object' ? 'YES' : 'NO')
    debugLog('[Payment] About to return SDK, value exists:', Purchases ? 'YES' : 'NO')
    
    // Return directly - async function automatically wraps in Promise
    // Adding explicit logging to track the return
    debugLog('[Payment] Returning cached Purchases directly (async wraps it)')
    debugLog('[Payment] Purchases value type:', typeof Purchases)
    debugLog('[Payment] Purchases is truthy:', !!Purchases)
    return Purchases
  }

  if (Capacitor.isNativePlatform()) {
    debugLog('[Payment] Native platform detected, importing @revenuecat/purchases-capacitor...')
    // Use explicit Promise wrapper to ensure proper resolution in Capacitor WebView
    return new Promise(async (resolve) => {
      try {
        const importStartTime = Date.now()
        const { Purchases: PurchasesCapacitor } = await import('@revenuecat/purchases-capacitor')
        const importDuration = Date.now() - importStartTime
        debugLog('[Payment] Import completed in', importDuration, 'ms')
        debugLog('[Payment] Import successful, PurchasesCapacitor:', PurchasesCapacitor ? 'LOADED' : 'NULL')
        
        if (!PurchasesCapacitor) {
          debugError('[Payment] PurchasesCapacitor is null after import')
          resolve(null)
          return
        }
        
        Purchases = PurchasesCapacitor
        debugLog('[Payment] SDK cached successfully')
        debugLog('[Payment] Explicitly resolving promise with Purchases')
        resolve(Purchases)
        debugLog('[Payment] Promise resolved successfully!')
      } catch (importError) {
        debugError('[Payment] Failed to import RevenueCat SDK:', importError)
        debugError('[Payment] Import error details:', JSON.stringify(importError, null, 2))
        if (importError instanceof Error) {
          debugError('[Payment] Import error message:', importError.message)
          debugError('[Payment] Import error stack:', importError.stack)
        }
        resolve(null)
      }
    })
  } else {
    // For web, we'll use a simplified approach
    // RevenueCat web integration typically requires server-side setup
    // For now, we'll create a mock that can be replaced with full integration
      debugWarn('[Payment] Web platform detected. Full RevenueCat web integration requires additional setup.')
    // Return null for web - we'll handle this differently
    return null
  }
}

// Initialize RevenueCat based on platform
export async function initializeRevenueCat(): Promise<boolean> {
  debugLog('[Payment] initializeRevenueCat called, isInitialized:', isInitialized)
  if (isInitialized) {
    debugLog('[Payment] Already initialized, returning true')
    return true
  }

  try {
    debugLog('[Payment] Getting current user from Supabase...')
    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      debugError('[Payment] User not authenticated')
      return false
    }
    debugLog('[Payment] User authenticated:', user.id)

    debugLog('[Payment] Loading RevenueCat SDK...')
    debugLog('[Payment] About to call getRevenueCatSDK()...')
    let PurchasesSDK: any = null
    try {
      debugLog('[Payment] Calling getRevenueCatSDK() now...')
      // Check if SDK is already cached - if so, use it directly
      if (Purchases) {
        debugLog('[Payment] SDK already cached, using directly')
        PurchasesSDK = Purchases
      } else {
        debugLog('[Payment] SDK not cached, loading SDK...')
        // Load SDK without timeout - it should load quickly
        // The timeout was causing issues even when SDK was loading correctly
        PurchasesSDK = await getRevenueCatSDK()
        debugLog('[Payment] SDK loaded:', PurchasesSDK ? 'YES' : 'NO')
      }
      debugLog('[Payment] ✅ getRevenueCatSDK() returned successfully!')
      debugLog('[Payment] SDK loaded:', PurchasesSDK ? 'YES' : 'NO')
      debugLog('[Payment] SDK type:', typeof PurchasesSDK)
      debugLog('[Payment] SDK value:', PurchasesSDK ? 'NOT NULL' : 'NULL')
      debugLog('[Payment] SDK has configure method:', PurchasesSDK && typeof PurchasesSDK.configure === 'function' ? 'YES' : 'NO')
    } catch (sdkError: any) {
      debugError('[Payment] Error loading SDK:', sdkError)
      debugError('[Payment] Error type:', typeof sdkError)
      debugError('[Payment] Error constructor:', sdkError?.constructor?.name)
      debugError('[Payment] Error message:', sdkError?.message)
      debugError('[Payment] Error name:', sdkError?.name)
      debugError('[Payment] Error stack:', sdkError?.stack)
      debugError('[Payment] Error toString:', String(sdkError))
      try {
        debugError('[Payment] SDK error details (JSON):', JSON.stringify(sdkError, null, 2))
      } catch (jsonError) {
        debugError('[Payment] Could not stringify error:', jsonError)
      }
      debugError('[Payment] Error keys:', sdkError ? Object.keys(sdkError) : 'NULL')
      return false
    }
    
    if (!PurchasesSDK) {
      debugError('[Payment] RevenueCat SDK failed to load - cannot initialize')
      return false
    }

    // Get API key based on platform
    const platform = Capacitor.getPlatform()
    debugLog('[Payment] Platform detected:', platform)
    
    let apiKey: string | undefined
    if (platform === 'ios') {
      apiKey = import.meta.env.VITE_REVENUECAT_IOS_API_KEY
      debugLog('[Payment] iOS API key found:', apiKey ? `${apiKey.substring(0, 10)}...` : 'NO')
    } else if (platform === 'android') {
      apiKey = import.meta.env.VITE_REVENUECAT_ANDROID_API_KEY
      debugLog('[Payment] Android API key found:', apiKey ? `${apiKey.substring(0, 10)}...` : 'NO')
    } else {
      apiKey = import.meta.env.VITE_REVENUECAT_WEB_API_KEY
      debugLog('[Payment] Web API key found:', apiKey ? `${apiKey.substring(0, 10)}...` : 'NO')
    }

    if (!apiKey) {
      debugError('[Payment] RevenueCat API key not found for platform:', platform)
      debugError('[Payment] Available env vars:', Object.keys(import.meta.env).filter(k => k.includes('REVENUECAT')))
      return false
    }

    // Configure RevenueCat (only for native platforms)
    if (!Capacitor.isNativePlatform()) {
      debugWarn('[Payment] Web platform: RevenueCat requires server-side integration. Using fallback.')
      // For web, we'll need to implement Stripe Checkout directly
      // This is a placeholder - full implementation requires Stripe integration
      isInitialized = true
      return true
    }

    // Capacitor plugin initialization for iOS/Android
    debugLog('[Payment] Configuring RevenueCat SDK...')
    await PurchasesSDK.configure({
      apiKey,
      appUserID: user.id, // Use Supabase user ID
    })
    debugLog('[Payment] SDK configured successfully')

    // Set user attributes
    debugLog('[Payment] Setting user attributes...')
    await PurchasesSDK.setAttributes({
      email: user.email || '',
      user_id: user.id,
    })
    debugLog('[Payment] User attributes set')

    isInitialized = true
    debugLog('[Payment] RevenueCat initialized successfully for platform:', Capacitor.getPlatform())
    return true
  } catch (error) {
    debugError('[Payment] Error initializing RevenueCat:', error)
    debugError('[Payment] Error details:', JSON.stringify(error, null, 2))
    return false
  }
}

// Get available offerings (subscription plans)
export async function getOfferings(): Promise<Offering | null> {
  debugLog('[Payment] getOfferings called, isInitialized:', isInitialized)
  try {
    if (!isInitialized) {
      debugLog('[Payment] Not initialized, initializing now...')
      const initialized = await initializeRevenueCat()
      if (!initialized) {
        debugError('[Payment] Initialization failed, returning null')
        return null
      }
    }

    // For web, return null (will use fallback pricing)
    if (!Capacitor.isNativePlatform()) {
      debugLog('[Payment] Not native platform, returning null')
      return null
    }

    debugLog('[Payment] Getting SDK instance...')

    // Workaround for WebView continuation bug: use cached Purchases directly if available
    // This bypasses the Promise when Purchases is already cached, avoiding the continuation issue
    let PurchasesSDK: any = null

    if (Purchases) {
      debugLog('[Payment] Using cached Purchases directly (bypassing Promise to avoid WebView bug)')
      PurchasesSDK = Purchases
    } else {
      debugLog('[Payment] Purchases not cached, awaiting getRevenueCatSDK()...')
      try {
        PurchasesSDK = await getRevenueCatSDK()
        debugLog('[Payment] ✅ SDK received from await:', PurchasesSDK ? 'YES' : 'NO')
      } catch (error) {
        debugError('[Payment] Error getting SDK:', error)
        return null
      }
    }

    debugLog('[Payment] SDK type:', typeof PurchasesSDK)
    debugLog('[Payment] SDK has getOfferings method:', PurchasesSDK && typeof (PurchasesSDK as any).getOfferings === 'function' ? 'YES' : 'NO')
    
    if (!PurchasesSDK) {
      debugError('[Payment] SDK not available')
      return null
    }

    debugLog('[Payment] ✅ SDK check passed, proceeding to fetch offerings...')
    debugLog('[Payment] Fetching offerings from RevenueCat...')
    debugLog('[Payment] About to call PurchasesSDK.getOfferings()...')
    
    let offerings: any
    try {
      offerings = await (PurchasesSDK as any).getOfferings()
      debugLog('[Payment] PurchasesSDK.getOfferings() resolved')
    } catch (getOfferingsError) {
      debugError('[Payment] PurchasesSDK.getOfferings() rejected:', getOfferingsError)
      throw getOfferingsError
    }
    
    debugLog('[Payment] Offerings received:', offerings ? 'YES' : 'NO')
    debugLog('[Payment] Offerings type:', typeof offerings)
    debugLog('[Payment] Offerings keys:', offerings ? Object.keys(offerings) : 'NULL')
    debugLog('[Payment] Current offering:', offerings?.current ? 'YES' : 'NO')
    
    if (offerings?.current) {
      debugLog('[Payment] Current offering identifier:', offerings.current.identifier)
      debugLog('[Payment] Available packages:', offerings.current.availablePackages?.length || 0)
      debugLog('[Payment] Package identifiers:', offerings.current.availablePackages?.map((p: any) => p.identifier) || [])
    } else {
      debugError('[Payment] No current offering available')
      debugError('[Payment] Offerings structure:', JSON.stringify(offerings, null, 2))
    }
    
    return offerings?.current as Offering || null
  } catch (error) {
    debugError('[Payment] Error getting offerings:', error)
    debugError('[Payment] Offerings error details:', JSON.stringify(error, null, 2))
    return null
  }
}

// Purchase a subscription package
export async function purchasePackage(packageToPurchase: Package): Promise<{
  success: boolean
  customerInfo?: CustomerInfo
  error?: string
}> {
  debugLog('[Payment] purchasePackage called')
  debugLog('[Payment] Package identifier:', packageToPurchase.identifier)
  debugLog('[Payment] Package product ID:', packageToPurchase.product.identifier)
  
  try {
    if (!isInitialized) {
      debugLog('[Payment] Not initialized, initializing...')
      const initialized = await initializeRevenueCat()
      if (!initialized) {
        return { success: false, error: 'Payment system not initialized' }
      }
    }

    // For web, redirect to Stripe Checkout (to be implemented)
    if (!Capacitor.isNativePlatform()) {
      return {
        success: false,
        error: 'Web payments require Stripe Checkout integration. Please use the native app for purchases.',
      }
    }

    debugLog('[Payment] Getting SDK for purchase...')
    
    // Use cached Purchases directly if available (same workaround as getOfferings)
    // This bypasses the Promise when Purchases is cached, avoiding the WebView continuation bug
    let PurchasesSDK: any = null

    if (Purchases) {
      debugLog('[Payment] Using cached Purchases directly for purchase (bypassing Promise)')
      PurchasesSDK = Purchases
    } else {
      debugLog('[Payment] Purchases not cached, awaiting getRevenueCatSDK()...')
      try {
        PurchasesSDK = await getRevenueCatSDK()
        debugLog('[Payment] ✅ SDK received from await:', PurchasesSDK ? 'YES' : 'NO')
      } catch (error) {
        debugError('[Payment] Error getting SDK for purchase:', error)
        return { success: false, error: 'Payment SDK not available' }
      }
    }

    if (!PurchasesSDK) {
      debugError('[Payment] SDK not available')
      return { success: false, error: 'Payment SDK not available' }
    }

    debugLog('[Payment] Calling PurchasesSDK.purchasePackage...')
    const { customerInfo } = await (PurchasesSDK as any).purchasePackage({
      aPackage: packageToPurchase,
    })
    
    debugLog('[Payment] Purchase completed successfully')
    debugLog('[Payment] Customer info received:', customerInfo ? 'YES' : 'NO')
    
    return {
      success: true,
      customerInfo: customerInfo as CustomerInfo,
    }
  } catch (error: any) {
    debugError('[Payment] Purchase error:', error)
    debugError('[Payment] Purchase error code:', error.code)
    debugError('[Payment] Purchase error message:', error.message)
    debugError('[Payment] Purchase error userCancelled:', error.userCancelled)
    
    if (error.userCancelled || error.code === 'PURCHASE_CANCELLED') {
      return { success: false, error: 'Purchase cancelled' }
    }
    
    return {
      success: false,
      error: error.message || 'Purchase failed. Please try again.',
    }
  }
}

// Restore purchases (for users who already purchased)
export async function restorePurchases(): Promise<{
  success: boolean
  customerInfo?: CustomerInfo
  error?: string
}> {
  try {
    if (!isInitialized) {
      const initialized = await initializeRevenueCat()
      if (!initialized) {
        return { success: false, error: 'Payment system not initialized' }
      }
    }

    // Only available on native platforms
    if (!Capacitor.isNativePlatform()) {
      return {
        success: false,
        error: 'Restore purchases is only available on native platforms.',
      }
    }

    const PurchasesSDK = await getRevenueCatSDK()
    if (!PurchasesSDK) {
      return { success: false, error: 'Payment SDK not available' }
    }

    const customerInfo = await (PurchasesSDK as any).restorePurchases()
    return {
      success: true,
      customerInfo: customerInfo as CustomerInfo,
    }
  } catch (error: any) {
    console.error('[Payment] Restore error:', error)
    return {
      success: false,
      error: error.message || 'Restore failed. Please try again.',
    }
  }
}

// Get current customer info
export async function getCustomerInfo(): Promise<CustomerInfo | null> {
  try {
    if (!isInitialized) {
      const initialized = await initializeRevenueCat()
      if (!initialized) return null
    }

    // Only available on native platforms
    if (!Capacitor.isNativePlatform()) {
      return null
    }

    const PurchasesSDK = await getRevenueCatSDK()
    if (!PurchasesSDK) return null

    const customerInfo = await (PurchasesSDK as any).getCustomerInfo()
    return customerInfo as CustomerInfo
  } catch (error) {
    console.error('[Payment] Error getting customer info:', error)
    return null
  }
}

// Map RevenueCat entitlement to subscription tier
export function mapEntitlementToTier(customerInfo: CustomerInfo | null): 'free' | 'pro_monthly' | 'pro_annual' | 'premium_monthly' | 'premium_annual' {
  if (!customerInfo) {
    debugLog('[Payment] mapEntitlementToTier: No customerInfo provided')
    return 'free'
  }

  // Log the structure to debug in Sandbox/TestFlight
  console.log('[Payment] mapEntitlementToTier: CustomerInfo structure:', {
    hasEntitlements: !!customerInfo.entitlements,
    activeEntitlements: customerInfo.entitlements?.active ? Object.keys(customerInfo.entitlements.active) : [],
    activeSubscriptions: customerInfo.activeSubscriptions || [],
    allPurchasedProducts: customerInfo.allPurchasedProductIdentifiers || [],
    allExpirationDates: customerInfo.allExpirationDates || {}
  })

  // Helper to find entitlement by case-insensitive key
  const findEntitlement = (key: string) => {
    if (!customerInfo.entitlements?.active) return null
    const lowerKey = key.toLowerCase()
    for (const [entitlementKey, entitlement] of Object.entries(customerInfo.entitlements.active)) {
      if (entitlementKey.toLowerCase() === lowerKey) {
        return entitlement
      }
    }
    return null
  }

  // Check for active Premium entitlement first (higher priority = Premium over Pro)
  const premiumEntitlement = findEntitlement('premium')
  if (premiumEntitlement && premiumEntitlement.isActive) {
    const productId = premiumEntitlement.productIdentifier.toLowerCase()
    debugLog('[Payment] mapEntitlementToTier: Found premium entitlement, productId:', productId)
    // Handle App Store Connect Product IDs: com.clarifyit.premium.annual and com.clarifyit.premium.monthly
    if (productId === 'com.clarifyit.premium.annual' || 
        productId.includes('annual') || 
        productId.includes('year')) {
      return 'premium_annual'
    } else if (productId === 'com.clarifyit.premium.monthly' || 
               productId.startsWith('com.clarifyit.premium.monthly') ||
               productId.includes('monthly') || 
               productId.includes('month')) {
      return 'premium_monthly'
    }
    // Default to monthly if we can't determine
    return 'premium_monthly'
  }

  // Check for active Pro entitlement
  const proEntitlement = findEntitlement('pro')
  
  // IMPORTANT: Even if Pro entitlement is found, check for Premium products first
  // This handles the case where user upgrades from Pro to Premium but Pro entitlement is still active
  const activeSubs = customerInfo.activeSubscriptions || []
  const allPurchasedProducts = customerInfo.allPurchasedProductIdentifiers || []
  const expirationDates = customerInfo.allExpirationDates || {}
  
  console.log('[Payment] mapEntitlementToTier: Checking for Premium products before Pro...', {
    activeSubs,
    allPurchasedProducts,
    hasExpirationDates: !!expirationDates
  })
  
  // Check if there's a Premium product in active subscriptions or all purchased products
  // Prioritize Premium over Pro even if Pro entitlement is active
  const premiumProducts = [...activeSubs, ...allPurchasedProducts].filter(prod => {
    const prodLower = prod.toLowerCase()
    return prodLower.includes('premium')
  })
  
  console.log('[Payment] mapEntitlementToTier: Premium products found:', premiumProducts)
  
  if (premiumProducts.length > 0) {
    debugLog('[Payment] mapEntitlementToTier: Processing Premium products, checking expiration dates...')
    // Find Premium product with latest expiration date
    let latestPremiumExpiration: number = 0
    let latestPremiumProduct: string | null = null
    
    for (const productId of premiumProducts) {
      const expiration = expirationDates[productId]
      if (expiration) {
        const expirationMs = typeof expiration === 'string' 
          ? new Date(expiration).getTime() 
          : (typeof expiration === 'number' ? expiration : 0)
        
        if (expirationMs > latestPremiumExpiration) {
          latestPremiumExpiration = expirationMs
          latestPremiumProduct = productId
        }
      }
    }
    
    if (latestPremiumProduct) {
      const prodLower = latestPremiumProduct.toLowerCase()
      debugLog('[Payment] mapEntitlementToTier: Found Premium product (prioritizing over Pro):', latestPremiumProduct)
      
      if (prodLower === 'com.clarifyit.premium.annual' ||
          (prodLower.includes('premium') && (prodLower.includes('annual') || prodLower.includes('year')))) {
        debugLog('[Payment] mapEntitlementToTier: Returning premium_annual (Premium prioritized over Pro)')
        return 'premium_annual'
      }
      
      if (prodLower === 'com.clarifyit.premium.monthly' ||
          (prodLower.includes('premium') && prodLower.includes('monthly'))) {
        debugLog('[Payment] mapEntitlementToTier: Returning premium_monthly (Premium prioritized over Pro)')
        return 'premium_monthly'
      }
    } else {
      // No expiration date, but Premium product exists - check product ID directly
      debugLog('[Payment] mapEntitlementToTier: No expiration dates found, checking Premium products by ID...')
      const premiumMonthly = premiumProducts.find(p => {
        const prodLower = p.toLowerCase()
        return prodLower === 'com.clarifyit.premium.monthly' || 
               (prodLower.includes('premium') && prodLower.includes('monthly'))
      })
      
      const premiumAnnual = premiumProducts.find(p => {
        const prodLower = p.toLowerCase()
        return prodLower === 'com.clarifyit.premium.annual' ||
               (prodLower.includes('premium') && (prodLower.includes('annual') || prodLower.includes('year')))
      })
      
      debugLog('[Payment] mapEntitlementToTier: Premium products by ID:', { premiumMonthly, premiumAnnual })
      
      if (premiumAnnual) {
        debugLog('[Payment] mapEntitlementToTier: Returning premium_annual (Premium prioritized over Pro)')
        return 'premium_annual'
      }
      
      if (premiumMonthly) {
        debugLog('[Payment] mapEntitlementToTier: Returning premium_monthly (Premium prioritized over Pro)')
        return 'premium_monthly'
      }
    }
  } else {
    debugLog('[Payment] mapEntitlementToTier: No Premium products found, proceeding to Pro check')
  }
  
  // Only return Pro if no Premium products found
  if (proEntitlement && proEntitlement.isActive) {
    const productId = proEntitlement.productIdentifier.toLowerCase()
    debugLog('[Payment] mapEntitlementToTier: Found pro entitlement, productId:', productId)
    // Determine if it's monthly or annual based on product identifier
    if (productId === 'com.clarifyit.pro.annual' || 
        productId.includes('annual') || 
        productId.includes('year')) {
      return 'pro_annual'
    } else if (productId === 'com.clarifyit.pro.monthly' || 
               productId.startsWith('com.clarifyit.pro.monthly') ||
               productId.includes('monthly') || 
               productId.includes('month')) {
      return 'pro_monthly'
    }
    // Default to monthly if we can't determine
    return 'pro_monthly'
  }

  // FALLBACK: If entitlements aren't configured (common in Sandbox/TestFlight),
  // check activeSubscriptions and use expiration dates to find the most recent/longest subscription
  console.log('[Payment] mapEntitlementToTier: No entitlements found, using fallback to check active subscriptions')
  
  // If we have active subscriptions, prioritize by expiration date (longest = most recent purchase)
  if (activeSubs.length > 0) {
    // Find subscription with latest expiration date (most recent purchase)
    let latestExpiration: number = 0
    let latestProduct: string | null = null
    
    for (const productId of activeSubs) {
      const expiration = expirationDates[productId]
      if (expiration) {
        const expirationMs = typeof expiration === 'string' 
          ? new Date(expiration).getTime() 
          : (typeof expiration === 'number' ? expiration : 0)
        
        if (expirationMs > latestExpiration) {
          latestExpiration = expirationMs
          latestProduct = productId
        }
      }
    }
    
    if (latestProduct) {
      const prodLower = latestProduct.toLowerCase()
      debugLog('[Payment] mapEntitlementToTier: Found latest active subscription:', latestProduct)
      
      // Check Premium first
      if (prodLower === 'com.clarifyit.premium.annual' ||
          (prodLower.includes('premium') && (prodLower.includes('annual') || prodLower.includes('year')))) {
        debugLog('[Payment] mapEntitlementToTier: Found premium_annual via active subscription')
        return 'premium_annual'
      }
      
      if (prodLower === 'com.clarifyit.premium.monthly' ||
          (prodLower.includes('premium') && prodLower.includes('monthly'))) {
        debugLog('[Payment] mapEntitlementToTier: Found premium_monthly via active subscription')
        return 'premium_monthly'
      }
      
      // Check Pro
      if (prodLower === 'com.clarifyit.pro.annual' ||
          (prodLower.includes('pro') && !prodLower.includes('premium') && (prodLower.includes('annual') || prodLower.includes('year')))) {
        debugLog('[Payment] mapEntitlementToTier: Found pro_annual via active subscription')
        return 'pro_annual'
      }
      
      if (prodLower === 'com.clarifyit.pro.monthly' || prodLower.startsWith('com.clarifyit.pro.monthly') ||
          (prodLower.includes('pro') && !prodLower.includes('premium') && prodLower.includes('monthly'))) {
        debugLog('[Payment] mapEntitlementToTier: Found pro_monthly via active subscription')
        return 'pro_monthly'
      }
    }
  }
  
  // Final fallback: check allPurchasedProductIdentifiers (but prioritize Premium)
  const allProducts = customerInfo.allPurchasedProductIdentifiers || []
  console.log('[Payment] mapEntitlementToTier: Checking all purchased products:', allProducts)
  
  // Check for Premium Annual (highest priority)
  const hasPremiumAnnual = allProducts.some(prod => {
    const prodLower = prod.toLowerCase()
    return prodLower === 'com.clarifyit.premium.annual' ||
           (prodLower.includes('premium') && (prodLower.includes('annual') || prodLower.includes('year')))
  })
  
  if (hasPremiumAnnual) {
    debugLog('[Payment] mapEntitlementToTier: Found premium_annual via product ID fallback')
    return 'premium_annual'
  }
  
  // Check for Premium Monthly
  const hasPremiumMonthly = allProducts.some(prod => {
    const prodLower = prod.toLowerCase()
    return prodLower === 'com.clarifyit.premium.monthly' ||
           (prodLower.includes('premium') && prodLower.includes('monthly'))
  })
  
  if (hasPremiumMonthly) {
    debugLog('[Payment] mapEntitlementToTier: Found premium_monthly via product ID fallback')
    return 'premium_monthly'
  }

  // Check for Pro Annual
  const hasProAnnual = allProducts.some(prod => {
    const prodLower = prod.toLowerCase()
    return prodLower === 'com.clarifyit.pro.annual' ||
           (prodLower.includes('pro') && !prodLower.includes('premium') && (prodLower.includes('annual') || prodLower.includes('year')))
  })
  
  if (hasProAnnual) {
    debugLog('[Payment] mapEntitlementToTier: Found pro_annual via product ID fallback')
    return 'pro_annual'
  }
  
  // Check for Pro Monthly
  const hasProMonthly = allProducts.some(prod => {
    const prodLower = prod.toLowerCase()
    return (prodLower === 'com.clarifyit.pro.monthly' || prodLower.startsWith('com.clarifyit.pro.monthly')) ||
           (prodLower.includes('pro') && !prodLower.includes('premium') && prodLower.includes('monthly'))
  })
  
  if (hasProMonthly) {
    debugLog('[Payment] mapEntitlementToTier: Found pro_monthly via product ID fallback')
    return 'pro_monthly'
  }

  console.log('[Payment] mapEntitlementToTier: No active subscription found, returning free')
  return 'free'
}

