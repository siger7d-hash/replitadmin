import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CreateAgentRequest {
  email: string;
  password: string;
  full_name: string;
  agent_code: string;
  max_approval_amount: number;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the authorization header to verify the caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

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

    // Verify the caller is a super_admin
    const token = authHeader.replace("Bearer ", "");
    const { data: { user: caller }, error: userError } = await supabaseAdmin.auth.getUser(token);
    
    if (userError || !caller) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if caller is super_admin
    const { data: roleData, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", caller.id)
      .eq("is_active", true)
      .single();

    if (roleError || roleData?.role !== "super_admin") {
      return new Response(
        JSON.stringify({ error: "Only super_admin can create agents" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse request body
    const body: CreateAgentRequest = await req.json();
    const { email, password, full_name, agent_code, max_approval_amount } = body;

    // Validate input
    if (!email || !password || !full_name || !agent_code) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if agent_code already exists
    const { data: existingAgent } = await supabaseAdmin
      .from("agents")
      .select("id")
      .eq("agent_code", agent_code.toUpperCase())
      .single();

    if (existingAgent) {
      return new Response(
        JSON.stringify({ error: "Kode agent sudah digunakan" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 1. Create auth user using admin API
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm email
    });

    if (authError) {
      console.error("Auth error:", authError);
      return new Response(
        JSON.stringify({ error: authError.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const newUserId = authData.user.id;

    // 2. Create profile
    const { error: profileError } = await supabaseAdmin.from("profiles").insert({
      user_id: newUserId,
      email: email,
      full_name: full_name,
    });

    if (profileError) {
      console.error("Profile error:", profileError);
      // Rollback: delete auth user
      await supabaseAdmin.auth.admin.deleteUser(newUserId);
      return new Response(
        JSON.stringify({ error: profileError.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 3. Create agent record
    const { error: agentError } = await supabaseAdmin.from("agents").insert({
      user_id: newUserId,
      agent_code: agent_code.toUpperCase(),
      max_approval_amount: max_approval_amount || 10000000,
      created_by: caller.id,
    });

    if (agentError) {
      console.error("Agent error:", agentError);
      // Rollback
      await supabaseAdmin.from("profiles").delete().eq("user_id", newUserId);
      await supabaseAdmin.auth.admin.deleteUser(newUserId);
      return new Response(
        JSON.stringify({ error: agentError.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 4. Create user role with NO permissions by default
    // Super Admin must explicitly grant permissions after creation
    const { error: roleInsertError } = await supabaseAdmin.from("user_roles").insert({
      user_id: newUserId,
      role: "agent",
      assigned_by: caller.id,
      permissions: {
        can_manage_deposits: false,
        can_manage_withdrawals: false,
        can_view_profiles: false,
        can_view_transaction_history: false,
        can_manage_users: false,
      },
    });

    if (roleInsertError) {
      console.error("Role error:", roleInsertError);
      // Rollback
      await supabaseAdmin.from("agents").delete().eq("user_id", newUserId);
      await supabaseAdmin.from("profiles").delete().eq("user_id", newUserId);
      await supabaseAdmin.auth.admin.deleteUser(newUserId);
      return new Response(
        JSON.stringify({ error: roleInsertError.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 5. Log the action in audit_logs
    await supabaseAdmin.from("audit_logs").insert({
      user_id: caller.id,
      action: "CREATE",
      entity_type: "agent",
      entity_id: newUserId,
      new_data: {
        agent_code: agent_code.toUpperCase(),
        email,
        full_name,
        max_approval_amount,
      },
    });

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Agent berhasil dibuat",
        agent_id: newUserId,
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
