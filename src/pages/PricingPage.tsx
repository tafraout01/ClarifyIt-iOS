import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { useAppState } from '../context/AppState'
import { initializeRevenueCat, getOfferings, purchasePackage, restorePurchases, mapEntitlementToTier } from '../services/payment.service'
import type { Offering } from '../services/payment.service'
import { supabase } from '../lib/supabase'
import * as db from '../services/database.service'
import { handleError } from '../utils/errorHandler'
import { debugLog, debugError, debugWarn } from '../utils/debug'
import { trackEvent } from '../services/analytics.service'
import '../styles/pricing.css'

type PlanTier = 'free' | 'pro' | 'premium'

type Plan = {
  id: PlanTier
  title: string
  monthlyPrice: string
  annualPrice: string
  monthlySubtitle: string
  annualSubtitle: string
  monthlySlashed?: string
  annualSlashed?: string
  perks: string[]
  badge?: string
  monthlyPackageIdentifier?: string
  annualPackageIdentifier?: string
}

const plans: Plan[] = [
  {
    id: 'free',
    title: 'Free',
    monthlyPrice: '$0',
    annualPrice: '$0',
    monthlySubtitle: 'Limited features',
    annualSubtitle: 'Limited features',
    perks: [
      '1 Study Toolkit/month',
      '2 Math problems/month (text only)',
      '2 Specialist Chat messages/month',
      'Up to 5 flashcards & quiz questions',
      'Basic features',
    ],
  },
  {
    id: 'pro',
    title: 'Pro',
    monthlyPrice: '$14.99',
    annualPrice: '$119',
    monthlySubtitle: 'per month',
    annualSubtitle: 'per year • Save 34% (~$9.92/month)',
    annualSlashed: '$179.88',
    badge: 'Popular',
    perks: [
      '6 Study Toolkits/month',
      '8 Math problems/month (with diagrams & visual explanations)',
      '6 Specialist Chat sessions/month',
      'Up to 50 flashcards & quiz questions per toolkit',
      'Audio transcription',
      'Priority processing',
      'Dark mode everywhere',
    ],
    monthlyPackageIdentifier: '$rc_monthly',
    annualPackageIdentifier: '$rc_annual',
  },
  {
    id: 'premium',
    title: 'Premium',
    monthlyPrice: '$19.99',
    annualPrice: '$199',
    monthlySubtitle: 'per month',
    annualSubtitle: 'per year • Save 17% (~$16.58/month)',
    annualSlashed: '$239.88',
    badge: 'Power User',
    perks: [
      '12 Study Toolkits/month',
      '20 Math problems/month (priority processing)',
      'Unlimited Specialist Chat',
      'Up to 100 flashcards & quiz questions per toolkit',
      'Audio transcription',
      'Priority support',
      'Advanced features',
    ],
    monthlyPackageIdentifier: '$rc_premium_monthly',
    annualPackageIdentifier: '$rc_premium_annual',
  },
]

type PlanTierId = Plan['id']

export default function PricingPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { subscription, setSubscription } = useAppState()
  const [offerings, setOfferings] = useState<Offering | null>(null)
  const [loading, setLoading] = useState<string | null>(null) // Track which plan ID is being processed
  const [error, setError] = useState<string | null>(null)
  const [initializing, setInitializing] = useState(true)
  const [restoring, setRestoring] = useState(false)
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'annual'>('monthly')

  // Refresh subscription from database when page loads or when returning from purchase
  useEffect(() => {
    async function refreshSubscription() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const latestSubscription = await db.getSubscription(user.id)
          debugLog('[Pricing] Refreshed subscription from DB:', latestSubscription)
          if (latestSubscription !== subscription) {
            await setSubscription(latestSubscription)
          }
        }
      } catch (error) {
        debugError('[Pricing] Error refreshing subscription:', error)
      }
    }
    refreshSubscription()
    
    // Set up periodic refresh every 3 seconds while on this page
    const interval = setInterval(refreshSubscription, 3000)
    return () => clearInterval(interval)
  }, [location.pathname, setSubscription, subscription]) // Add subscription to deps

  useEffect(() => {
    // Set initializing to false IMMEDIATELY (synchronously, before async)
    setInitializing(false)
    
    // Then try to load RevenueCat offerings in the background
    async function init() {
      debugLog('[Pricing] Starting RevenueCat initialization...')
      debugLog('[Pricing] Platform:', Capacitor.getPlatform())
      debugLog('[Pricing] Is native platform:', Capacitor.isNativePlatform())
      
      try {
        const success = await initializeRevenueCat()
        debugLog('[Pricing] RevenueCat initialization result:', success)
        
        if (success && Capacitor.isNativePlatform()) {
          debugLog('[Pricing] Fetching offerings...')
          const currentOfferings = await getOfferings()
          debugLog('[Pricing] Offerings received:', currentOfferings ? 'YES' : 'NO')
          
          if (currentOfferings) {
            debugLog('[Pricing] Available packages:', currentOfferings.availablePackages?.length || 0)
            debugLog('[Pricing] Package identifiers:', currentOfferings.availablePackages?.map(p => p.identifier) || [])
            setOfferings(currentOfferings)
          } else {
            debugWarn('[Pricing] No offerings received from RevenueCat')
          }
        } else {
          debugWarn('[Pricing] RevenueCat initialization failed or not native platform')
        }
      } catch (error) {
        debugError('[Pricing] Error initializing RevenueCat:', error)
        debugError('[Pricing] Error details:', JSON.stringify(error, null, 2))
        // Continue with fallback pricing
      }
    }
    init()
  }, [])

  const handleSelect = async (planId: PlanTierId) => {
    if (planId === 'free') {
      // Can't "purchase" free plan
      return
    }

    // Determine which subscription tier based on plan and billing period
    const targetSubscription = billingPeriod === 'monthly' 
      ? `${planId}_monthly` as 'pro_monthly' | 'premium_monthly'
      : `${planId}_annual` as 'pro_annual' | 'premium_annual'

    debugLog('[Pricing] Purchase initiated for plan:', planId, 'billing:', billingPeriod)
    debugLog('[Pricing] Target subscription:', targetSubscription)
    debugLog('[Pricing] Current offerings state:', offerings ? 'LOADED' : 'NULL')
    void trackEvent('subscription_purchase_attempt', {
      planId,
      billingPeriod,
      targetSubscription,
    })
    
    setLoading(planId) // Set loading to the specific plan ID being processed
    setError(null)

    try {
      // For web platform, show message
      if (!Capacitor.isNativePlatform()) {
        setError('Web payments are coming soon! Please use the iOS or Android app to subscribe.')
        setLoading(null)
        return
      }

      const plan = plans.find((p) => p.id === planId)
      if (!plan) {
        throw new Error('Subscription plan not found. Please contact support.')
      }

      // Get package identifier based on billing period
      const packageIdentifier = billingPeriod === 'monthly' 
        ? plan.monthlyPackageIdentifier 
        : plan.annualPackageIdentifier

      if (!packageIdentifier) {
        throw new Error('Subscription plan not found. Please contact support.')
      }

      // Find the package in RevenueCat offerings
      if (!offerings) {
        console.error('[Pricing] Offerings not loaded. Attempting to reload...')
        const success = await initializeRevenueCat()
        console.log('[Pricing] Reload initialization result:', success)
        
        if (success) {
          const reloadedOfferings = await getOfferings()
          console.log('[Pricing] Reloaded offerings:', reloadedOfferings ? 'YES' : 'NO')
          
          if (reloadedOfferings) {
            setOfferings(reloadedOfferings)
            
            // Map package identifiers to App Store Connect product IDs
            const productIdMap: Record<string, string> = {
              '$rc_monthly': 'com.clarifyit.pro.monthly',
              '$rc_annual': 'com.clarifyit.pro.annual',
              '$rc_premium_monthly': 'com.clarifyit.premium.monthly',
              '$rc_premium_annual': 'com.clarifyit.premium.annual',
            }

            // First try to find by package identifier
            let packageToPurchase = reloadedOfferings.availablePackages.find(
              (pkg) => pkg.identifier === packageIdentifier
            )

            // If not found, try to find by product identifier (handle variations like _1, _2 suffixes)
            if (!packageToPurchase && productIdMap[packageIdentifier]) {
              const productId = productIdMap[packageIdentifier]
              debugLog('[Pricing] Package identifier not found, trying product identifier:', productId)
              packageToPurchase = reloadedOfferings.availablePackages.find(
                (pkg) => {
                  const pkgProductId = pkg.product.identifier.toLowerCase()
                  const searchProductId = productId.toLowerCase()
                  // Match exact or with suffix variations (e.g., com.clarifyit.pro.monthly_1)
                  return pkgProductId === searchProductId || 
                         pkgProductId.startsWith(searchProductId + '_') ||
                         pkgProductId.startsWith(searchProductId)
                }
              )
              if (packageToPurchase) {
                debugLog('[Pricing] Package found by product identifier:', packageToPurchase.product.identifier)
              }
            }

            if (!packageToPurchase) {
            debugError('[Pricing] Package not found:', packageIdentifier)
            debugError('[Pricing] Available package identifiers:', reloadedOfferings.availablePackages.map(p => p.identifier))
            debugError('[Pricing] Available product identifiers:', reloadedOfferings.availablePackages.map(p => p.product.identifier))
              throw new Error('Subscription plan not available. Please contact support.')
            }

            debugLog('[Pricing] Package found, initiating purchase...')
            const result = await purchasePackage(packageToPurchase)

            if (result.success && result.customerInfo) {
              const tier = mapEntitlementToTier(result.customerInfo)
              debugLog('[Pricing] Purchase successful, mapped tier:', tier)
              void trackEvent('subscription_purchase_success', {
                tier,
                planId,
                billingPeriod,
                source: 'reload-flow',
              })
              await setSubscription(tier)
              
              // Wait longer for webhook to process, then poll database
              await new Promise(resolve => setTimeout(resolve, 2000)) // Wait 2 seconds
              
              // Poll database up to 3 times (total 6 seconds) to get webhook update
              let attempts = 0
              const maxAttempts = 3
              let latestSubscription = tier
              
              while (attempts < maxAttempts) {
                try {
                  const { data: { user } } = await supabase.auth.getUser()
                  if (user) {
                    const dbSubscription = await db.getSubscription(user.id)
                    debugLog(`[Pricing] DB subscription (attempt ${attempts + 1}):`, dbSubscription)
                    
                    // If database shows a non-free subscription, use it (webhook updated)
                    if (dbSubscription && dbSubscription !== 'free') {
                      latestSubscription = dbSubscription
                      debugLog('[Pricing] Using database subscription:', latestSubscription)
                      break
                    }
                  }
                } catch (error) {
                  debugError('[Pricing] Error polling subscription:', error)
                }
                
                attempts++
                if (attempts < maxAttempts) {
                  await new Promise(resolve => setTimeout(resolve, 2000)) // Wait 2 more seconds
                }
              }
              
              // Use database value as source of truth (updated by webhook)
              if (latestSubscription && latestSubscription !== 'free') {
                await setSubscription(latestSubscription)
                debugLog('[Pricing] Updated subscription state to:', latestSubscription)
              }
              
              navigate('/dashboard', { state: { subscriptionSuccess: true } })
            } else {
              debugError('[Pricing] Purchase failed:', result.error)
              const errorMessage = handleError(result.error, 'Purchase')
              setError(errorMessage)
            }
            return
          } else {
            throw new Error('Subscription plans not loaded. Please check your internet connection and try again.')
          }
        } else {
          throw new Error('Payment system initialization failed. Please restart the app and try again.')
        }
      }

      debugLog('[Pricing] Looking for package:', packageIdentifier)
      debugLog('[Pricing] Available packages:', offerings.availablePackages?.map(p => p.identifier) || [])
      debugLog('[Pricing] Available product identifiers:', offerings.availablePackages?.map(p => p.product.identifier) || [])

      // Map package identifiers to App Store Connect product IDs
      // This handles the case where RevenueCat package identifiers don't match the code expectations
      const productIdMap: Record<string, string> = {
        '$rc_monthly': 'com.clarifyit.pro.monthly',
        '$rc_annual': 'com.clarifyit.pro.annual',
        '$rc_premium_monthly': 'com.clarifyit.premium.monthly',
        '$rc_premium_annual': 'com.clarifyit.premium.annual',
      }

      // First try to find by package identifier
      let packageToPurchase = offerings.availablePackages.find(
        (pkg) => pkg.identifier === packageIdentifier
      )

      // If not found, try to find by product identifier (handle variations like _1, _2 suffixes)
      if (!packageToPurchase && productIdMap[packageIdentifier]) {
        const productId = productIdMap[packageIdentifier]
        debugLog('[Pricing] Package identifier not found, trying product identifier:', productId)
        packageToPurchase = offerings.availablePackages.find(
          (pkg) => {
            const pkgProductId = pkg.product.identifier.toLowerCase()
            const searchProductId = productId.toLowerCase()
            // Match exact or with suffix variations (e.g., com.clarifyit.pro.monthly_1)
            return pkgProductId === searchProductId || 
                   pkgProductId.startsWith(searchProductId + '_') ||
                   pkgProductId.startsWith(searchProductId)
          }
        )
        if (packageToPurchase) {
          debugLog('[Pricing] Package found by product identifier:', packageToPurchase.product.identifier)
        }
      }

      // If still not found, try a more flexible search
      if (!packageToPurchase) {
        // Try to find by matching part of the product ID
        const searchTerm = packageIdentifier.toLowerCase()
        if (searchTerm.includes('premium')) {
          if (billingPeriod === 'monthly') {
            packageToPurchase = offerings.availablePackages.find(
              (pkg) => pkg.product.identifier.toLowerCase().includes('premium') && 
                       (pkg.product.identifier.toLowerCase().includes('monthly') || pkg.product.identifier.includes('month'))
            )
          } else {
            packageToPurchase = offerings.availablePackages.find(
              (pkg) => pkg.product.identifier.toLowerCase().includes('premium') && 
                       (pkg.product.identifier.toLowerCase().includes('annual') || pkg.product.identifier.toLowerCase().includes('year'))
            )
          }
        } else if (searchTerm.includes('pro')) {
          if (billingPeriod === 'monthly') {
            packageToPurchase = offerings.availablePackages.find(
              (pkg) => pkg.product.identifier.toLowerCase().includes('pro') && 
                       (pkg.product.identifier.toLowerCase().includes('monthly') || pkg.product.identifier.includes('month'))
            )
          } else {
            packageToPurchase = offerings.availablePackages.find(
              (pkg) => pkg.product.identifier.toLowerCase().includes('pro') && 
                       (pkg.product.identifier.toLowerCase().includes('annual') || pkg.product.identifier.toLowerCase().includes('year'))
            )
          }
        }
      }

      if (!packageToPurchase) {
        debugError('[Pricing] Package not found:', packageIdentifier)
        console.error('[Pricing] Available package identifiers:', offerings.availablePackages.map(p => p.identifier))
        console.error('[Pricing] Available product identifiers:', offerings.availablePackages.map(p => p.product.identifier))
        throw new Error('Subscription plan not available. Please contact support.')
      }

      debugLog('[Pricing] ✅ Package found!')
      debugLog('[Pricing] Package identifier:', packageToPurchase.identifier)
      debugLog('[Pricing] Package product ID:', packageToPurchase.product.identifier)
      debugLog('[Pricing] Package found, initiating purchase...')
      const result = await purchasePackage(packageToPurchase)
      debugLog('[Pricing] Purchase result received')
      debugLog('[Pricing] Purchase success:', result.success)
      debugLog('[Pricing] Purchase error:', result.error || 'none')

      if (result.success && result.customerInfo) {
        const tier = mapEntitlementToTier(result.customerInfo)
        debugLog('[Pricing] Mapped tier:', tier)
        void trackEvent('subscription_purchase_success', {
          tier,
          planId,
          billingPeriod,
          source: 'primary-flow',
        })
        await setSubscription(tier)
        
        // Wait longer for webhook to process, then poll database
        await new Promise(resolve => setTimeout(resolve, 2000)) // Wait 2 seconds
        
        // Poll database up to 3 times (total 6 seconds) to get webhook update
        let attempts = 0
        const maxAttempts = 3
        let latestSubscription = tier
        
        while (attempts < maxAttempts) {
          try {
            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
              const dbSubscription = await db.getSubscription(user.id)
              debugLog(`[Pricing] DB subscription (attempt ${attempts + 1}):`, dbSubscription)
              
              // If database shows a non-free subscription, use it (webhook updated)
              if (dbSubscription && dbSubscription !== 'free') {
                latestSubscription = dbSubscription
                debugLog('[Pricing] Using database subscription:', latestSubscription)
                break
              }
            }
          } catch (error) {
            debugError('[Pricing] Error polling subscription:', error)
          }
          
          attempts++
          if (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 2000)) // Wait 2 more seconds
          }
        }
        
        // Use database value as source of truth (updated by webhook)
        if (latestSubscription && latestSubscription !== 'free') {
          await setSubscription(latestSubscription)
          debugLog('[Pricing] Updated subscription state to:', latestSubscription)
        }
        
        navigate('/dashboard', { state: { subscriptionSuccess: true } })
      } else {
        debugError('[Pricing] Purchase failed:', result.error)
        const errorMessage = handleError(result.error, 'Purchase')
        setError(errorMessage)
        void trackEvent('subscription_purchase_failure', {
          planId,
          billingPeriod,
          error: errorMessage,
        })
      }
    } catch (err: any) {
      debugError('[Pricing] Purchase error:', err)
      debugError('[Pricing] Purchase error details:', JSON.stringify(err, null, 2))
      const errorMessage = handleError(err, 'Purchase')
      setError(errorMessage)
      void trackEvent('subscription_purchase_failure', {
        planId,
        billingPeriod,
        error: errorMessage,
        section: 'exception',
      })
    } finally {
      setLoading(null) // Clear loading state
    }
  }

  const handleRestore = async () => {
    setRestoring(true)
    setError(null)
    void trackEvent('subscription_restore_attempt')

    try {
      if (!Capacitor.isNativePlatform()) {
        setError('Restore purchases is only available on native platforms.')
        setRestoring(false)
        return
      }

      const result = await restorePurchases()
      if (result.success && result.customerInfo) {
        // Map entitlement to subscription tier
        const tier = mapEntitlementToTier(result.customerInfo)
        debugLog('[Pricing] Restore successful, mapped tier:', tier)
        await setSubscription(tier)
        void trackEvent('subscription_restore_success', { tier })
        
        // Wait longer for webhook to process, then poll database
        await new Promise(resolve => setTimeout(resolve, 2000)) // Wait 2 seconds
        
        // Poll database up to 3 times (total 6 seconds) to get webhook update
        let attempts = 0
        const maxAttempts = 3
        let latestSubscription = tier
        
        while (attempts < maxAttempts) {
          try {
            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
              const dbSubscription = await db.getSubscription(user.id)
              debugLog(`[Pricing] DB subscription (attempt ${attempts + 1}):`, dbSubscription)
              
              // If database shows a non-free subscription, use it (webhook updated)
              if (dbSubscription && dbSubscription !== 'free') {
                latestSubscription = dbSubscription
                debugLog('[Pricing] Using database subscription:', latestSubscription)
                break
              }
            }
          } catch (error) {
            debugError('[Pricing] Error polling subscription:', error)
          }
          
          attempts++
          if (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 2000)) // Wait 2 more seconds
          }
        }
        
        // Use database value as source of truth (updated by webhook)
        if (latestSubscription && latestSubscription !== 'free') {
          await setSubscription(latestSubscription)
          debugLog('[Pricing] Updated subscription state to:', latestSubscription)
        }
        
        navigate('/dashboard', { state: { restoreSuccess: true } })
      } else {
        const errorMessage = handleError(result.error, 'Restore purchases')
        setError(errorMessage)
        void trackEvent('subscription_restore_failure', { error: errorMessage })
      }
    } catch (err: any) {
      debugError('[Pricing] Restore error:', err)
      const errorMessage = handleError(err, 'Restore purchases')
      setError(errorMessage)
      void trackEvent('subscription_restore_failure', { error: errorMessage, section: 'exception' })
    } finally {
      setRestoring(false)
    }
  }

  if (initializing) {
    return (
      <div className="pricing-page">
        <div style={{ textAlign: 'center', padding: '40px 20px' }}>
          <p>Loading subscription plans...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="pricing-page">
      <h1>Unlock unlimited projects, advanced AI analysis, and faster study workflows.</h1>
      
      {error && (
        <div className="error-banner" style={{
          background: 'rgba(239, 68, 68, 0.1)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: '12px',
          padding: '12px 16px',
          color: '#dc2626',
          marginBottom: '16px',
        }}>
          <p style={{ margin: 0 }}>{error}</p>
        </div>
      )}

      <div className="pricing-grid">
        {plans.map((plan) => {
          // Check if this plan is active (monthly or annual)
          const isActiveMonthly = subscription === `${plan.id}_monthly`
          const isActiveAnnual = subscription === `${plan.id}_annual`
          const isActive = isActiveMonthly || isActiveAnnual || (plan.id === 'free' && subscription === 'free')
          
          // Determine if we should show toggle (Pro and Premium only)
          const showToggle = plan.id !== 'free'
          
          // Get current pricing based on billing period
          const currentPrice = billingPeriod === 'monthly' ? plan.monthlyPrice : plan.annualPrice
          const currentSubtitle = billingPeriod === 'monthly' ? plan.monthlySubtitle : plan.annualSubtitle
          const currentSlashed = billingPeriod === 'monthly' ? plan.monthlySlashed : plan.annualSlashed
          const currentPackageId = billingPeriod === 'monthly' 
            ? plan.monthlyPackageIdentifier 
            : plan.annualPackageIdentifier
          
          // Find matching RevenueCat package for pricing
          const revenueCatPackage = currentPackageId 
            ? offerings?.availablePackages.find((pkg) => pkg.identifier === currentPackageId)
            : null

          return (
            <article
              key={plan.id}
              className={`pricing-card ${isActive ? 'active' : ''}`}
              aria-current={isActive}
            >
              <header>
                <div className="plan-title">
                  <h2>{plan.title}</h2>
                  {plan.badge ? <span className="badge">{plan.badge}</span> : null}
                </div>
                
                {/* Billing Period Toggle for Pro and Premium */}
                {showToggle && (
                  <div className="billing-toggle" style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '12px',
                    marginBottom: '12px',
                    padding: '8px',
                    background: 'rgba(99, 102, 241, 0.08)',
                    borderRadius: '12px',
                  }}>
                    <button
                      type="button"
                      onClick={() => setBillingPeriod('monthly')}
                      style={{
                        flex: 1,
                        padding: '8px 12px',
                        border: 'none',
                        borderRadius: '8px',
                        background: billingPeriod === 'monthly' ? '#4f46e5' : 'transparent',
                        color: billingPeriod === 'monthly' ? 'white' : '#4b5563',
                        fontWeight: billingPeriod === 'monthly' ? 600 : 400,
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillingPeriod('annual')}
                      style={{
                        flex: 1,
                        padding: '8px 12px',
                        border: 'none',
                        borderRadius: '8px',
                        background: billingPeriod === 'annual' ? '#4f46e5' : 'transparent',
                        color: billingPeriod === 'annual' ? 'white' : '#4b5563',
                        fontWeight: billingPeriod === 'annual' ? 600 : 400,
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                    >
                      Annual {plan.id === 'pro' && <span style={{ fontSize: '0.75rem', opacity: 0.9 }}>(34% off)</span>}
                      {plan.id === 'premium' && <span style={{ fontSize: '0.75rem', opacity: 0.9 }}>(17% off)</span>}
                    </button>
                  </div>
                )}
                
                {/* Use RevenueCat price if available, otherwise fallback to plan price */}
                <p className="price">
                  {revenueCatPackage?.product.priceString || currentPrice}
                </p>
                <p className="subtitle">{currentSubtitle}</p>
                {currentSlashed ? <p className="slashed">Was {currentSlashed}</p> : null}
              </header>
              <ul>
                {plan.perks.map((perk) => (
                  <li key={perk}>
                    <span className="material-symbols-outlined">check_circle</span>
                    {perk}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => handleSelect(plan.id)}
                disabled={(loading !== null) || restoring || isActive || plan.id === 'free'}
              >
                {loading === plan.id ? 'Processing...' : restoring ? 'Restoring...' : isActive ? 'Current Plan' : plan.id === 'free' ? 'Current Plan' : 'Upgrade Now'}
              </button>
            </article>
          )
        })}
      </div>

      {/* Restore purchases button (for iOS/Android) */}
      {Capacitor.isNativePlatform() && (
        <div className="restore-section" style={{
          display: 'flex',
          justifyContent: 'center',
          marginTop: '16px',
        }}>
          <button
            type="button"
            className="ghost"
            onClick={handleRestore}
            disabled={(loading !== null) || restoring}
            style={{
              border: 'none',
              borderRadius: '16px',
              padding: '10px 16px',
              background: 'rgba(99, 102, 241, 0.12)',
              color: '#4338ca',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            {restoring ? 'Restoring...' : 'Restore Purchases'}
          </button>
        </div>
      )}

      {/* Web platform message */}
      {!Capacitor.isNativePlatform() && (
        <div style={{
          background: 'rgba(59, 130, 246, 0.1)',
          border: '1px solid rgba(59, 130, 246, 0.3)',
          borderRadius: '12px',
          padding: '16px',
          marginTop: '24px',
          textAlign: 'center',
        }}>
          <p style={{ margin: 0, color: '#1e40af' }}>
            <strong>Web subscriptions coming soon!</strong> Please use the iOS or Android app to subscribe.
          </p>
        </div>
      )}

      <p className="questions">Questions? Reach out at info@clarifyit.app</p>
    </div>
  )
}
