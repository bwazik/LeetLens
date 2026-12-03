import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/admin/session";
import { PROBLEMS_TAG } from "@/lib/problems/queries";

/**
 * Drop the cached problem pages after a write.
 *
 * The route is behind the admin session: nothing here is public. Inside a route
 * handler the call is `revalidateTag` with a profile (`updateTag` is reserved for
 * server actions), and it expires every entry carrying the tag, so the next
 * request rebuilds the page from the database without a deploy.
 */
export async function POST() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await verifySessionToken(token))) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  revalidateTag(PROBLEMS_TAG, "max");
  return Response.json({ ok: true, tag: PROBLEMS_TAG });
}
