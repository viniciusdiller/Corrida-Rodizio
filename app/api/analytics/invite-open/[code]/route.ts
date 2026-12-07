import { isSameOrigin } from "@/lib/analytics/same-origin";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });

  const { code } = await params;
  if (!/^[A-Z0-9]{5}$/.test(code)) return new Response(null, { status: 400 });

  try {
    const { error } = await createAdminClient().rpc("record_race_invite_open", { p_room_code: code });
    if (error) throw error;
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Could not record invite open", error);
    return new Response(null, { status: 503 });
  }
}
