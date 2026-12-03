import type { DemoField } from "../lib/demo";

export interface InputBarProps {
  fields: DemoField[];
  values: Record<string, string>;
  onChange: (name: string, value: string) => void;
  onReset: () => void;
  /** Why the current input cannot be drawn. The player below keeps the last good run. */
  error: string | null;
  pending: boolean;
}

/**
 * Editable input for the current demo.
 *
 * Problem-agnostic: the fields come from the demo spec, so one problem can ask
 * for a single string and another for numbers plus a target.
 */
export function InputBar({ fields, values, onChange, onReset, error, pending }: InputBarProps) {
  return (
    <div className="input-bar" data-testid="input-bar">
      <div className="input-bar__row">
        {fields.map((field) => (
          <label key={field.name} className="input-bar__field">
            <span className="label">{field.label}</span>
            {field.hint ? <span className="hint">{field.hint}</span> : null}
            <input
              className={field.wide ? "input input--wide" : "input"}
              value={values[field.name] ?? ""}
              placeholder={field.placeholder}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              aria-invalid={error ? true : undefined}
              data-testid={"input-" + field.name}
              onChange={(event) => onChange(field.name, event.target.value)}
            />
          </label>
        ))}
        <button type="button" className="btn input-bar__reset" onClick={onReset}>
          Reset input
        </button>
      </div>
      {error ? (
        <p className="input-bar__msg input-bar__msg--error" role="alert" data-testid="input-error">
          {error} Showing the last good run.
        </p>
      ) : pending ? (
        <p className="input-bar__msg" data-testid="input-pending">
          re-tracing...
        </p>
      ) : (
        <p className="input-bar__msg">Every change re-runs the solution and rebuilds the steps.</p>
      )}
    </div>
  );
}
