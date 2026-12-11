/** Consistent portal page title block. */
export default function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="page-header">
      {eyebrow && <p className="page-eyebrow">{eyebrow}</p>}
      <div className="page-header-row">
        <div className="page-header-copy">
          <h1>{title}</h1>
          {description && <p className="page-desc">{description}</p>}
        </div>
        {actions ? <div className="page-actions">{actions}</div> : null}
      </div>
    </header>
  );
}
