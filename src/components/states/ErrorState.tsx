export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="panel state state--error" role="alert">
      <span className="chip">error</span>
      <h2 className="state__title">The player could not render this plan</h2>
      <p className="state__body">
        {message} Nothing was recorded or changed; the plan data is the problem, not the trace.
      </p>
      {onRetry ? (
        <button type="button" className="btn" onClick={onRetry}>
          Reload the page
        </button>
      ) : null}
    </div>
  );
}
