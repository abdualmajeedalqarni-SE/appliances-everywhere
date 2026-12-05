
import { useState } from "react";
import { supabase } from "../lib/supabase";

function AddProduct({ stores, categories, onCreated, onCancel }) {
  const [storeId, setStoreId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sku, setSku] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!storeId || !name.trim() || !sku.trim()) {
      setError("Store, product name, and SKU are required.");
      return;
    }

    if (
      price.trim() === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) <= 0 ||
      stock.trim() === "" ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      setError("Enter a valid price and stock quantity.");
      return;
    }

    if (imageFile) {
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  if (!allowedTypes.includes(imageFile.type)) {
    setError("Please select a JPG, PNG, or WebP image.");
    return;
  }

  if (imageFile.size > 5 * 1024 * 1024) {
    setError("The image must be 5 MB or smaller.");
    return;
  }
}

    setLoading(true);

    try {

const normalizedSku = sku.trim();


const { data: existingVariant, error: skuError } =
  await supabase
    .from("product_variants")
    .select("id")
    .eq("sku", normalizedSku)
    .limit(1);

if (skuError) throw skuError;

if (existingVariant && existingVariant.length > 0) {
  throw new Error(
    "This SKU is already in use. Please enter a unique SKU."
  );
}

      const slug =
        name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") +
        "-" +
        crypto.randomUUID().slice(0, 8);



let imageUrl = null;
let uploadedImagePath = null;

if (imageFile) {
  const { data: userData, error: userError } =
    await supabase.auth.getUser();

  if (userError) throw userError;

  const userId = userData.user?.id;

  if (!userId) {
    throw new Error("You must be logged in to upload images.");
  }

  const extension = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  }[imageFile.type];

  const filePath = `${userId}/${crypto.randomUUID()}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from("product-images")
    .upload(filePath, imageFile, {
      contentType: imageFile.type,
      upsert: false,
    });

  if (uploadError) {
    throw new Error("Image upload failed: " + uploadError.message);
  }

  uploadedImagePath = filePath;

  const { data: publicUrlData } = supabase.storage
    .from("product-images")
    .getPublicUrl(filePath);

  imageUrl = publicUrlData.publicUrl;
}


      const { data: product, error: productError } =
  await supabase
    .from("products")
    
.insert({
  store_id: storeId,
  category_id: categoryId ? Number(categoryId) : null,
  name: name.trim(),
  description: description.trim() || null,
  slug,
  image_url: imageUrl,
  is_active: true,
})

    .select("id")
    .single();

      
if (productError) {
  if (uploadedImagePath) {
    await supabase.storage
      .from("product-images")
      .remove([uploadedImagePath]);
  }

  throw productError;
}


      const { error: variantError } = await supabase
        .from("product_variants")
        .insert({
          product_id: product.id,
          sku: normalizedSku,
          options: {},
          price: Number(price),
          stock_quantity: Number(stock),
          is_active: true,
        });

      if (variantError) {
        throw new Error(
          "Product draft created, but its variant failed: " +
          variantError.message +
          ". Do not resubmit yet."
        );
      }

      

      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="create-store">
      <h2>Add New Appliance</h2>
      <p>Enter the details of your appliance below.</p>

      <form onSubmit={handleSubmit}>
        <label htmlFor="productStore">Store</label>
        <select
          id="productStore"
          required
          value={storeId}
          onChange={(e) => setStoreId(e.target.value)}
        >
          <option value="">Select your store</option>
          {stores
            .filter((store) => store.status === "active")
            .map((store) => (
              <option key={store.id} value={store.id}>
                {store.name}
              </option>
            ))}
        </select>

        <label htmlFor="productName">Appliance Name</label>
        <input
          id="productName"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <label htmlFor="productCategory">Category</label>
        <select
          id="productCategory"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          <option value="">No category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <label htmlFor="productDescription">Description</label>
        <textarea
          id="productDescription"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <label htmlFor="productImage">Appliance Photo</label>
<input
  id="productImage"
  type="file"
  accept="image/jpeg,image/png,image/webp"
  onChange={(e) => {
    const file = e.target.files?.[0] || null;
    setImageFile(file);
  }}
/>
<p className="form-hint">
  Upload a JPG, PNG, or WebP image (maximum 5 MB).
</p>

        <label htmlFor="productSku">SKU</label>
        <input
          id="productSku"
          required
          value={sku}
          onChange={(e) => setSku(e.target.value)}
        />

        <label htmlFor="productPrice">Price (SAR)</label>
        <input
          id="productPrice"
          type="number"
          min="0.01"
          step="0.01"
          required
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />

        <label htmlFor="productStock">Stock Quantity</label>
        <input
          id="productStock"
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
            {loading ? "Adding Appliance..." : "Add Appliance"}
          </button>

          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}

export default AddProduct;
