import { isSameOrigin } from "@/lib/analytics/same-origin";
import { trafficSections, type TrafficSection } from "@/lib/admin/statistics";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });

  // The client sends one short category. Bound the bytes before validating it.
  const reader = request.body?.getReader();
  if (!reader) return new Response(null, { status: 400 });

  const decoder = new TextDecoder();
  let section = "";
  let size = 0;
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      size += chunk.value.byteLength;
      if (size > 16) {
        void reader.cancel().catch(() => undefined);
        return new Response(null, { status: 413 });
      }
      section += decoder.decode(chunk.value, { stream: true });
    }
    section += decoder.decode();
  } catch {
    return new Response(null, { status: 400 });
  }

  if (!trafficSections.includes(section as TrafficSection)) {
    return new Response(null, { status: 400 });
  }

  try {
    const { error } = await createAdminClient().rpc("record_admin_page_view", { p_section: section });
    if (error) throw error;
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Could not record page view", error);
    return new Response(null, { status: 503 });
  }
}
