import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

/**
 * Untyped handle on the same Supabase client. The generated database types don't list the newer
 * columns and tables (products.images, products.sections, reviews), so code touching those uses this.
 */
export const db = supabase as unknown as SupabaseClient;
