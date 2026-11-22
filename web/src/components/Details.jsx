/** Label/value list. `rows` is an array of [label, value, { mono }] tuples. */
export default function Details({ rows }) {
  return (
    <dl className="details">
      {rows.map(([label, value, opts]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className={opts?.mono ? "mono" : undefined}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
