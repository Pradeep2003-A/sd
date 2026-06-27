(function () {
  const CONFIG = window.STOCKFLOW_CONFIG || {};
  const THEME_KEY = "stockflow-theme";
  const ADMIN_KEY = "stockflow-admin-session";
  const LOCAL_CART_KEY = "stockflow-cart-v1";

  function placeholder(title, start, end) {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" role="img" aria-label="${title}">
        <defs>
          <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${start}" />
            <stop offset="100%" stop-color="${end}" />
          </linearGradient>
        </defs>
        <rect width="1200" height="900" rx="42" fill="url(#g)" />
        <circle cx="950" cy="150" r="160" fill="rgba(255,255,255,0.12)" />
        <circle cx="180" cy="720" r="220" fill="rgba(255,255,255,0.08)" />
        <text x="90" y="470" fill="#ffffff" font-size="88" font-family="Segoe UI, Arial, sans-serif" font-weight="700">${title}</text>
        <text x="90" y="550" fill="rgba(255,255,255,0.82)" font-size="32" font-family="Segoe UI, Arial, sans-serif">Premium catalog image</text>
      </svg>
    `;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  const demoImages = [
    placeholder("Terra Kettle", "#866041", "#d59f62"),
    placeholder("Verve Watch", "#445d73", "#87c0d8"),
    placeholder("Halo Chair", "#6f4e3d", "#e6b18b"),
    placeholder("Pulse Speaker", "#30434e", "#59b0c0"),
    placeholder("Nova Coat", "#4c3554", "#c98aa4"),
    placeholder("Slate Desk", "#45525c", "#b9c6d0"),
  ];

  const demoCategories = ["Kitchen", "Wearables", "Furniture", "Electronics", "Fashion"];

  function createDemoProduct(name, category, sku, price, count, tagline, imgA, imgB, features) {
    const now = new Date().toISOString();
    return {
      id: crypto.randomUUID(),
      name,
      category,
      sku,
      price,
      count,
      tagline,
      description: `${name} is arranged for a polished ecommerce experience with a clean detailed product view.`,
      features,
      images: [imgA, imgB],
      createdAt: now,
      updatedAt: now,
    };
  }

  const demoProducts = [
    createDemoProduct("Terra Copper Kettle", "Kitchen", "TCK-101", 5499, 18, "Best seller", demoImages[0], demoImages[1], [
      "Fast heating interior",
      "Hand-finished copper shell",
      "Balanced comfort handle",
    ]),
    createDemoProduct("Verve Motion Watch", "Wearables", "VMW-118", 12499, 7, "New arrival", demoImages[1], demoImages[3], [
      "OLED fitness display",
      "Water resistant daily wear",
      "Seven-day battery profile",
    ]),
    createDemoProduct("Halo Lounge Chair", "Furniture", "HLC-202", 22999, 4, "Low stock", demoImages[2], demoImages[5], [
      "Deep comfort seating",
      "Solid ash frame",
      "Modern editorial silhouette",
    ]),
    createDemoProduct("Pulse Studio Speaker", "Electronics", "PSS-304", 18499, 12, "Editor pick", demoImages[3], demoImages[4], [
      "Wireless stereo pairing",
      "Balanced room audio",
      "Minimal matte finish",
    ]),
    createDemoProduct("Nova Layer Coat", "Fashion", "NLC-411", 9699, 9, "Seasonal pick", demoImages[4], demoImages[2], [
      "Soft lined interior",
      "All-weather outer shell",
      "Tailored everyday fit",
    ]),
    createDemoProduct("Slate Oak Desk", "Furniture", "SOD-560", 31999, 3, "Signature piece", demoImages[5], demoImages[0], [
      "Wide working surface",
      "Cable-ready layout",
      "Oak top with matte frame",
    ]),
  ];

  function readJson(key, fallback) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key));
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function normalizeOrderItem(item) {
    return {
      product_id: item.product_id || item.productId || "",
      name: item.name || "Unknown product",
      sku: item.sku || "",
      category: item.category || "",
      quantity: Number(item.quantity || 0),
      unit_price: Number(item.unit_price ?? item.unitPrice ?? 0),
      line_total: Number(item.line_total ?? item.lineTotal ?? 0),
    };
  }

  function normalizeOrder(order) {
    return {
      id: order.id || crypto.randomUUID(),
      order_number: order.order_number || "",
      name: order.name || "",
      email: order.email || "",
      phone: order.phone || "",
      delivery_address: order.delivery_address || "",
      total_products: Number(order.total_products || 0),
      product_types: Number(order.product_types || 0),
      total_cost: Number(order.total_cost || 0),
      product_summary: order.product_summary || "",
      order_items: Array.isArray(order.order_items)
        ? order.order_items.map(normalizeOrderItem)
        : Array.isArray(order.order_items_json)
          ? order.order_items_json.map(normalizeOrderItem)
          : [],
      created_at: order.created_at || new Date().toISOString(),
    };
  }

  function normalizeProduct(product) {
    return {
      id: product.id,
      name: product.name || "Untitled product",
      category: product.category || "General",
      sku: product.sku || `SKU-${String(product.id).slice(0, 6).toUpperCase()}`,
      price: Number(product.price || 0),
      count: Number(product.count || 0),
      tagline: product.tagline || "Featured",
      description: product.description || "",
      features: Array.isArray(product.features)
        ? product.features.filter(Boolean)
        : String(product.features_text || product.features || "")
            .split("\n")
            .map((item) => item.trim())
            .filter(Boolean),
      images: Array.isArray(product.images)
        ? [product.images[0], product.images[1] || product.images[0]]
        : [product.image_url_one || demoImages[0], product.image_url_two || product.image_url_one || demoImages[1]],
      createdAt: product.createdAt || product.created_at || new Date().toISOString(),
      updatedAt: product.updatedAt || product.updated_at || new Date().toISOString(),
    };
  }

  function mapProductForDb(product) {
    return {
      id: product.id,
      name: product.name,
      category: product.category,
      sku: product.sku,
      price: product.price,
      count: product.count,
      tagline: product.tagline,
      description: product.description,
      features_text: product.features.join("\n"),
      image_url_one: product.images[0],
      image_url_two: product.images[1],
      created_at: product.createdAt,
      updated_at: product.updatedAt,
    };
  }

  function mapOrderForDb(order) {
    return {
      id: order.id,
      order_number: order.order_number,
      name: order.name || "",
      email: order.email,
      phone: order.phone,
      delivery_address: order.delivery_address || "",
      total_products: order.total_products,
      product_types: order.product_types,
      total_cost: order.total_cost,
      product_summary: order.product_summary,
      order_items_json: order.order_items || [],
      created_at: order.created_at,
    };
  }

  async function ensureSupabase() {
    if (window.supabase && typeof window.supabase.createClient === "function") {
      return window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);
    }

    await new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-supabase="true"]');
      if (existing) {
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
      }

      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      script.dataset.supabase = "true";
      script.async = true;
      script.addEventListener("load", resolve, { once: true });
      script.addEventListener("error", reject, { once: true });
      document.head.appendChild(script);
    });

    return window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);
  }

  async function seedRemoteCatalog(client) {
    const categoriesWrite = await client.from("categories").upsert(demoCategories.map((name) => ({ name })));
    if (categoriesWrite.error) {
      throw categoriesWrite.error;
    }
    const productsWrite = await client.from("products").upsert(demoProducts.map(mapProductForDb));
    if (productsWrite.error) {
      throw productsWrite.error;
    }
  }

  function errorAdapter(statusLabel) {
    return {
      mode: "error",
      async status() {
        return statusLabel;
      },
      async loadAll() {
        throw new Error(statusLabel);
      },
      async saveProduct() {
        throw new Error(statusLabel);
      },
      async deleteProduct() {
        throw new Error(statusLabel);
      },
      async saveCategory() {
        throw new Error(statusLabel);
      },
      async saveOrder() {
        throw new Error(statusLabel);
      },
      async deleteOrder() {
        throw new Error(statusLabel);
      },
    };
  }

  async function supabaseAdapter() {
    const client = await ensureSupabase();
    return {
      mode: "supabase",
      async status() {
        const probe = await client.from("products").select("id", { count: "exact", head: true });
        if (probe.error) {
          throw probe.error;
        }
        return "Supabase Online";
      },
      async loadAll() {
        let [productsRes, categoriesRes, ordersRes] = await Promise.all([
          client.from("products").select("*").order("updated_at", { ascending: false }),
          client.from("categories").select("*").order("name", { ascending: true }),
          client.from("orders").select("*").order("created_at", { ascending: false }),
        ]);

        if (productsRes.error) {
          throw productsRes.error;
        }
        if (categoriesRes.error) {
          throw categoriesRes.error;
        }
        if (ordersRes.error) {
          throw ordersRes.error;
        }

        if (!productsRes.data.length && !categoriesRes.data.length) {
          await seedRemoteCatalog(client);
          [productsRes, categoriesRes, ordersRes] = await Promise.all([
            client.from("products").select("*").order("updated_at", { ascending: false }),
            client.from("categories").select("*").order("name", { ascending: true }),
            client.from("orders").select("*").order("created_at", { ascending: false }),
          ]);
          if (productsRes.error) {
            throw productsRes.error;
          }
          if (categoriesRes.error) {
            throw categoriesRes.error;
          }
          if (ordersRes.error) {
            throw ordersRes.error;
          }
        }

        return {
          products: (productsRes.data || []).map(normalizeProduct),
          categories: (categoriesRes.data || []).map((item) => item.name),
          orders: (ordersRes.data || []).map(normalizeOrder),
        };
      },
      async saveProduct(product) {
        const response = await client.from("products").upsert(mapProductForDb(product)).select().single();
        if (response.error) {
          throw response.error;
        }
        return normalizeProduct(response.data);
      },
      async deleteProduct(productId) {
        const response = await client.from("products").delete().eq("id", productId);
        if (response.error) {
          throw response.error;
        }
      },
      async saveCategory(category) {
        const normalizedCategory = String(category || "").trim();
        if (!normalizedCategory) {
          throw new Error("Category name is required.");
        }
        const upsert = await client
          .from("categories")
          .upsert([{ name: normalizedCategory }], { onConflict: "name" });
        if (upsert.error) {
          throw upsert.error;
        }
        const all = await client.from("categories").select("*").order("name", { ascending: true });
        if (all.error) {
          throw all.error;
        }
        return all.data.map((item) => item.name).filter(Boolean);
      },
      async saveOrder(order) {
        const response = await client.from("orders").insert(mapOrderForDb(order)).select().single();
        if (response.error) {
          throw response.error;
        }
        return normalizeOrder(response.data);
      },
      async deleteOrder(orderId) {
        const response = await client.from("orders").delete().eq("id", orderId);
        if (response.error) {
          throw response.error;
        }
      },
    };
  }

  const StockflowStore = {
    async create() {
      if (CONFIG.backend !== "supabase") {
        return errorAdapter("Online storage is required. Set backend to supabase.");
      }
      if (!CONFIG.supabaseUrl || !CONFIG.supabaseAnonKey) {
        return errorAdapter("Online storage is required. Add Supabase URL and anon key in config.js.");
      }
      try {
        return await supabaseAdapter();
      } catch (error) {
        const message = error?.message ? String(error.message) : "Supabase connection failed";
        return errorAdapter(`Online storage error: ${message}`);
      }
    },
    formatINR(value) {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
      }).format(Number(value || 0));
    },
    formatDate(value) {
      return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value));
    },
    getTheme() {
      return localStorage.getItem(THEME_KEY) || "light";
    },
    setTheme(theme) {
      localStorage.setItem(THEME_KEY, theme);
    },
    getCart() {
      return readJson(LOCAL_CART_KEY, []);
    },
    setCart(cart) {
      writeJson(LOCAL_CART_KEY, cart);
    },
    isAdminUnlocked() {
      return sessionStorage.getItem(ADMIN_KEY) === "open";
    },
    unlockAdmin() {
      sessionStorage.setItem(ADMIN_KEY, "open");
    },
    lockAdmin() {
      sessionStorage.removeItem(ADMIN_KEY);
    },
    adminPassword() {
      return CONFIG.adminPassword || "DemoAdmin#2026";
    },
    createOrderNumber() {
      return String(Math.floor(100000 + Math.random() * 900000));
    },
    isOnlineConfigured() {
      return CONFIG.backend === "supabase" && Boolean(CONFIG.supabaseUrl) && Boolean(CONFIG.supabaseAnonKey);
    },
  };

  window.StockflowStore = StockflowStore;
})();