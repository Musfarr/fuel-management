export function PageHeader({ title, breadcrumb, actions }) {
  return (
    <div className="page-header d-flex justify-content-between align-items-start flex-wrap gap-2">
      <div>
        <h1>{title}</h1>
        {breadcrumb && (
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb">{breadcrumb}</ol>
          </nav>
        )}
      </div>
      {actions && <div className="d-flex gap-2">{actions}</div>}
    </div>
  )
}
