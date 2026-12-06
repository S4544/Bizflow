import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { assertPermission } from "@/server/auth/permissions";
import { getContext } from "@/server/context";
import { evidenceService } from "@/server/services/evidence.service";

export const dynamic = "force-dynamic";

/** Serves a local demo attachment, scoped to the server-resolved organization and RBAC. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let ctx;
  try {
    ctx = await getContext();
    assertPermission(ctx, "evidence:read");
  } catch (e) {
    if (e instanceof AppError && e.code === "UNAUTHORIZED") {
      return new NextResponse("Unauthorized", { status: 401 });
    }
    return new NextResponse("Forbidden", { status: 403 });
  }
  const file = await evidenceService.read(ctx, id).catch(() => null);
  if (!file) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": `inline; filename="${encodeURIComponent(file.fileName)}"`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
