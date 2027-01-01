import { createBrowserClient } from "@supabase/ssr";

export const supabase = createBrowserClient(
  new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);