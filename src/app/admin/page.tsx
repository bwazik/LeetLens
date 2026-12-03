import { logout, requireAdmin } from "./actions";

// Reads cookies / search params, so it must not be prerendered.
export const instant = false;

export default async function AdminHome() {
  await requireAdmin();

  return (
    <div className="admin-home">
      <h1 className="admin-home__title">Admin</h1>
      <p className="admin-home__note">
        Signed in. The CRUD screens land in the admin phase; this page exists so the
        gate has something behind it.
      </p>
      <form action={logout}>
        <button type="submit" className="admin-login__submit">
          Sign out
        </button>
      </form>
    </div>
  );
}
