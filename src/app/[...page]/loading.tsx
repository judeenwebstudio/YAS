export default function CatalogLoading() {
  return <section className="section listing-loading" aria-busy="true" aria-label="Loading storefront"><div/><div/><div className="loading-grid">{[1, 2, 3, 4].map((item) => <span key={item}/>)}</div></section>;
}
