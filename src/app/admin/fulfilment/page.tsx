import { Truck } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { QikinkTestCard } from "@/components/admin/qikink-test-card";

export default async function AdminFulfilmentPage() {
  await requireAdmin();

  return (
    <div className="admin-page">
      <div className="admin-top">
        <div>
          <span className="eyebrow">QIKINK FULFILMENT INTEGRATION</span>
          <h1>Fulfilment</h1>
        </div>
      </div>

      <div className="admin-panel">
        <Truck />
        <h2>Manage fulfilment</h2>
        <p>Monitor print-on-demand orders, track courier dispatches, and trigger single-order status sync with Qikink sandbox API.</p>
      </div>

      <QikinkTestCard />
    </div>
  );
}
