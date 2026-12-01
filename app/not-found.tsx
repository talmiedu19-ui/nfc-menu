export default function NotFound() {
  return (
    <main className="status-page">
      <div className="status-card">
        <span className="status-emoji" aria-hidden="true">
          🔎
        </span>
        <h1>התפריט לא נמצא</h1>
        <p>הקישור אינו תקין או שהעסק הוסר. כדאי לסרוק שוב את התג.</p>
      </div>
    </main>
  );
}
