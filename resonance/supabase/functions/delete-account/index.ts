// Supabase Edge Function: delete-account
//
// Called by the app's "Delete account & cloud data" button
// (`deleteAccount()` in src/lib/auth.ts). Google Play requires that users can
// delete their account from inside the app, so this must be deployed.
//
// What it does, for the signed-in caller only:
//   1. removes their cloud backup (`sync_state`) and AI Horoscope counter rows
//   2. deletes the auth user itself (needs the service-role key, which is why
//      this runs on the server and not in the app)
//
// Anonymous usage stats (`app_events`) are keyed by a random install id, not
// by account, so there is nothing of theirs to remove there.
//
// Deploy (no CLI needed): Supabase dashboard → Edge Functions → Deploy a new
// function → Via Editor → name it exactly `delete-account` → paste this file →
// Deploy. Keep "Verify JWT" on. SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are
// injected automatically; no secrets to set.

import { createClient } from 'npm:@supabase/supabase-js@2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS })
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token) return json({ error: 'not signed in' }, 401)

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  )

  // Who is calling? Only ever delete the owner of this token.
  const { data, error } = await admin.auth.getUser(token)
  if (error || !data.user) return json({ error: 'not signed in' }, 401)
  const uid = data.user.id

  // Data rows first, in case a table has no ON DELETE CASCADE. A missing
  // table just returns an error here, which is fine to ignore.
  await admin.from('sync_state').delete().eq('user_id', uid)
  await admin.from('ai_horoscope_usage').delete().eq('user_id', uid)

  const { error: delErr } = await admin.auth.admin.deleteUser(uid)
  if (delErr) return json({ error: delErr.message }, 500)

  return json({ ok: true })
})
