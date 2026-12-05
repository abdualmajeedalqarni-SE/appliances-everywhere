
import { useState } from "react";
import { supabase } from "../lib/supabase";

function EditProduct({ product, onSaved, onCancel }) {
  const variant = product.product_variants?.[0];

  const [name, setName] = useState(product.name || "");
  const [description, setDescription] = useState(
    product.description || ""
  );
  const [price, setPrice] = useState(
    variant?.price?.toString() || ""
  );
  const [stock, setStock] = useState(
    variant?.stock_quantity?.toString() ?? ""
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!variant) {
      setError("This product has no variant to edit.");
      return;
    }

    if (
      !name.trim() ||
      price.trim() === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) <= 0 ||
      stock.trim() === "" ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      setError("Enter a valid name, price, and stock quantity.");
      return;
    }

    setLoading(true);

    try {
      const { error: productError } = await supabase
        .from("products")
        .update({
          name: name.trim(),
          description: description.trim() || null,
        })
        .eq("id", product.id);

      if (productError) throw productError;

      const { error: variantError } = await supabase
        .from("product_variants")
        .update({
          price: Number(price),
          stock_quantity: Number(stock),
        })
        .eq("id", variant.id);

      if (variantError) throw variantError;

      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="create-store">
      <h2>Edit Appliance</h2>

      <form onSubmit={handleSubmit}>
        <label htmlFor="editName">Appliance Name</label>
        <input
          id="editName"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <label htmlFor="editDescription">Description</label>
        <textarea
          id="editDescription"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <label htmlFor="editPrice">Price (SAR)</label>
        <input
          id="editPrice"
          type="number"
          min="0.01"
          step="0.01"
          required
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />

        <label htmlFor="editStock">Stock Quantity</label>
        <input
          id="editStock"
          type="number"
          min="0"
          step="1"
          required
          value={stock}
          onChange={(e) => setStock(e.target.value)}
        />

        {error && <p className="error" role="alert">{error}</p>}

        <div className="form-actions">
          <button type="submit" disabled={loading}>
            {loading ? "Saving..." : "Save Changes"}
          </button>

          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}

export default EditProduct;
