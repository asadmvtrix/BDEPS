import CopyButton from "./ui/CopyButton";

/** Label/value list. `rows` is [label, value, { mono, copy }] tuples. */
export default function Details({ rows }) {
  return (
    <dl className="details">
      {rows.map(([label, value, opts]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className={opts?.mono ? "mono" : undefined}>
            <span className="details-value">{value}</span>
            {opts?.copy && (opts.copy === true ? value : opts.copy) ? (
              <CopyButton value={opts.copy === true ? value : opts.copy} />
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
