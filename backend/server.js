
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const supabase = require("./config/supabase");
const requireAuth = require("./middleware/auth");

const app = express();
const PORT = process.env.PORT || 5050;

// Middleware
const allowedOrigins = (process.env.FRONTEND_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173').split(',').map((s) => s.trim());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "100kb" }));

// Home API route
app.get("/", (req, res) => {
  res.json({
    message: "Marketplace Backend API is running!",
    status: "success"
  });
});

// Health check route
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Backend server is healthy"
  });
});

app.get("/api/categories", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("categories")
      .select("*");

    if (error) {
      return res.status(500).json({
        error: error.message
      });
    }

    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: "Internal server error"
    });
  }
});



app.get("/api/products", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("products")
      
.select(`
  id,
  store_id,
  category_id,
  name,
  slug,
  description,
  image_url,
  product_variants (
    id,
    sku,
    options,
    price,
    stock_quantity,
    is_active
  )
`)

      .eq("is_active", true)
      .eq("is_suspended", false);

    if (error) {
      return res.status(500).json({
        error: error.message
      });
    }

    const products = data.map((product) => {
      const activeVariants = (product.product_variants || [])
        .filter((variant) => variant.is_active);

      const startingPrice = activeVariants.length
        ? Math.min(
            ...activeVariants.map((variant) =>
              Number(variant.price)
            )
          )
        : null;

      return {
        ...product,
        product_variants: activeVariants,
        starting_price: startingPrice
      };
    });

    res.json(products);
  } catch (error) {
    res.status(500).json({
      error: "Internal server error"
    });
  }
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({
    id: req.user.id,
    email: req.user.email,
    message: "Authentication successful",
  });
});

app.get("/api/orders", requireAuth, async (req, res) => {
  try {
    const { data, error } = await req.supabase
      .from("orders")
      .select(`
        id,
        order_number,
        status,
        currency,
        subtotal,
        shipping_total,
        tax_total,
        total,
        created_at,
        store_orders (
          id,
          status,
          subtotal,
          stores (
            id,
            name
          ),
          order_items (
            id,
            product_name,
            sku,
            variant_options,
            unit_price,
            quantity,
            line_total
          )
        )
      `)
      .eq("customer_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Order history error:", error.message);

      return res.status(500).json({
        error: "Unable to load order history.",
      });
    }

    return res.status(200).json(data || []);
  } catch (error) {
    console.error("Order history endpoint error:", error);

    return res.status(500).json({
      error: "Internal server error",
    });
  }
});


app.post("/api/orders", requireAuth, async (req, res) => {
  try {
    const { addressId } = req.body || {};

    if (
      typeof addressId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(addressId)
    ) {
      return res.status(400).json({
        error: "A valid shipping address ID is required",
      });
    }

    const { data: profile, error: profileError } = await req.supabase
      .from('profiles').select('account_type').eq('id', req.user.id).single();
    if (profileError || profile?.account_type !== 'customer') {
      return res.status(403).json({ error: 'Customer account required.' });
    }
    // Defense in depth: the RPC must also check ownership inside its transaction.
    const { data: address, error: addressError } = await req.supabase
      .from('addresses').select('id').eq('id', addressId).eq('user_id', req.user.id).maybeSingle();
    if (addressError) return res.status(400).json({ error: 'Unable to verify your shipping address.' });
    if (!address) return res.status(404).json({ error: 'Shipping address not found for your account.' });

    const { data, error } = await req.supabase.rpc("place_order", {
      p_address_id: addressId,
    });

    if (error) {
      console.error("Order creation failed:", error.message);

      return res.status(400).json({
        error: "Unable to place order. Please verify your cart and shipping address.",
      });
    }

    return res.status(201).json({
      message: "Order created successfully",
      orderId: data,
      paymentStatus: "not_processed",
    });
  } catch (error) {
    console.error("Order endpoint error:", error);

    return res.status(500).json({
      error: "Internal server error",
    });
  }
  });

app.get("/api/seller/orders", requireAuth, async (req, res) => {
  try {
    const { data: profile, error: profileError } =
      await req.supabase
        .from("profiles")
        .select("account_type")
        .eq("id", req.user.id)
        .single();

    if (profileError || profile?.account_type !== "seller") {
      return res.status(403).json({
        error: "Seller account required.",
      });
    }

    const { data: businesses, error: businessError } = await req.supabase
      .from('businesses').select('id').eq('owner_id', req.user.id);
    if (businessError) throw businessError;
    if (!businesses?.length) return res.status(200).json([]);
    const { data: stores, error: storeError } = await req.supabase
      .from('stores').select('id').in('business_id', businesses.map((b) => b.id));
    if (storeError) throw storeError;
    if (!stores?.length) return res.status(200).json([]);

    const { data, error } = await req.supabase
      .from("store_orders")
      .select(`
        id,
        order_id,
        store_id,
        status,
        subtotal,
        shipping_total,
        created_at,
        updated_at,
        stores (
          id,
          name
        ),
        order_items (
          id,
          product_name,
          sku,
          variant_options,
          unit_price,
          quantity,
          line_total
        )
      `)
      .in("store_id", stores.map((s) => s.id))
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Seller orders error:", error.message);

      return res.status(500).json({
        error: "Unable to load seller orders.",
      });
    }

    return res.status(200).json(data || []);
  } catch (error) {
    console.error("Seller orders endpoint error:", error);

    return res.status(500).json({
      error: "Internal server error.",
    });
  }
});




if (require.main === module) {
  app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
}
module.exports = app;


