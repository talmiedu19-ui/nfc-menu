export function InactiveBusiness({ name }: { name: string }) {
  return (
    <main className="status-page">
      <div className="status-card">
        <span className="status-emoji" aria-hidden="true">
          🔒
        </span>
        <h1>{name}</h1>
        <p>התפריט אינו זמין כרגע. אפשר לפנות ישירות לעסק.</p>
      </div>
    </main>
  );
}
