/** Row of summary numbers. `tiles` is an array of { label, value, tone }. */
export default function StatTiles({ tiles }) {
  return (
    <div className="tiles">
      {tiles.map((t) => (
        <div key={t.label} className={`tile ${t.tone ?? ""}`}>
          <div className="tile-value">{t.value}</div>
          <div className="tile-label">{t.label}</div>
        </div>
      ))}
    </div>
  );
}
