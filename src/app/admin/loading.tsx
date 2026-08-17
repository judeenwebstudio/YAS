export default function AdminLoading() {
  return (
    <div style={{ padding: "24px", width: "100%" }}>
      <div style={{ marginBottom: "24px" }}>
        <div style={{ width: "120px", height: "12px", background: "#e2e8f0", borderRadius: "4px", marginBottom: "8px" }} />
        <div style={{ width: "240px", height: "28px", background: "#cbd5e1", borderRadius: "6px" }} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginBottom: "24px" }}>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} style={{ background: "#ffffff", padding: "20px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <div style={{ width: "80px", height: "12px", background: "#f1f5f9", borderRadius: "4px", marginBottom: "12px" }} />
            <div style={{ width: "100px", height: "24px", background: "#cbd5e1", borderRadius: "4px" }} />
          </div>
        ))}
      </div>

      <div style={{ background: "#ffffff", padding: "24px", borderRadius: "8px", border: "1px solid #e2e8f0", height: "300px" }}>
        <div style={{ width: "180px", height: "20px", background: "#cbd5e1", borderRadius: "4px", marginBottom: "16px" }} />
        <div style={{ width: "100%", height: "12px", background: "#f1f5f9", borderRadius: "4px", marginBottom: "8px" }} />
        <div style={{ width: "80%", height: "12px", background: "#f1f5f9", borderRadius: "4px" }} />
      </div>
    </div>
  );
}
