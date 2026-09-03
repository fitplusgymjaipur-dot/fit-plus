import { createClient } from '@supabase/supabase-js';

/**
 * Server-Side Supabase Admin Client
 * 
 * SECURITY:
 * Initialized exclusively with process.env.SUPABASE_SERVICE_ROLE_KEY.
 * This file is executed ONLY in Node.js / serverless environments.
 * It is NEVER imported by client-side browser components.
 */
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const isSupabaseAdminConfigured = Boolean(supabaseUrl && serviceRoleKey);

export const supabaseAdmin = isSupabaseAdminConfigured
  ? createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  : null;
