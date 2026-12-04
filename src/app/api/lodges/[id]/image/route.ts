import { getCurrentUser } from "@/shared/auth/session";
import { getLodgeImage } from "@/modules/lodges";

export const dynamic = "force-dynamic";

// Lodge images are not in a public folder: only signed-in users can load them.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { id } = await params;
  const image = await getLodgeImage(id);
  if (!image) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": image.mimeType,
      "Content-Length": String(image.data.length),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
      "Cache-Control": "private, no-cache", // a replaced image shows at once
    },
  });
}
