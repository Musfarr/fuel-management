import { PageHeader } from '../components/ui/PageHeader'

export default function PlaceholderPage({ title, message }) {
  return (
    <div>
      <PageHeader title={title} />
      <div className="card">
        <div className="card-body text-center py-5">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ width: 48, height: 48, color: 'var(--cowal-muted)', margin: '0 auto 1rem' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-.208 2.433-.319 3.746-.319s2.574.111 3.746.319m-9.964 0c-1.171.208-2.433.319-3.746.319s-2.574-.111-3.746-.319M9.879 7.519C9.5 7.5 9.095 7.5 8.664 7.5c-3.866 0-7 2.239-7 5 0 .971.366 1.879 1.004 2.625M9.879 7.519C12.151 7.121 14.325 7 15.75 7c3.866 0 7 2.239 7 5 0 .971-.366 1.879-1.004 2.625M3.664 15.125c1.171-.208 2.433-.319 3.746-.319s2.574.111 3.746.319m-9.964 0c-1.171.208-2.433.319-3.746.319s-2.574-.111-3.746-.319m9.964 0c1.171-.208 2.433-.319 3.746-.319s2.574.111 3.746.319" />
          </svg>
          <p className="text-muted mb-0">{message || 'This section is under construction.'}</p>
        </div>
      </div>
    </div>
  )
}
