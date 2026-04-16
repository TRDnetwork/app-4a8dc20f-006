-- Webhook handler for third-party integrations
-- Example: When a task is completed via external system

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const payload = await req.json()
    
    // Validate webhook signature (in production, verify with secret)
    const webhookSecret = Deno.env.get('WEBHOOK_SECRET')
    // Add signature verification logic here
    
    // Example: Update task based on external system
    if (payload.event === 'task_completed' && payload.task_id) {
      const { error } = await supabaseClient
        .from('app_dcae_tasks')
        .update({ 
          is_completed: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', payload.task_id)

      if (error) {
        throw error
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Task marked as completed'
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        }
      )
    }

    return new Response(
      JSON.stringify({
        success: false,
        message: 'Unhandled webhook event'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    )
  }
})