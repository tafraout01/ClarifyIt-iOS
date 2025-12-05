-- ============================================
-- UPDATE DATABASE SCHEMA FOR REVENUECAT
-- ============================================
-- This SQL updates the subscriptions table to use underscores
-- instead of hyphens to match RevenueCat product identifiers
-- ============================================

-- Update the CHECK constraint to allow underscores
ALTER TABLE public.subscriptions 
DROP CONSTRAINT IF EXISTS subscriptions_tier_check;

ALTER TABLE public.subscriptions 
ADD CONSTRAINT subscriptions_tier_check 
CHECK (tier IN ('free', 'pro_monthly', 'pro_annual'));

-- ============================================
-- VERIFICATION QUERY
-- ============================================
-- Run this to verify the constraint is updated:
-- SELECT constraint_name, check_clause 
-- FROM information_schema.check_constraints 
-- WHERE constraint_name = 'subscriptions_tier_check';
-- ============================================

