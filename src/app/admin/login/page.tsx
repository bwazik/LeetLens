import { LoginForm } from "./LoginForm";

// Reads cookies / search params, so it must not be prerendered.
export const instant = false;

export default async function AdminLogin({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <div className="admin-login">
      <h1 className="admin-login__title">Admin</h1>
      <p className="admin-login__note">One password. Nothing public here.</p>
      <LoginForm next={next ?? "/admin"} />
    </div>
  );
}
