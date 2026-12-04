import { getCurrentUser } from "@/shared/auth/session";
import { getGrandBodyLogo } from "@/modules/lodges";

export const dynamic = "force-dynamic";

// Grand body emblems are not in a public folder: only signed-in users can load them.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { id } = await params;
  const logo = await getGrandBodyLogo(id);
  if (!logo) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(logo.data), {
    headers: {
      "Content-Type": logo.mimeType,
      "Content-Length": String(logo.data.length),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
