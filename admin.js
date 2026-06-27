(async function () {
  const store = await window.StockflowStore.create();
  const state = {
    products: [],
    categories: [],
    orders: [],
    editingId: null,
    activeSection: "products",
    productSearch: "",
    orderSearch: "",
  };
 
  const elements = {
    adminThemeToggle: document.getElementById("admin-theme-toggle"),
    adminLogoutButton: document.getElementById("admin-logout-button"),
    adminProductsNav: document.getElementById("admin-products-nav"),
    adminOrdersNav: document.getElementById("admin-orders-nav"),
    adminSectionTitle: document.getElementById("admin-section-title"),
    adminProductsPanel: document.getElementById("admin-products-panel"),
    adminOrdersPanel: document.getElementById("admin-orders-panel"),
    adminLockScreen: document.getElementById("admin-lock-screen"),
    adminWorkspace: document.getElementById("admin-workspace"),
    adminPasswordForm: document.getElementById("admin-password-form"),
    adminPasswordInput: document.getElementById("admin-password-input"),
    adminLockMessage: document.getElementById("admin-lock-message"),
    adminBackendStatus: document.getElementById("admin-backend-status"),
    adminProductCount: document.getElementById("admin-product-count"),
    categoryForm: document.getElementById("category-form"),
    categoryInput: document.getElementById("category-input"),
    adminCategoryList: document.getElementById("admin-category-list"),
    adminFormTitle: document.getElementById("admin-form-title"),
    adminProductForm: document.getElementById("admin-product-form"),
    adminFormMessage: document.getElementById("admin-form-message"),
    newProductButton: document.getElementById("new-product-button"),
    deleteProductButton: document.getElementById("delete-product-button"),
    adminProductList: document.getElementById("admin-product-list"),
    adminOrderList: document.getElementById("admin-order-list"),
    adminCategorySelect: document.getElementById("admin-category"),
    adminProductSearch: document.getElementById("admin-product-search"),
    adminOrderSearch: document.getElementById("admin-order-search"),
    downloadOrdersPdf: document.getElementById("download-orders-pdf"),
    adminName: document.getElementById("admin-name"),
    adminSku: document.getElementById("admin-sku"),
    adminPrice: document.getElementById("admin-price"),
    adminCount: document.getElementById("admin-count"),
    adminTagline: document.getElementById("admin-tagline"),
    adminDescription: document.getElementById("admin-description"),
    adminFeatures: document.getElementById("admin-features"),
    adminImageOne: document.getElementById("admin-image-one"),
    adminImageTwo: document.getElementById("admin-image-two"),
  };
 
  async function ensureJsPdf() {
    if (window.jspdf?.jsPDF) {
      return window.jspdf.jsPDF;
    }
 
    await new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-jspdf="true"]');
      if (existing) {
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
      }
 
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js";
      script.async = true;
      script.dataset.jspdf = "true";
      script.addEventListener("load", resolve, { once: true });
      script.addEventListener("error", reject, { once: true });
      document.head.appendChild(script);
    });
 
    return window.jspdf.jsPDF;
  }
 
  function applyTheme(theme) {
    document.body.dataset.theme = theme;
    if (elements.adminThemeToggle) {
      elements.adminThemeToggle.checked = theme === "light";
    }
  }
 
  function lockPage() {
    window.StockflowStore.lockAdmin();
    elements.adminWorkspace.classList.add("hidden");
    elements.adminLockScreen.classList.remove("hidden");
    elements.adminPasswordInput.value = "";
    state.editingId = null;
  }
 
  function openPage() {
    elements.adminLockScreen.classList.add("hidden");
    elements.adminWorkspace.classList.remove("hidden");
  }
 
  function setActiveSection(section) {
    state.activeSection = section;
    const isProducts = section === "products";
    elements.adminProductsPanel.classList.toggle("hidden", !isProducts);
    elements.adminOrdersPanel.classList.toggle("hidden", isProducts);
    elements.adminProductsNav.classList.toggle("active", isProducts);
    elements.adminOrdersNav.classList.toggle("active", !isProducts);
    elements.adminSectionTitle.textContent = isProducts ? "Products and categories" : "Customer orders";
  }
 
  function currentProduct() {
    return state.products.find((item) => item.id === state.editingId) || null;
  }
 
  function filteredProducts() {
    const query = state.productSearch.trim().toLowerCase();
    if (!query) {
      return state.products;
    }
    return state.products.filter((product) =>
      [product.name, product.category, product.sku, product.tagline].join(" ").toLowerCase().includes(query)
    );
  }
 
  function filteredOrders() {
    const query = state.orderSearch.trim().toLowerCase();
    if (!query) {
      return state.orders;
    }
    return state.orders.filter((order) =>
      [order.order_number, order.id, order.phone, order.email].join(" ").toLowerCase().includes(query)
    );
  }
 
  function renderCategoryList() {
    elements.adminCategoryList.innerHTML = "";
    state.categories.forEach((category) => {
      const tag = document.createElement("span");
      tag.className = "admin-category-tag";
      tag.textContent = category;
      elements.adminCategoryList.appendChild(tag);
    });
 
    elements.adminCategorySelect.innerHTML = "";
    state.categories.forEach((category) => {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      elements.adminCategorySelect.appendChild(option);
    });
  }
 
  function renderProductList() {
    const products = filteredProducts();
    elements.adminProductList.innerHTML = "";
 
    if (!products.length) {
      elements.adminProductList.innerHTML = "<p class=\"helper-text\">No matching products found.</p>";
      elements.adminProductCount.textContent = `${state.products.length} products`;
      return;
    }
 
    products.forEach((product) => {
      const card = document.createElement("article");
      card.className = "admin-product-card";
      card.innerHTML = `
        <div class="admin-product-top">
          <div class="admin-product-summary">
            <img class="admin-product-thumb" src="${product.images[0]}" alt="${product.name}" />
            <div>
              <h4>${product.name}</h4>
              <div class="admin-product-meta">${product.category} | ${product.sku}</div>
            </div>
          </div>
          <strong>${window.StockflowStore.formatINR(product.price)}</strong>
        </div>
        <div class="admin-product-meta">${product.count} in stock | Updated ${window.StockflowStore.formatDate(product.updatedAt)}</div>
        <div class="admin-product-actions">
          <button class="secondary-button edit-product" type="button">Edit Product</button>
          <button class="chip-button use-category" type="button">${product.category}</button>
        </div>
      `;
      card.querySelector(".edit-product").addEventListener("click", () => {
        state.editingId = product.id;
        fillForm(product);
      });
      card.querySelector(".use-category").addEventListener("click", () => {
        elements.adminCategorySelect.value = product.category;
      });
      elements.adminProductList.appendChild(card);
    });
    elements.adminProductCount.textContent = `${state.products.length} products`;
  }
 
  function orderItemsMarkup(order) {
    if (!order.order_items?.length) {
      return `<div class="admin-product-meta">Products: ${order.product_summary}</div>`;
    }
    return order.order_items
      .map(
        (item) =>
          `<div class="admin-product-meta">${item.name} | ${item.sku} | Qty ${item.quantity} | ${window.StockflowStore.formatINR(item.unit_price)} each</div>`
      )
      .join("");
  }
 
  function renderOrderList() {
    const orders = filteredOrders();
    elements.adminOrderList.innerHTML = "";
 
    if (!orders.length) {
      elements.adminOrderList.innerHTML = "<p class=\"helper-text\">No matching orders found.</p>";
      return;
    }
 
    orders.forEach((order) => {
      const card = document.createElement("article");
      card.className = "admin-product-card";
      card.innerHTML = `
        <div class="admin-product-top">
          <div>
            <h4>Order #${order.order_number}</h4>
            <div class="admin-product-meta">${window.StockflowStore.formatDate(order.created_at)}</div>
          </div>
          <strong>${window.StockflowStore.formatINR(order.total_cost)}</strong>
        </div>
        <div class="admin-product-meta">Order ID: ${order.id}</div>
        <div class="admin-product-meta">Customer: ${order.name || "-"}</div>
        <div class="admin-product-meta">Email: ${order.email || "-"}</div>
        <div class="admin-product-meta">Mobile: ${order.phone || "-"}</div>
        <div class="admin-product-meta">Delivery Address: ${order.delivery_address || "-"}</div>
        <div class="admin-product-meta">Total Products: ${order.total_products}</div>
        <div class="admin-product-meta">Product Types: ${order.product_types}</div>
        <div class="admin-product-meta">Summary: ${order.product_summary}</div>
        ${orderItemsMarkup(order)}
        <div class="admin-product-actions">
          <button class="danger-button clear-order" type="button">Clear Order</button>
        </div>
      `;
      card.querySelector(".clear-order").addEventListener("click", () => clearOrder(order));
      elements.adminOrderList.appendChild(card);
    });
  }
 
  function fillForm(product) {
    if (!product) {
      elements.adminFormTitle.textContent = "Create product";
      elements.adminProductForm.reset();
      elements.adminPrice.value = "0";
      elements.adminCount.value = "0";
      elements.deleteProductButton.disabled = true;
      elements.adminFormMessage.textContent = "Create a new product entry.";
      if (state.categories.length) {
        elements.adminCategorySelect.value = state.categories[0];
      }
      return;
    }
 
    elements.adminFormTitle.textContent = `Editing ${product.name}`;
    elements.adminName.value = product.name;
    elements.adminSku.value = product.sku;
    elements.adminCategorySelect.value = product.category;
    elements.adminPrice.value = String(product.price);
    elements.adminCount.value = String(product.count);
    elements.adminTagline.value = product.tagline;
    elements.adminDescription.value = product.description;
    elements.adminFeatures.value = product.features.join("\n");
    elements.adminImageOne.value = product.images[0] || "";
    elements.adminImageTwo.value = product.images[1] || "";
    elements.deleteProductButton.disabled = false;
    elements.adminFormMessage.textContent = "You can update this product and save it online.";
  }
 
  function renderAll() {
    renderCategoryList();
    renderProductList();
    renderOrderList();
    fillForm(currentProduct());
  }
 
  function buildProduct() {
    const existing = currentProduct();
    const now = new Date().toISOString();
    const features = elements.adminFeatures.value
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);
 
    if (!elements.adminName.value.trim() || !elements.adminCategorySelect.value) {
      throw new Error("Product name and category are required.");
    }
    if (Number(elements.adminPrice.value) < 0) {
      throw new Error("Price must be zero or more.");
    }
    if (!Number.isInteger(Number(elements.adminCount.value)) || Number(elements.adminCount.value) < 0) {
      throw new Error("Stock count must be a whole number.");
    }
 
    return {
      id: existing ? existing.id : crypto.randomUUID(),
      name: elements.adminName.value.trim(),
      sku: elements.adminSku.value.trim() || `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
      category: elements.adminCategorySelect.value,
      price: Number(elements.adminPrice.value),
      count: Number(elements.adminCount.value),
      tagline: elements.adminTagline.value.trim() || "Featured",
      description: elements.adminDescription.value.trim(),
      features,
      images: [
        elements.adminImageOne.value.trim() || existing?.images[0] || "",
        elements.adminImageTwo.value.trim() || elements.adminImageOne.value.trim() || existing?.images[1] || existing?.images[0] || "",
      ],
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };
  }
 
  function formatINRPlain(value) {
    // Use ASCII-safe INR format for PDF to avoid font encoding issues
    return "INR " + Number(value || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function safePdfText(str) {
    // Strip any non-latin characters that jsPDF default font can't render
    return String(str || "").replace(/[^\x20-\x7E]/g, "");
  }

  function pdfLine(doc, label, value, xLabel, xValue, y, pageH) {
    if (y > pageH - 40) { doc.addPage(); y = 48; }
    doc.setTextColor(120, 120, 120);
    doc.text(safePdfText(label), xLabel, y);
    doc.setTextColor(20, 20, 20);
    const wrapped = doc.splitTextToSize(safePdfText(value), 340);
    doc.text(wrapped, xValue, y);
    return y + wrapped.length * 14;
  }

  async function downloadAllOrdersPdf() {
    if (!state.orders.length) {
      window.alert("No orders available to export.");
      return;
    }

    try {
      const JsPdf = await ensureJsPdf();
      const doc = new JsPdf({ unit: "pt", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      let y = 56;

      // Header
      doc.setFillColor(20, 20, 20);
      doc.rect(0, 0, pageW, 38, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("StockFlow - Orders Statement", 40, 24);
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.text(safePdfText("Generated: " + window.StockflowStore.formatDate(new Date().toISOString())), pageW - 40, 24, { align: "right" });
      y = 56;

      state.orders.forEach((order, index) => {
        if (y > pageH - 80) { doc.addPage(); y = 48; }

        // Order heading bar
        doc.setFillColor(245, 245, 245);
        doc.roundedRect(32, y - 14, pageW - 64, 26, 4, 4, "F");
        doc.setTextColor(20, 20, 20);
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("Order #" + safePdfText(order.order_number), 40, y + 4);
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text(formatINRPlain(order.total_cost), pageW - 40, y + 4, { align: "right" });
        y += 28;

        const xL = 40, xV = 180;
        doc.setFontSize(10);
        y = pdfLine(doc, "Date:", window.StockflowStore.formatDate(order.created_at), xL, xV, y, pageH);
        y = pdfLine(doc, "Customer:", order.name || "-", xL, xV, y, pageH);
        y = pdfLine(doc, "Email:", order.email || "-", xL, xV, y, pageH);
        y = pdfLine(doc, "Mobile:", order.phone || "-", xL, xV, y, pageH);
        y = pdfLine(doc, "Address:", order.delivery_address || "-", xL, xV, y, pageH);
        y = pdfLine(doc, "Total qty:", String(order.total_products), xL, xV, y, pageH);
        y = pdfLine(doc, "Total amount:", formatINRPlain(order.total_cost), xL, xV, y, pageH);

        if (order.order_items?.length) {
          y += 4;
          doc.setFont("helvetica", "bold");
          doc.setTextColor(80, 80, 80);
          doc.text("Items:", xL, y);
          doc.setFont("helvetica", "normal");
          y += 14;
          order.order_items.forEach((item) => {
            if (y > pageH - 40) { doc.addPage(); y = 48; }
            const itemStr = `${item.name}  |  SKU: ${item.sku}  |  Qty: ${item.quantity}  |  ${formatINRPlain(item.unit_price)} each  |  Line total: ${formatINRPlain(item.line_total)}`;
            doc.setTextColor(40, 40, 40);
            const wrapped = doc.splitTextToSize(safePdfText(itemStr), pageW - 100);
            doc.text(wrapped, xL + 12, y);
            y += wrapped.length * 14;
          });
        } else {
          y = pdfLine(doc, "Summary:", order.product_summary, xL, xV, y, pageH);
        }

        if (index < state.orders.length - 1) {
          y += 8;
          doc.setDrawColor(220, 220, 220);
          doc.line(32, y, pageW - 32, y);
          y += 16;
        }
      });

      doc.save("stockflow-orders.pdf");
    } catch (error) {
      window.alert(error?.message || "Unable to download the orders PDF right now.");
    }
  }
 
  async function clearOrder(order) {
    const confirmed = window.confirm(`Clear order #${order.order_number}? This removes it from online records.`);
    if (!confirmed) {
      return;
    }
 
    try {
      await store.deleteOrder(order.id);
      state.orders = state.orders.filter((item) => item.id !== order.id);
      renderOrderList();
      elements.adminFormMessage.textContent = "Order cleared from online storage.";
    } catch (error) {
      elements.adminFormMessage.textContent = error.message || "Unable to clear order.";
    }
  }
 
  async function refreshData() {
    const data = await store.loadAll();
    state.products = data.products;
    state.categories = data.categories;
    state.orders = data.orders || [];
    try {
      elements.adminBackendStatus.textContent = await store.status();
    } catch {
      elements.adminBackendStatus.textContent = "Offline";
    }
    renderAll();
  }
 
  async function init() {
    applyTheme(window.StockflowStore.getTheme());
    setActiveSection("products");
 
    try {
      await refreshData();
    } catch (error) {
      try {
        elements.adminBackendStatus.textContent = await store.status();
      } catch {
        elements.adminBackendStatus.textContent = "Offline";
      }
      elements.adminFormMessage.textContent = error.message || "Unable to load online data.";
    }
 
    if (window.StockflowStore.isAdminUnlocked()) {
      openPage();
    } else {
      lockPage();
    }
 
    elements.adminThemeToggle.addEventListener("change", () => {
      const next = elements.adminThemeToggle.checked ? "light" : "dark";
      window.StockflowStore.setTheme(next);
      applyTheme(next);
    });
 
    elements.adminProductsNav.addEventListener("click", () => setActiveSection("products"));
    elements.adminOrdersNav.addEventListener("click", () => setActiveSection("orders"));
    elements.downloadOrdersPdf.addEventListener("click", downloadAllOrdersPdf);
 
    elements.adminPasswordForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (elements.adminPasswordInput.value === window.StockflowStore.adminPassword()) {
        window.StockflowStore.unlockAdmin();
        openPage();
        elements.adminLockMessage.textContent = "";
      } else {
        elements.adminLockMessage.textContent = "Incorrect password.";
      }
    });
 
    elements.adminLogoutButton.addEventListener("click", lockPage);
    elements.newProductButton.addEventListener("click", () => {
      state.editingId = null;
      fillForm(null);
    });
 
    elements.adminProductSearch.addEventListener("input", (event) => {
      state.productSearch = event.target.value;
      renderProductList();
    });
 
    elements.adminOrderSearch.addEventListener("input", (event) => {
      state.orderSearch = event.target.value;
      renderOrderList();
    });
 
    elements.categoryForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const value = elements.categoryInput.value.trim();
      if (!value) {
        return;
      }
 
      try {
        const categories = await store.saveCategory(value);
        state.categories = Array.from(new Set(categories)).sort((a, b) => a.localeCompare(b));
        elements.categoryInput.value = "";
        renderCategoryList();
        elements.adminCategorySelect.value = value;
        elements.adminFormMessage.textContent = "Category saved to online storage successfully.";
      } catch (error) {
        elements.adminFormMessage.textContent = error.message || "Unable to create category.";
      }
    });
 
    elements.adminProductForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const product = buildProduct();
        const saved = await store.saveProduct(product);
        const index = state.products.findIndex((item) => item.id === saved.id);
        if (index >= 0) {
          state.products[index] = saved;
        } else {
          state.products.unshift(saved);
        }
        state.editingId = saved.id;
        elements.adminFormMessage.textContent = "Product saved to online storage successfully.";
        renderAll();
      } catch (error) {
        elements.adminFormMessage.textContent = error.message || "Unable to save product.";
      }
    });
 
    elements.deleteProductButton.addEventListener("click", async () => {
      const product = currentProduct();
      if (!product) {
        elements.adminFormMessage.textContent = "Choose a product first.";
        return;
      }
 
      try {
        await store.deleteProduct(product.id);
        state.products = state.products.filter((item) => item.id !== product.id);
        state.editingId = null;
        elements.adminFormMessage.textContent = "Product deleted from online storage.";
        renderAll();
      } catch (error) {
        elements.adminFormMessage.textContent = error.message || "Unable to delete product.";
      }
    });
  }
 
  init();
})();