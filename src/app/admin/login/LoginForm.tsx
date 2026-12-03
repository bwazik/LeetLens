"use client";

import { useActionState } from "react";
import { login, type LoginState } from "../actions";

const initial: LoginState = {};

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, initial);

  return (
    <form action={action} className="admin-login__form">
      <input type="hidden" name="next" value={next} />
      <label className="admin-login__label" htmlFor="password">
        Password
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        className="admin-login__input"
        required
      />
      <button type="submit" className="admin-login__submit" disabled={pending}>
        {pending ? "Checking…" : "Sign in"}
      </button>
      {state.error ? (
        <p className="admin-login__error" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
