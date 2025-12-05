-- Migration: Add paused_until column to subscriptions table
-- This allows tracking when a subscription is paused and when it should auto-restart

-- Add paused_until column to subscriptions table
ALTER TABLE public.subscriptions 
ADD COLUMN IF NOT EXISTS paused_until TIMESTAMPTZ;

-- Add index for efficient queries on paused subscriptions
CREATE INDEX IF NOT EXISTS idx_subscriptions_paused_until 
ON public.subscriptions(paused_until) 
WHERE paused_until IS NOT NULL;

-- Add comment to document the column
COMMENT ON COLUMN public.subscriptions.paused_until IS 
'Date when a paused subscription should automatically restart. NULL if subscription is not paused.';

