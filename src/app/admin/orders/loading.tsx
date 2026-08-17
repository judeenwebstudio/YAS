export default function OrdersLoading() {
  return (
    <div style={{ padding: "24px", width: "100%" }}>
      <div style={{ marginBottom: "20px" }}>
        <div style={{ width: "120px", height: "14px", background: "#e2e8f0", borderRadius: "4px", marginBottom: "8px" }} />
        <div style={{ width: "200px", height: "28px", background: "#cbd5e1", borderRadius: "6px" }} />
      </div>

      <div style={{ background: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <div style={{ height: "40px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }} />
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: "16px", padding: "14px 16px", borderBottom: "1px solid #f1f5f9" }}>
            <div style={{ width: "100px", height: "14px", background: "#cbd5e1", borderRadius: "4px" }} />
            <div style={{ flex: 1, height: "14px", background: "#e2e8f0", borderRadius: "4px" }} />
            <div style={{ width: "80px", height: "14px", background: "#e2e8f0", borderRadius: "4px" }} />
          </div>
        ))}
      </div>
    </div>
  );
}
