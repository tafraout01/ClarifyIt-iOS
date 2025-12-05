// RevenueCat Webhook Handler
// Processes RevenueCat subscription events and updates the subscriptions table

declare const Deno: {
  env: { get(key: string): string | undefined }
  serve: (handler: (req: Request) => Response | Promise<Response>) => void
}

import { createClient } from 'jsr:@supabase/supabase-js@2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' }

// Subscription tier type matching the database
type SubscriptionTier = 'free' | 'pro_monthly' | 'pro_annual' | 'premium_monthly' | 'premium_annual'

// RevenueCat webhook event types
type RevenueCatEvent = {
  event: {
    id: string
    type: string
    app_user_id: string
    product_id?: string
    period_type?: string
    entitlement_ids?: string[]
    aliases?: string[]
    original_app_user_id?: string
    presented_offering_id?: string
    store?: string
    environment?: string
    subscriber_attributes?: Record<string, any>
    entitlements?: {
      all: Record<string, {
        identifier: string
        product_identifier: string
        is_active: boolean
        will_renew?: boolean
        period_type?: string
        latest_purchase_date?: string
        original_purchase_date?: string
        expiration_date?: string | null
        unsubscribe_detected_at?: string | null
        billing_issue_detected_at?: string | null
      }>
      active: Record<string, {
        identifier: string
        product_identifier: string
        is_active: boolean
        will_renew?: boolean
        period_type?: string
        latest_purchase_date?: string
        original_purchase_date?: string
        expiration_date?: string | null
        unsubscribe_detected_at?: string | null
        billing_issue_detected_at?: string | null
      }>
    }
  }
}

/**
 * Map RevenueCat entitlement/product to subscription tier
 * This matches the logic in src/services/payment.service.ts mapEntitlementToTier()
 */
function mapEntitlementToTier(event: RevenueCatEvent['event']): SubscriptionTier {
  const entitlements = event.entitlements?.active || {}
  
  // Helper to find entitlement by case-insensitive key
  const findEntitlement = (key: string) => {
    const lowerKey = key.toLowerCase()
    for (const [entitlementKey, entitlement] of Object.entries(entitlements)) {
      if (entitlementKey.toLowerCase() === lowerKey) {
        return entitlement
      }
    }
    return null
  }
  
  // Check for Premium entitlement first (higher priority)
  const premiumEntitlement = findEntitlement('premium')
  if (premiumEntitlement && premiumEntitlement.is_active) {
    const productId = premiumEntitlement.product_identifier.toLowerCase()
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
    return 'premium_monthly' // Default to monthly
  }

  // IMPORTANT: Check product_id from event as fallback (for Sandbox/TestFlight)
  // This handles cases where entitlements aren't configured but products are purchased
  if (event.product_id) {
    const productId = event.product_id.toLowerCase()
    console.log(`[Webhook] Checking product_id fallback: ${productId}`)
    
    // Check for Premium products first (prioritize Premium over Pro)
    if (productId === 'com.clarifyit.premium.annual' ||
        (productId.includes('premium') && (productId.includes('annual') || productId.includes('year')))) {
      console.log(`[Webhook] Found premium_annual via product_id: ${productId}`)
      return 'premium_annual'
    }
    
    if (productId === 'com.clarifyit.premium.monthly' ||
        (productId.includes('premium') && productId.includes('monthly'))) {
      console.log(`[Webhook] Found premium_monthly via product_id: ${productId}`)
      return 'premium_monthly'
    }
    
    // Check for Pro products (only if not Premium)
    if (productId === 'com.clarifyit.pro.annual' ||
        (productId.includes('pro') && !productId.includes('premium') && (productId.includes('annual') || productId.includes('year')))) {
      console.log(`[Webhook] Found pro_annual via product_id: ${productId}`)
      return 'pro_annual'
    }
    
    if (productId === 'com.clarifyit.pro.monthly' ||
        productId.startsWith('com.clarifyit.pro.monthly') ||
        (productId.includes('pro') && !productId.includes('premium') && productId.includes('monthly'))) {
      console.log(`[Webhook] Found pro_monthly via product_id: ${productId}`)
      return 'pro_monthly'
    }
  }

  // Check for Pro entitlement
  const proEntitlement = findEntitlement('pro')
  if (proEntitlement && proEntitlement.is_active) {
    const productId = proEntitlement.product_identifier.toLowerCase()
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
    return 'pro_monthly' // Default to monthly
  }

  // No active entitlement = free
  console.log(`[Webhook] No active subscription found, returning free`)
  return 'free'
}

/**
 * Get expiration date from entitlements
 */
function getExpirationDate(event: RevenueCatEvent['event']): string | null {
  const entitlements = event.entitlements?.active || {}
  
  // Helper to find entitlement by case-insensitive key
  const findEntitlement = (key: string) => {
    const lowerKey = key.toLowerCase()
    for (const [entitlementKey, entitlement] of Object.entries(entitlements)) {
      if (entitlementKey.toLowerCase() === lowerKey) {
        return entitlement
      }
    }
    return null
  }
  
  // Check Premium first
  const premiumEntitlement = findEntitlement('premium')
  if (premiumEntitlement?.is_active && premiumEntitlement.expiration_date) {
    return premiumEntitlement.expiration_date
  }

  // Check Pro
  const proEntitlement = findEntitlement('pro')
  if (proEntitlement?.is_active && proEntitlement.expiration_date) {
    return proEntitlement.expiration_date
  }

  return null
}

/**
 * Update subscription in database
 */
async function updateSubscription(
  userId: string,
  tier: SubscriptionTier,
  expiresAt: string | null,
  revenuecatUserId?: string
): Promise<boolean> {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('[Webhook] Missing Supabase credentials')
      return false
    }

    // Create Supabase client with service role (admin privileges)
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })

    const updateData: {
      user_id: string
      tier: string
      expires_at?: string | null
      revenuecat_user_id?: string | null
      updated_at: string
    } = {
      user_id: userId,
      tier,
      updated_at: new Date().toISOString(),
    }

    if (expiresAt) {
      updateData.expires_at = expiresAt
    } else {
      updateData.expires_at = null
    }

    if (revenuecatUserId) {
      updateData.revenuecat_user_id = revenuecatUserId
    }

    const { error } = await supabaseAdmin
      .from('subscriptions')
      .upsert(updateData, { onConflict: 'user_id' })

    if (error) {
      console.error('[Webhook] Error updating subscription:', error)
      return false
    }

    console.log(`[Webhook] Successfully updated subscription for user ${userId}: ${tier}`)
    return true
  } catch (error) {
    console.error('[Webhook] Error updating subscription:', error)
    return false
  }
}

/**
 * Handle RevenueCat webhook events
 */
async function handleWebhook(req: Request): Promise<Response> {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: CORS_HEADERS })
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { ...CORS_HEADERS, ...JSON_HEADERS } }
    )
  }

  try {
    const body: RevenueCatEvent = await req.json()
    const event = body.event

    console.log(`[Webhook] Received event: ${event.type} for user: ${event.app_user_id}`)

    // Get user ID from app_user_id (should match Supabase user ID)
    const userId = event.app_user_id
    if (!userId) {
      console.error('[Webhook] Missing app_user_id in event')
      return new Response(
        JSON.stringify({ error: 'Missing app_user_id' }),
        { status: 400, headers: { ...CORS_HEADERS, ...JSON_HEADERS } }
      )
    }

    // Map entitlement to subscription tier
    const tier = mapEntitlementToTier(event)
    const expiresAt = getExpirationDate(event)

    console.log(`[Webhook] Mapped tier: ${tier} for user: ${userId}`)

    // Update subscription in database
    const success = await updateSubscription(
      userId,
      tier,
      expiresAt,
      event.original_app_user_id || event.app_user_id
    )

    if (!success) {
      return new Response(
        JSON.stringify({ error: 'Failed to update subscription' }),
        { status: 500, headers: { ...CORS_HEADERS, ...JSON_HEADERS } }
      )
    }

    return new Response(
      JSON.stringify({ success: true, tier, userId }),
      { status: 200, headers: { ...CORS_HEADERS, ...JSON_HEADERS } }
    )
  } catch (error) {
    console.error('[Webhook] Error processing webhook:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error instanceof Error ? error.message : String(error) }),
      { status: 500, headers: { ...CORS_HEADERS, ...JSON_HEADERS } }
    )
  }
}

// Start the server
Deno.serve(handleWebhook)

