export default function ProductsLoading() {
  return (
    <div className="admin-page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <div style={{ width: "140px", height: "20px", background: "#cbd5e1", borderRadius: "4px", marginBottom: "8px" }} />
          <div style={{ width: "240px", height: "12px", background: "#f1f5f9", borderRadius: "4px" }} />
        </div>
        <div style={{ display: "flex", gap: "12px" }}>
          <div style={{ width: "160px", height: "36px", background: "#e2e8f0", borderRadius: "6px" }} />
          <div style={{ width: "120px", height: "36px", background: "#cbd5e1", borderRadius: "6px" }} />
        </div>
      </div>

      <div style={{ background: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <div style={{ height: "40px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }} />
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: "16px", padding: "12px 16px", borderBottom: "1px solid #f1f5f9" }}>
            <div style={{ width: "40px", height: "40px", background: "#e2e8f0", borderRadius: "6px" }} />
            <div style={{ flex: 1, height: "14px", background: "#cbd5e1", borderRadius: "4px" }} />
            <div style={{ width: "80px", height: "14px", background: "#e2e8f0", borderRadius: "4px" }} />
            <div style={{ width: "60px", height: "14px", background: "#e2e8f0", borderRadius: "4px" }} />
          </div>
        ))}
      </div>
    </div>
  );
}
