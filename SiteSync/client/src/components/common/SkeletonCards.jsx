export function SkeletonCards({ count = 3 }) {
  return (
    <div className="cards-grid-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="skeleton-card">
          <div className="skeleton" style={{ height: 150, width: '100%' }} />
          <div className="skeleton" style={{ height: 18, width: '40%' }} />
          <div className="skeleton" style={{ height: 22, width: '85%' }} />
          <div className="skeleton" style={{ height: 14, width: '100%' }} />
          <div className="skeleton" style={{ height: 14, width: '70%' }} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonArticle() {
  return (
    <div className="article-wrap" aria-busy="true" aria-label="Loading article">
      <div className="skeleton" style={{ height: 18, width: 120, marginBottom: 16 }} />
      <div className="skeleton" style={{ height: 38, width: '82%', marginBottom: 12 }} />
      <div className="skeleton" style={{ height: 18, width: '45%', marginBottom: 28 }} />
      <div className="card">
        <div className="card-body" style={{ display: 'grid', gap: 14 }}>
          <div className="skeleton" style={{ height: 18, width: '100%' }} />
          <div className="skeleton" style={{ height: 18, width: '94%' }} />
          <div className="skeleton" style={{ height: 18, width: '88%' }} />
          <div className="skeleton" style={{ height: 18, width: '65%' }} />
        </div>
      </div>
    </div>
  );
}
