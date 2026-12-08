import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { summarizeRace, type RaceHistory } from "@/lib/utils/race-recap";

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[a-z0-9]{5}$/i.test(code)) return NextResponse.json({ error: "invalid_room" }, { status: 400 });

  try {
    const { data, error } = await createAdminClient().rpc("get_finished_race_history", { p_room_code: code.toUpperCase() });
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "room_unavailable" }, { status: 404 });
    return NextResponse.json({ highlights: summarizeRace(data as RaceHistory) });
  } catch {
    return NextResponse.json({ error: "recap_unavailable" }, { status: 503 });
  }
}
