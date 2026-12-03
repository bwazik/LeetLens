export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="panel state">
      <span className="chip">empty</span>
      <h2 className="state__title">{title}</h2>
      <p className="state__body">{body}</p>
    </div>
  );
}
