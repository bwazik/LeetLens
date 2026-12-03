import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/admin/session";

/** Whether this browser holds a valid admin session. Used to show admin-only controls. */
export async function GET() {
  let admin = false;
  try {
    const jar = await cookies();
    admin = await verifySessionToken(jar.get(SESSION_COOKIE)?.value);
  } catch {
    admin = false;
  }
  return Response.json({ admin });
}
