-- Edge function to send task reminders (e.g., via email or push notification)
-- This would be triggered by a cron job or webhook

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
    // Create Supabase client with service role key for admin access
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Get overdue or due soon tasks
    const now = new Date()
    const tomorrow = new Date(now)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const { data: tasks, error } = await supabaseClient
      .from('app_dcae_tasks')
      .select(`
        *,
        profiles:app_dcae_profiles(*)
      `)
      .eq('is_completed', false)
      .lt('due_date', tomorrow)
      .gt('due_date', now)
      .order('priority', { ascending: false })

    if (error) {
      throw error
    }

    // In a real implementation, you would:
    // 1. Send email reminders
    // 2. Send push notifications
    // 3. Update some notification log
    // For now, we'll just return the tasks that need reminders

    return new Response(
      JSON.stringify({
        success: true,
        message: `Found ${tasks?.length || 0} tasks needing reminders`,
        tasks: tasks || []
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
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