import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
let supabaseClient: SupabaseClient | null = null

function getMissingEnvMessage(envName: 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY') {
  return `Missing ${envName}. Please add ${envName} to the project root .env.local file and restart Vite dev server.`
}

export function getSupabaseClient(): SupabaseClient {
  if (!supabaseUrl) {
    throw new Error(getMissingEnvMessage('VITE_SUPABASE_URL'))
  }

  if (!supabaseAnonKey) {
    throw new Error(getMissingEnvMessage('VITE_SUPABASE_ANON_KEY'))
  }

  if (!supabaseClient) {
    supabaseClient = createClient(supabaseUrl, supabaseAnonKey)
  }

  return supabaseClient
}

export default getSupabaseClient
