import { NextResponse } from "next/server";
import { db } from "@/server/db/client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db.$queryRawUnsafe<
      Array<{ db_name: string; pg_version: string }>
    >(`SELECT current_database() AS db_name, split_part(version(), ' ', 1) || ' ' || split_part(version(), ' ', 2) AS pg_version`);
    const info = rows[0];
    return NextResponse.json({
      status: "ok",
      database: "reachable",
      provider: "postgresql",
      databaseName: info?.db_name ?? "postgres",
      engine: info?.pg_version ?? "PostgreSQL",
    });
  } catch {
    return NextResponse.json({ status: "error", database: "unreachable" }, { status: 503 });
  }
}
