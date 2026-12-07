import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin/session";
import { statsRanges } from "@/lib/admin/statistics";
import { createAdminClient } from "@/lib/supabase/admin";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  if (!isAdminAuthenticated(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers });
  }

  const { searchParams } = new URL(request.url);
  const requestedRange = searchParams.get("days") ?? "30";
  const range = statsRanges.find((value) => String(value) === requestedRange);
  const username = searchParams.get("username")?.trim().toUpperCase() || null;

  if (range === undefined) {
    return NextResponse.json({ error: "Invalid date range" }, { status: 400, headers });
  }

  const days = range === "all" ? null : range;

  try {
    const supabase = createAdminClient();
    const [{ data, error }, funnel] = await Promise.all([
      supabase.rpc("get_admin_statistics", { p_days: days, p_username: username }),
      username ? null : supabase.rpc("get_admin_race_funnel", { p_days: days }),
    ]);
    if (error || !data) throw error ?? new Error("Missing statistics");
    if (funnel?.error) console.error("Could not load race invite funnel", funnel.error);
    const report = username ? data : { ...data, raceFunnel: funnel?.data ?? null };
    return NextResponse.json(report, { headers });
  } catch (error) {
    console.error("Could not load admin statistics", error);
    return NextResponse.json({ error: "Could not load statistics" }, { status: 500, headers });
  }
}
