import { supabase } from "@/integrations/supabase/client";

export { supabase };

// Helper to get current user role
export async function getCurrentUserRole() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: roles } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .single();

  return roles?.role || null;
}

// Helper to check if user is super admin
export async function isSuperAdmin() {
  const role = await getCurrentUserRole();
  return role === "super_admin";
}

// Helper to check if user is agent
export async function isAgent() {
  const role = await getCurrentUserRole();
  return role === "agent";
}
