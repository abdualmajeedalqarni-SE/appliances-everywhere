
import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api";



function MyOrders({ onBack }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      try {
        const result = await apiRequest('/api/orders', { authenticated: true });
        if (!Array.isArray(result)) throw new Error('Unexpected orders response.');

        if (active) setOrders(result);
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOrders();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="content">
      <button type="button" onClick={onBack}>
        ← Back
      </button>

      <h1>My Orders</h1>
      <p>View your previous purchases from AppliancesEverywhere.</p>

      {loading && <p>Loading your orders...</p>}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && orders.length === 0 && (
        <p>You haven't placed any orders yet.</p>
      )}

      {!loading &&
        !error &&
        orders.map((order) => (
          <section className="create-store" key={order.id}>
            <h2>Order #{order.order_number}</h2>

            <p>
              <strong>Date:</strong>{" "}
              {new Date(order.created_at).toLocaleDateString()}
            </p>

            <p>
              <strong>Status:</strong> {order.status}
            </p>

            <p>
              <strong>Total:</strong>{" "}
              {Number(order.total).toFixed(2)} {order.currency}
            </p>

            {(order.store_orders || []).map((storeOrder) => (
              <div key={storeOrder.id} className="stat-card">
                <h3>
                  {storeOrder.stores?.name || "Store"}
                </h3>

                <p>
                  <strong>Store Order Status:</strong>{" "}
                  {storeOrder.status}
                </p>

                {(storeOrder.order_items || []).map((item) => (
                  <div key={item.id}>
                    <p>
                      <strong>Product:</strong> {item.product_name}
                    </p>

                    <p>SKU: {item.sku}</p>
                    <p>Quantity: {item.quantity}</p>

                    <p>
                      Unit Price:{" "}
                      {Number(item.unit_price).toFixed(2)}{" "}
                      {order.currency}
                    </p>

                    <p>
                      Line Total:{" "}
                      {Number(item.line_total).toFixed(2)}{" "}
                      {order.currency}
                    </p>

                    <hr />
                  </div>
                ))}
              </div>
            ))}
          </section>
        ))}
    </main>
  );
}

export default MyOrders;
