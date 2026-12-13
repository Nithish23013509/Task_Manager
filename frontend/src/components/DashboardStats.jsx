export default function DashboardStats({ columns, tasks }) {
  const total = Object.values(tasks).flat().length;
  let angle = 0;
  const segments = columns.map((c, index) => {
    const start = angle;
    angle += (360 * tasks[c.id].length) / (total || 1);
    return "var(--tone" + (index % 5) + ") " + start + "deg " + angle + "deg";
  });
  return (
    <section className="summary">
      <div
        className="chart"
        style={{
          background: total
            ? "conic-gradient(" + segments.join(",") + ")"
            : undefined,
        }}
      >
        <div>
          <strong>{total}</strong>Total tasks
        </div>
      </div>
      <div>
        <h2>Tasks by column</h2>
        {columns.map((c) => (
          <div className="row" key={c.id}>
            <i />
            {c.name}
            <strong>{tasks[c.id].length}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}
