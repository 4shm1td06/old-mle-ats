// supabase/functions/create-user/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')! // service role key (secure)
)

serve(async (req) => {
  try {
    const { email, full_name, role } = await req.json()

    if (!email || !full_name || !role) {
      return new Response(JSON.stringify({ error: 'Missing fields' }), { status: 400 })
    }

    // 1. Create auth user
    const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { full_name, role },
    })

    if (authError) {
      return new Response(JSON.stringify({ error: authError.message }), { status: 400 })
    }

    const userId = authUser.user?.id

    // 2. Insert into custom users table
    const { error: dbError } = await supabase.from('users').insert([
      { id: userId, email, full_name, role }
    ])

    if (dbError) {
      return new Response(JSON.stringify({ error: dbError.message }), { status: 400 })
    }

    return new Response(JSON.stringify({ success: true }), { status: 200 })
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 })
  }
})

