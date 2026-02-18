import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SetupRequest {
  email: string;
  password: string;
  full_name: string;
  setup_key: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Create admin client with service role key
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Parse request body
    const body: SetupRequest = await req.json();
    const { email, password, full_name, setup_key } = body;

    // Simple setup key validation (in production, use a more secure method)
    // This prevents random people from creating super_admins
    const expectedKey = "SETUP_FIRST_ADMIN_2024";
    if (setup_key !== expectedKey) {
      console.error("Invalid setup key provided");
      return new Response(
        JSON.stringify({ error: "Invalid setup key" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate input
    if (!email || !password || !full_name) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: email, password, full_name" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if any super_admin already exists
    const { data: existingAdmin, error: checkError } = await supabaseAdmin
      .from("user_roles")
      .select("id")
      .eq("role", "super_admin")
      .eq("is_active", true)
      .limit(1);

    if (checkError) {
      console.error("Error checking existing admins:", checkError);
    }

    if (existingAdmin && existingAdmin.length > 0) {
      return new Response(
        JSON.stringify({ error: "Super admin sudah ada. Gunakan dashboard untuk membuat admin baru." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Creating first super admin user:", email);

    // 1. Create auth user
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (authError) {
      console.error("Auth error:", authError);
      return new Response(
        JSON.stringify({ error: authError.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = authData.user.id;
    console.log("Auth user created:", userId);

    // 2. Create profile
    const { error: profileError } = await supabaseAdmin.from("profiles").insert({
      user_id: userId,
      email: email,
      full_name: full_name,
    });

    if (profileError) {
      console.error("Profile error:", profileError);
      // Rollback
      await supabaseAdmin.auth.admin.deleteUser(userId);
      return new Response(
        JSON.stringify({ error: profileError.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Profile created for user:", userId);

    // 3. Create super_admin role
    const { error: roleError } = await supabaseAdmin.from("user_roles").insert({
      user_id: userId,
      role: "super_admin",
      is_active: true,
      permissions: {
        can_manage_agents: true,
        can_manage_users: true,
        can_manage_deposits: true,
        can_manage_withdrawals: true,
        can_view_audit_logs: true,
        can_manage_settings: true,
      },
    });

    if (roleError) {
      console.error("Role error:", roleError);
      // Rollback
      await supabaseAdmin.from("profiles").delete().eq("user_id", userId);
      await supabaseAdmin.auth.admin.deleteUser(userId);
      return new Response(
        JSON.stringify({ error: roleError.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Super admin role assigned to user:", userId);

    // 4. Log the action
    await supabaseAdmin.from("audit_logs").insert({
      user_id: userId,
      action: "SETUP",
      entity_type: "super_admin",
      entity_id: userId,
      new_data: {
        email,
        full_name,
        setup_method: "initial_setup",
      },
    });

    console.log("Setup complete for first super admin");

    return new Response(
      JSON.stringify({
        success: true,
        message: "Super admin berhasil dibuat. Silakan login dengan email dan password yang sudah diset.",
        user_id: userId,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
