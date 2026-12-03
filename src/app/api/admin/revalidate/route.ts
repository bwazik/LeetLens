import { cookies } from "next/headers";
import { updateTag } from "next/cache";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/admin/session";
import { PROBLEMS_TAG } from "@/lib/problems/queries";

/**
 * Drop the cached problem pages after a write.
 *
 * `updateTag` is the Next 16 call that expires the entry now and refreshes it in
 * the same request, so the person who made the edit sees it without a deploy.
 * The route is behind the admin session: nothing here is public.
 */
export async function POST() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await verifySessionToken(token))) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  updateTag(PROBLEMS_TAG);
  return Response.json({ ok: true, tag: PROBLEMS_TAG });
}
