
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import CreateStore from "./CreateStore";
import AddProduct from "./AddProduct";
import EditProduct from "./EditProduct";
import { apiRequest } from "../lib/api";
function SellerDashboard({ profile, onLogout, onNavigate }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [stores, setStores] = useState([]);
const [storesLoading, setStoresLoading] = useState(true);
const [storesError, setStoresError] = useState("");
const [categories, setCategories] = useState([]);
const [showAddProduct, setShowAddProduct] = useState(false);
const [products, setProducts] = useState([]);
const [productsLoading, setProductsLoading] = useState(false);
const [productsError, setProductsError] = useState("");
const [editingProduct, setEditingProduct] = useState(null);

const [orders, setOrders] = useState([]);
const [ordersLoading, setOrdersLoading] = useState(false);
const [ordersError, setOrdersError] = useState("");




async function loadStores() {
  setStoresLoading(true);
  setStoresError("");

  try {
    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError) throw userError;
    if (!userData.user) {
      throw new Error("Please log in first.");
    }

    
    const { data: businesses, error: businessError } =
      await supabase
        .from("businesses")
        .select("id")
        .eq("owner_id", userData.user.id);

    if (businessError) throw businessError;

    const businessIds = (businesses || []).map(
      (business) => business.id
    );

    if (businessIds.length === 0) {
      setStores([]);
      return;
    }

    
    const { data: sellerStores, error: storeError } =
      await supabase
        .from("stores")
        .select("id, name, slug, description, status")
        .in("business_id", businessIds);

    if (storeError) throw storeError;

    setStores(sellerStores || []);
  } catch (err) {
    setStoresError(err.message);
  } finally {
    setStoresLoading(false);
  }
}

useEffect(() => {
  loadStores();
}, []);

useEffect(() => {
  async function loadCategories() {
    const { data, error } = await supabase
      .from("categories")
      .select("id, name")
      .order("name");

    if (error) {
      console.error("Category loading failed:", error.message);
      return;
    }

    setCategories(data || []);
  }


  loadCategories();
}, []);


async function loadProducts() {
  setProductsLoading(true);
  setProductsError("");

  try {
    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError) throw userError;
    if (!userData.user) {
      throw new Error("Please log in first.");
    }

    const { data: businesses, error: businessError } =
      await supabase
        .from("businesses")
        .select("id")
        .eq("owner_id", userData.user.id);

    if (businessError) throw businessError;

    const { data: sellerStores, error: storeError } =
      await supabase
        .from("stores")
        .select("id")
        .in(
          "business_id",
          (businesses || []).map((b) => b.id)
        );

    if (storeError) throw storeError;

    const storeIds = (sellerStores || []).map((s) => s.id);

    if (storeIds.length === 0) {
      setProducts([]);
      return;
    }

    const { data, error } = await supabase
      .from("products")
      .select(
       "id, name, description, image_url, is_active, store_id, product_variants(id, sku, price, stock_quantity)"
      )
      .in("store_id", storeIds)
      .order("created_at", { ascending: false });

    if (error) throw error;

    setProducts(data || []);
  } catch (err) {
    setProductsError(err.message);
  } finally {
    setProductsLoading(false);
  }
}

useEffect(() => {
  if (activeTab === "products") {
    loadProducts();
  }
}, [activeTab]);

async function loadSellerOrders() {
  setOrdersLoading(true);
  setOrdersError("");

  try {
    const result = await apiRequest('/api/seller/orders', { authenticated: true });

    if (!Array.isArray(result)) {
      throw new Error("Unexpected orders response.");
    }

    setOrders(result);
  } catch (error) {
    console.error("Seller orders error:", error);
    setOrdersError(error.message);
  } finally {
    setOrdersLoading(false);
  }
}

useEffect(() => {
  if (activeTab === "orders") {
    loadSellerOrders();
  }
}, [activeTab]);



async function toggleProductStatus(product) {
  const newStatus = !product.is_active;

  const { error } = await supabase
    .from("products")
    .update({ is_active: newStatus })
    .eq("id", product.id)
    .select("id")
    .single();

  if (error) {
    alert("Unable to update product status: " + error.message);
    return;
  }

  await loadProducts();
}



  return (
    <div className="seller-dashboard">
      <header className="seller-header">
  <h1>AppliancesEverywhere</h1>

  <button
    type="button"
    className="seller-logout-button"
    onClick={onLogout}
  >
    Logout
  </button>
</header>

      <div className="seller-layout">
        <aside className="seller-sidebar">
          <h2>Seller Dashboard</h2>
          <p>Welcome, {profile?.full_name || "Seller"}</p>

          <nav>
          <button type="button" onClick={() => onNavigate('home')}>Home</button>
          <button type="button" onClick={() => onNavigate('categories')}>Categories</button>
          <button type="button" onClick={() => onNavigate('my-account')}>My Account</button>
          <button type="button" onClick={() => onNavigate('my-addresses')}>My Addresses</button>
          <button type="button" onClick={() => onNavigate('payment-settings')}>Payment Settings</button>
            <button onClick={() => setActiveTab("overview")}>
              Overview
            </button>

            <button onClick={() => setActiveTab("products")}>
              My Products
            </button>

            <button onClick={() => setActiveTab("orders")}>
              Orders
            </button>

            <button onClick={() => setActiveTab("store")}>
              Store Settings
            </button>
            
          </nav>
        </aside>

        <main className="seller-content">
          {activeTab === "overview" && (
            <section>
              <h2>Dashboard Overview</h2>
              <p>Manage your appliance business from here.</p>

              <div className="seller-stats">
                <div className="stat-card">
                  <h3>Total Products</h3>
                  <p>{products.length}</p>
                </div>

                <div className="stat-card">
                  <h3>Total Orders</h3>
                  <p>{orders.length}</p>
                </div>

                <div className="stat-card">
  <h3>Total Order Value</h3>
  <p>
    {orders
      .filter(
        (order) =>
          !["cancelled", "canceled"].includes(
            order.status?.toLowerCase()
          )
      )
      .reduce(
        (total, order) =>
          total + Number(order.subtotal || 0),
        0
      )
      .toFixed(2)}{" "}
    SAR
  </p>
</div>
              </div>
            </section>
          )}

          
{activeTab === "products" && (
  <section>
    <h2>My Products</h2>

    {editingProduct ? (
  <EditProduct
    product={editingProduct}
    onSaved={async () => {
      setEditingProduct(null);
      await loadProducts();
    }}
    onCancel={() => setEditingProduct(null)}
  />
) : showAddProduct ? (
  <AddProduct
        stores={stores}
        categories={categories}
        onCreated={async () => {
          setShowAddProduct(false);
          await loadProducts();
        }}
        onCancel={() => setShowAddProduct(false)}
      />
    ) : (
      <>
        <button
          onClick={() => setShowAddProduct(true)}
          disabled={storesLoading || stores.length === 0}
        >
          + Add Appliance
        </button>

        {storesLoading && <p>Loading stores...</p>}

        {!storesLoading && stores.length === 0 && (
          <p>
            Create a store in Store Settings before adding appliances.
          </p>
        )}

        {productsLoading ? (
          <p>Loading products...</p>
        ) : productsError ? (
          <p className="error">{productsError}</p>
        ) : products.length === 0 ? (
          <p>No appliances added yet.</p>
        ) : (
          <div className="seller-stats">
            
{products.map((product) => (
  <div className="stat-card" key={product.id}>
    <div className="seller-product-image">
      {product.image_url ? (
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
        />
      ) : (
        <span>🛍️</span>
      )}
    </div>

    <h3>{product.name}</h3>

                <p>{product.description || "No description"}</p>

                <small>
                  Status: {product.is_active ? "Active" : "Inactive"}
                </small>

                {product.product_variants?.map((variant) => (
                  <div key={variant.id}>
                    <p>SKU: {variant.sku}</p>
                    <p>Price: {variant.price} SAR</p>
                    <p>Stock: {variant.stock_quantity}</p>
                  </div>
                ))}


<button
  type="button"
  onClick={() => toggleProductStatus(product)}
>
  {product.is_active ? "Deactivate" : "Activate"}
</button>

                <button
  type="button"
  onClick={() => setEditingProduct(product)}
  disabled={!product.product_variants?.length}
>
  Edit Appliance
</button>
              </div>
            ))}
          </div>
        )}
      </>
    )}
  </section>
)}


          
{activeTab === "orders" && (
  <section>
    <h2>Customer Orders</h2>
    <p>View orders placed for your appliances.</p>

    <button
      type="button"
      onClick={loadSellerOrders}
      disabled={ordersLoading}
    >
      Refresh Orders
    </button>

    {ordersLoading ? (
      <p>Loading orders...</p>
    ) : ordersError ? (
      <p className="error" role="alert">
        {ordersError}
      </p>
    ) : orders.length === 0 ? (
      <p>No customer orders found.</p>
    ) : (
      <div className="seller-stats">
        {orders.map((order) => (
          <div className="stat-card" key={order.id}>
            <h3>{order.stores?.name || "Store"}</h3>

            <p>
              <strong>Order ID:</strong> {order.id}
            </p>

            <p>
              <strong>Date:</strong>{" "}
              {new Date(order.created_at).toLocaleDateString()}
            </p>

            <p>
              <strong>Status:</strong> {order.status}
            </p>

            <p>
              <strong>Subtotal:</strong>{" "}
              {Number(order.subtotal).toFixed(2)} SAR
            </p>

            <p>
              <strong>Shipping:</strong>{" "}
              {Number(order.shipping_total).toFixed(2)} SAR
            </p>

            <h4>Purchased Products</h4>

            {(order.order_items || []).length === 0 ? (
              <p>No products found for this order.</p>
            ) : (
              order.order_items.map((item) => (
                <div key={item.id}>
                  <p>
                    <strong>{item.product_name}</strong>
                  </p>
                  <p>SKU: {item.sku}</p>
                  <p>Quantity: {item.quantity}</p>
                  <p>
                    Unit Price:{" "}
                    {Number(item.unit_price).toFixed(2)} SAR
                  </p>
                  <p>
                    Line Total:{" "}
                    {Number(item.line_total).toFixed(2)} SAR
                  </p>
                  <hr />
                </div>
              ))
            )}
          </div>
        ))}
      </div>
    )}
  </section>
)}


          

{activeTab === "store" && (
  <section>
    <h2>Store Settings</h2>

    {storesLoading ? (
      <p>Loading your stores...</p>
    ) : storesError ? (
      <p className="error">{storesError}</p>
    ) : (
      <>
        <h3>My Stores</h3>

        

        

        {stores.length === 0 ? (
          <p>You have not registered a store yet.</p>
        ) : (
          <div className="seller-stats">
            {stores.map((store) => (
              <div className="stat-card" key={store.id}>
                <h3>{store.name}</h3>
                <p>{store.description || "No description"}</p>
                <small>Status: {store.status}</small>
              </div>
            ))}
          </div>
        )}

        <CreateStore
          onCreated={async () => {
            await loadStores();
          }}
          onCancel={() => setActiveTab("overview")}
        />
      </>
    )}
  </section>
)}


        </main>
      </div>
    </div>
  );
}

export default SellerDashboard;
