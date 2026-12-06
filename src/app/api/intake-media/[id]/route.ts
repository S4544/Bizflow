import { NextResponse } from "next/server";
import { getContext } from "@/server/context";
import { assertPermission } from "@/server/auth/permissions";
import { intakeService } from "@/server/services/intake.service";
import { AppError } from "@/lib/errors";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const ctx = await getContext();
    assertPermission(ctx, "intake:use");
    const res = await intakeService.readDraftMedia(ctx, id);
    if (!res) {
      return NextResponse.json({ error: "Intake media not found." }, { status: 404 });
    }
    const safeFileName = res.fileName.replace(/["\\\r\n]/g, "_");
    return new NextResponse(new Uint8Array(res.bytes), {
      headers: {
        "Content-Type": res.mimeType || "application/octet-stream",
        "Content-Disposition": `inline; filename="${safeFileName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store, max-age=0",
      },
    });
  } catch (err) {
    if (err instanceof AppError) {
      const status =
        err.code === "UNAUTHORIZED"
          ? 401
          : err.code === "FORBIDDEN"
            ? 403
            : err.code === "NOT_FOUND"
              ? 404
              : 400;
      return NextResponse.json({ error: err.message }, { status });
    }
    return NextResponse.json({ error: "Intake media not found." }, { status: 404 });
  }
}
