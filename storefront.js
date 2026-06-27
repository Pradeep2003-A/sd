(async function () {
  const store = await window.StockflowStore.create();
  const state = {
    products: [],
    categories: [],
    orders: [],
    cart: window.StockflowStore.getCart(),
    currentCategory: "All",
    search: "",
    sort: "featured",
    heroProduct: null,
    heroImageIndex: 0,
    detailProduct: null,
    detailImageIndex: 0,
    pendingOrder: null,
  };
  let refreshTimer = null;

  const elements = {
    themeToggle: document.getElementById("theme-toggle"),
    adminAccessButton: document.getElementById("admin-access-button"),
    cartButton: document.getElementById("cart-button"),
    cartCount: document.getElementById("cart-count"),
    heroViewButton: document.getElementById("hero-view-button"),
    metricProducts: document.getElementById("metric-products"),
    metricCategories: document.getElementById("metric-categories"),
    metricLow: document.getElementById("metric-low"),
    heroImage: document.getElementById("hero-image"),
    heroCategory: document.getElementById("hero-category"),
    heroTagline: document.getElementById("hero-tagline"),
    heroName: document.getElementById("hero-name"),
    heroDescription: document.getElementById("hero-description"),
    heroPrice: document.getElementById("hero-price"),
    heroStock: document.getElementById("hero-stock"),
    heroThumb0: document.getElementById("hero-thumb-0"),
    heroThumb1: document.getElementById("hero-thumb-1"),
    searchInput: document.getElementById("search-input"),
    sortSelect: document.getElementById("sort-select"),
    categoryRow: document.getElementById("category-row"),
    productGrid: document.getElementById("product-grid"),
    productDialog: document.getElementById("product-dialog"),
    closeProductDialog: document.getElementById("close-product-dialog"),
    detailImage: document.getElementById("detail-image"),
    detailThumb0: document.getElementById("detail-thumb-0"),
    detailThumb1: document.getElementById("detail-thumb-1"),
    detailCategory: document.getElementById("detail-category"),
    detailTagline: document.getElementById("detail-tagline"),
    detailName: document.getElementById("detail-name"),
    detailDescription: document.getElementById("detail-description"),
    detailPrice: document.getElementById("detail-price"),
    detailStock: document.getElementById("detail-stock"),
    detailSku: document.getElementById("detail-sku"),
    detailUpdated: document.getElementById("detail-updated"),
    detailFeatures: document.getElementById("detail-features"),
    detailAddCartButton: document.getElementById("detail-add-cart-button"),
    cartDialog: document.getElementById("cart-dialog"),
    closeCartDialog: document.getElementById("close-cart-dialog"),
    cartItems: document.getElementById("cart-items"),
    checkoutSummary: document.getElementById("checkout-summary"),
    checkoutForm: document.getElementById("checkout-form"),
    checkoutEmail: document.getElementById("checkout-email"),
    checkoutPhone: document.getElementById("checkout-phone"),
    checkoutName: document.getElementById("checkout-name"),
    confirmDialog: document.getElementById("confirm-dialog"),
    confirmSummaryText: document.getElementById("confirm-summary-text"),
    confirmNoButton: document.getElementById("confirm-no-button"),
    confirmYesButton: document.getElementById("confirm-yes-button"),
    confirmStreet: document.getElementById("confirm-street"),
    confirmCity: document.getElementById("confirm-city"),
    confirmPincode: document.getElementById("confirm-pincode"),
    confirmState: document.getElementById("confirm-state"),
    successDialog: document.getElementById("success-dialog"),
    successOrderNumber: document.getElementById("success-order-number"),
    closeSuccessDialog: document.getElementById("close-success-dialog"),
  };

  function applyTheme(theme) {
    document.body.dataset.theme = theme;
    elements.themeToggle.textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
  }

  function stockClass(count) {
    return count <= 8 ? "low" : "";
  }

  function matches(product) {
    const query = state.search.trim().toLowerCase();
    const inCategory = state.currentCategory === "All" || product.category === state.currentCategory;
    const inSearch =
      !query ||
      [product.name, product.category, product.sku, product.tagline, product.description, product.features.join(" ")]
        .join(" ")
        .toLowerCase()
        .includes(query);
    return inCategory && inSearch;
  }

  function visibleProducts() {
    const items = state.products.filter(matches);
    if (state.sort === "name") {
      items.sort((a, b) => a.name.localeCompare(b.name));
    } else if (state.sort === "price-low") {
      items.sort((a, b) => a.price - b.price);
    } else if (state.sort === "price-high") {
      items.sort((a, b) => b.price - a.price);
    }
    return items;
  }

  function cartDetailedItems() {
    return state.cart
      .map((line) => {
        const product = state.products.find((item) => item.id === line.productId);
        if (!product) {
          return null;
        }
        return { product, quantity: line.quantity };
      })
      .filter(Boolean);
  }

  function cartTotals() {
    const lines = cartDetailedItems();
    const totalProducts = lines.reduce((sum, line) => sum + line.quantity, 0);
    const totalAmount = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
    return {
      lines,
      totalProducts,
      productTypes: lines.length,
      totalAmount,
    };
  }

  function renderLoadError(message) {
    elements.productGrid.innerHTML = `<article class="panel-card"><p class="helper-text">${message}</p></article>`;
    elements.categoryRow.innerHTML = "";
    elements.metricProducts.textContent = "0";
    elements.metricCategories.textContent = "0";
    elements.metricLow.textContent = "0";
  }

  function syncCart() {
    window.StockflowStore.setCart(state.cart);
    elements.cartCount.textContent = String(state.cart.reduce((sum, item) => sum + item.quantity, 0));
  }

  function addToCart(product) {
    if (product.count <= 0) {
      window.alert("This product is out of stock and cannot be ordered.");
      return;
    }
    const existing = state.cart.find((item) => item.productId === product.id);
    const currentQty = existing ? existing.quantity : 0;
    if (currentQty >= product.count) {
      window.alert("You cannot add more than the available stock.");
      return;
    }
    if (existing) {
      existing.quantity += 1;
    } else {
      state.cart.push({ productId: product.id, quantity: 1 });
    }
    syncCart();
    renderCart();
  }

  function updateCartQuantity(productId, nextQty) {
    const product = state.products.find((item) => item.id === productId);
    if (!product) {
      return;
    }
    if (nextQty <= 0) {
      // Always allow removal regardless of stock
      state.cart = state.cart.filter((item) => item.productId !== productId);
    } else {
      // Allow decrement freely; only block *increasing* beyond available stock
      const item = state.cart.find((line) => line.productId === productId);
      if (item) {
        const current = item.quantity;
        if (nextQty < current) {
          // Decrement always allowed
          item.quantity = nextQty;
        } else if (nextQty <= product.count) {
          // Increment only if stock available
          item.quantity = nextQty;
        }
        // If nextQty > current and product.count is 0, silently block the + press
      }
    }
    syncCart();
    renderCart();
  }

  function renderMetrics() {
    elements.metricProducts.textContent = String(state.products.length);
    elements.metricCategories.textContent = String(state.categories.length);
    elements.metricLow.textContent = String(state.products.filter((item) => item.count <= 8).length);
  }

  function renderHero() {
    state.heroProduct = visibleProducts()[0] || state.products[0] || null;
    if (!state.heroProduct) {
      return;
    }
    const product = state.heroProduct;
    const idx = Math.min(state.heroImageIndex, 1);
    elements.heroImage.src = product.images[idx];
    elements.heroImage.alt = product.name;
    elements.heroCategory.textContent = product.category;
    elements.heroTagline.textContent = product.tagline;
    elements.heroName.textContent = product.name;
    elements.heroDescription.textContent = product.description;
    elements.heroPrice.textContent = window.StockflowStore.formatINR(product.price);
    elements.heroStock.textContent = product.count > 0 ? `${product.count} in stock` : "Out of stock";
    elements.heroStock.className = `stock-label ${stockClass(product.count)}`;
    elements.heroThumb0.style.backgroundImage = `url("${product.images[0]}")`;
    elements.heroThumb1.style.backgroundImage = `url("${product.images[1] || product.images[0]}")`;
    elements.heroThumb0.classList.toggle("active", idx === 0);
    elements.heroThumb1.classList.toggle("active", idx === 1);
  }

  function renderCategories() {
    elements.categoryRow.innerHTML = "";
    ["All"].concat(state.categories).forEach((category) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `category-button ${state.currentCategory === category ? "active" : ""}`;
      button.textContent = category;
      button.addEventListener("click", () => {
        state.currentCategory = category;
        renderAll();
      });
      elements.categoryRow.appendChild(button);
    });
  }

  function openDetail(product) {
    state.detailProduct = product;
    state.detailImageIndex = 0;
    renderDetail();
    elements.productDialog.showModal();
  }

  function renderDetail() {
    const product = state.detailProduct;
    if (!product) {
      return;
    }
    const image = product.images[state.detailImageIndex] || product.images[0];
    elements.detailImage.src = image;
    elements.detailImage.alt = product.name;
    elements.detailThumb0.style.backgroundImage = `url("${product.images[0]}")`;
    elements.detailThumb1.style.backgroundImage = `url("${product.images[1] || product.images[0]}")`;
    elements.detailThumb0.classList.toggle("active", state.detailImageIndex === 0);
    elements.detailThumb1.classList.toggle("active", state.detailImageIndex === 1);
    elements.detailCategory.textContent = product.category;
    elements.detailTagline.textContent = product.tagline;
    elements.detailName.textContent = product.name;
    elements.detailDescription.textContent = product.description;
    elements.detailPrice.textContent = window.StockflowStore.formatINR(product.price);
    elements.detailStock.textContent = product.count > 0 ? `${product.count} in stock` : "Out of stock";
    elements.detailStock.className = `stock-label ${stockClass(product.count)}`;
    elements.detailSku.textContent = `SKU: ${product.sku}`;
    elements.detailUpdated.textContent = `Updated: ${window.StockflowStore.formatDate(product.updatedAt)}`;
    elements.detailFeatures.innerHTML = "";
    product.features.forEach((feature) => {
      const li = document.createElement("li");
      li.textContent = feature;
      elements.detailFeatures.appendChild(li);
    });
    elements.detailAddCartButton.disabled = product.count <= 0;
    elements.detailAddCartButton.textContent = product.count <= 0 ? "Out Of Stock" : "Add To Cart";
  }

  function renderProducts() {
    const items = visibleProducts();
    elements.productGrid.innerHTML = "";
    items.forEach((product) => {
      const card = document.createElement("article");
      card.className = "product-card";
      const canOrder = product.count > 0;
      card.innerHTML = `
        <div class="product-image-wrap">
          <img class="product-image" src="${product.images[0]}" alt="${product.name}" />
        </div>
        <div class="product-card-body">
          <div class="product-card-top">
            <span class="soft-chip">${product.category}</span>
            <span class="accent-chip">${product.tagline}</span>
          </div>
          <h4>${product.name}</h4>
          <p>${product.description}</p>
          <div class="product-meta-row">
            <strong>${window.StockflowStore.formatINR(product.price)}</strong>
            <span class="stock-label ${stockClass(product.count)}">${canOrder ? `${product.count} in stock` : "Out of stock"}</span>
          </div>
          <div class="product-card-actions">
            <button class="product-action view-button" type="button">View Product</button>
            <button class="product-action cart-add-button" type="button" ${canOrder ? "" : "disabled"}>${canOrder ? "Add To Cart" : "Sold Out"}</button>
          </div>
        </div>
      `;
      card.querySelector(".view-button").addEventListener("click", () => openDetail(product));
      card.querySelector(".cart-add-button").addEventListener("click", () => addToCart(product));
      elements.productGrid.appendChild(card);
    });
  }

  function renderCart() {
    const summary = cartTotals();
    elements.cartItems.innerHTML = "";

    if (!summary.lines.length) {
      elements.cartItems.innerHTML = "<p class=\"helper-text\">Your cart is empty.</p>";
    } else {
      summary.lines.forEach(({ product, quantity }) => {
        const isOutOfStock = product.count <= 0;
        const card = document.createElement("article");
        card.className = `cart-item-card${isOutOfStock ? " cart-item-unavailable" : ""}`;
        card.innerHTML = `
          <img src="${product.images[0]}" alt="${product.name}" />
          <div class="cart-item-copy">
            <strong>${product.name}</strong>
            <span>${product.category}</span>
            <span>${window.StockflowStore.formatINR(product.price)}</span>
            ${isOutOfStock ? `<span class="cart-out-of-stock-label">Out of stock — remove to continue</span>` : ""}
          </div>
          <div class="cart-qty">
            <button type="button" class="chip-button qty-minus" aria-label="Decrease quantity">−</button>
            <strong>${quantity}</strong>
            <button type="button" class="chip-button qty-plus" aria-label="Increase quantity" ${isOutOfStock ? "disabled" : ""}>+</button>
            <button type="button" class="chip-button qty-remove" aria-label="Remove from cart" title="Remove">✕</button>
          </div>
        `;
        card.querySelector(".qty-minus").addEventListener("click", () => updateCartQuantity(product.id, quantity - 1));
        card.querySelector(".qty-plus").addEventListener("click", () => updateCartQuantity(product.id, quantity + 1));
        card.querySelector(".qty-remove").addEventListener("click", () => updateCartQuantity(product.id, 0));
        elements.cartItems.appendChild(card);
      });
    }

    const hasUnavailable = summary.lines.some((line) => line.product.count <= 0);
    elements.checkoutSummary.innerHTML = `
      <div class="summary-line"><span>Total products</span><strong>${summary.totalProducts}</strong></div>
      <div class="summary-line"><span>Product types</span><strong>${summary.productTypes}</strong></div>
      <div class="summary-line"><span>Confirm product</span><strong>${summary.lines.map((line) => `${line.product.name} x${line.quantity}`).join(", ") || "-"}</strong></div>
      <div class="summary-line"><span>Total amount</span><strong>${window.StockflowStore.formatINR(summary.totalAmount)}</strong></div>
      ${hasUnavailable ? `<p class="cart-unavailable-warning">Some items are out of stock. Remove them before placing your order.</p>` : ""}
    `;
  }

  function renderAll() {
    renderMetrics();
    renderCategories();
    renderHero();
    renderProducts();
    renderCart();
    syncCart();
  }

  async function submitOrder(event) {
    event.preventDefault();
    const email = elements.checkoutEmail.value.trim();
    const phone = elements.checkoutPhone.value.trim();
    const name = elements.checkoutName ? elements.checkoutName.value.trim() : "";
    const summary = cartTotals();

    if (!summary.lines.length) {
      window.alert("Add products to cart before buying.");
      return;
    }
    if (!phone) {
      window.alert("Mobile number is required.");
      return;
    }

    for (const line of summary.lines) {
      if (line.product.count <= 0 || line.quantity > line.product.count) {
        window.alert(`Stock is no longer available for ${line.product.name}.`);
        await refreshData();
        return;
      }
    }

    // Store pending order details for confirm dialog
    state.pendingOrder = { email, phone, name, summary };

    // Populate confirm dialog summary
    elements.confirmSummaryText.innerHTML = `
      <div class="confirm-lines">
        ${summary.lines.map((line) => `
          <div class="confirm-row">
            <span>${line.product.name}</span>
            <strong>x${line.quantity} &nbsp; ${window.StockflowStore.formatINR(line.product.price * line.quantity)}</strong>
          </div>
        `).join("")}
        <div class="confirm-row confirm-total">
          <span>Total</span>
          <strong>${window.StockflowStore.formatINR(summary.totalAmount)}</strong>
        </div>
        ${name ? `<div class="confirm-row"><span>Name</span><strong>${name}</strong></div>` : ""}
        ${email ? `<div class="confirm-row"><span>Email</span><strong>${email}</strong></div>` : ""}
        <div class="confirm-row"><span>Mobile</span><strong>${phone}</strong></div>
      </div>
    `;

    // Clear address fields
    if (elements.confirmStreet) elements.confirmStreet.value = "";
    if (elements.confirmCity) elements.confirmCity.value = "";
    if (elements.confirmPincode) elements.confirmPincode.value = "";

    elements.cartDialog.close();
    elements.confirmDialog.showModal();
  }

  async function placeOrder() {
  const pending = state.pendingOrder;
  if (!pending) return;

  const street = elements.confirmStreet ? elements.confirmStreet.value.trim() : "";
  const city = elements.confirmCity ? elements.confirmCity.value.trim() : "";
  const pincode = elements.confirmPincode ? elements.confirmPincode.value.trim() : "";
  const stateVal = "Tamil Nadu";

  if (!street || !city || !pincode) {
    window.alert("Please fill in your delivery address (Street, City, Pincode).");
    return;
  }
  if (!/^\d{6}$/.test(pincode)) {
    window.alert("Pincode must be 6 digits.");
    return;
  }

  const deliveryAddress = `${street}, ${city}, ${stateVal} - ${pincode}`;
  const { email, phone, name, summary } = pending;
  const orderNumber = window.StockflowStore.createOrderNumber();

  const order = {
    id: crypto.randomUUID(),
    order_number: orderNumber,
    name,
    email,
    phone,
    delivery_address: deliveryAddress,
    total_products: summary.totalProducts,
    product_types: summary.productTypes,
    total_cost: summary.totalAmount,
    product_summary: summary.lines.map((line) => `${line.product.name} x${line.quantity}`).join(", "),
    order_items: summary.lines.map((line) => ({
      product_id: line.product.id,
      name: line.product.name,
      sku: line.product.sku,
      category: line.product.category,
      quantity: line.quantity,
      unit_price: line.product.price,
      line_total: line.product.price * line.quantity,
    })),
    created_at: new Date().toISOString(),
  };

  try {
    for (const line of summary.lines) {
      const updatedProduct = {
        ...line.product,
        count: line.product.count - line.quantity,
        updatedAt: new Date().toISOString(),
      };
      await store.saveProduct(updatedProduct);
    }

    await store.saveOrder(order);
    state.cart = [];
    state.pendingOrder = null;
    window.StockflowStore.setCart([]);
    elements.checkoutForm.reset();
    elements.confirmDialog.close();

    try {
  const audio = new Audio("./Order.mp3");
  audio.volume = 0.8;
  
  // Play sound first
  audio.play().catch(() => {});
  
  // Vibrate immediately after sound starts
  if (navigator.vibrate) {
    // Short vibration that matches the sound rhythm
    navigator.vibrate([100, 50, 100, 50, 200]);
  }
} catch (_) {}

    elements.successOrderNumber.textContent = `Order Number: ${orderNumber}`;
    elements.successDialog.showModal();
    await refreshData();
  } catch (error) {
    window.alert(error.message || "Unable to complete the online order right now.");
    await refreshData();
  }
}

  async function refreshData() {
    const data = await store.loadAll();
    state.products = data.products;
    state.categories = data.categories;
    state.orders = data.orders || [];
    state.cart = state.cart.filter((line) => state.products.some((product) => product.id === line.productId));
    renderAll();
  }

  function startAutoRefresh() {
    if (!window.StockflowStore.isOnlineConfigured()) {
      return;
    }
    refreshTimer = window.setInterval(() => {
      refreshData().catch(() => {});
    }, 45000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        refreshData().catch(() => {});
      }
    });
  }

  async function init() {
    applyTheme(window.StockflowStore.getTheme());
    try {
      await refreshData();
    } catch (error) {
      renderLoadError(error.message || "Unable to load products from online storage.");
    }

    elements.themeToggle.addEventListener("click", () => {
      const next = document.body.dataset.theme === "dark" ? "light" : "dark";
      window.StockflowStore.setTheme(next);
      applyTheme(next);
    });

    elements.searchInput.addEventListener("input", (event) => {
      state.search = event.target.value;
      renderAll();
    });

    elements.sortSelect.addEventListener("change", (event) => {
      state.sort = event.target.value;
      renderAll();
    });

    // Mobile search and sort — kept in sync with desktop state
    const mobileSearchInput = document.getElementById("mobile-search-input");
    const mobileSortSelect = document.getElementById("mobile-sort-select");

    mobileSearchInput?.addEventListener("input", (event) => {
      state.search = event.target.value;
      elements.searchInput.value = event.target.value;
      renderAll();
    });

    mobileSortSelect?.addEventListener("change", (event) => {
      state.sort = event.target.value;
      elements.sortSelect.value = event.target.value;
      renderAll();
    });

    elements.heroThumb0.addEventListener("click", () => {
      state.heroImageIndex = 0;
      renderHero();
    });

    elements.heroThumb1.addEventListener("click", () => {
      state.heroImageIndex = 1;
      renderHero();
    });

    elements.detailThumb0.addEventListener("click", () => {
      state.detailImageIndex = 0;
      renderDetail();
    });

    elements.detailThumb1.addEventListener("click", () => {
      state.detailImageIndex = 1;
      renderDetail();
    });

    elements.closeProductDialog.addEventListener("click", () => elements.productDialog.close());
    elements.closeCartDialog.addEventListener("click", () => elements.cartDialog.close());
    elements.closeSuccessDialog.addEventListener("click", () => elements.successDialog.close());

    // Confirm dialog
    if (elements.confirmNoButton) {
      elements.confirmNoButton.addEventListener("click", () => {
        elements.confirmDialog.close();
        renderCart();
        elements.cartDialog.showModal();
      });
    }
    if (elements.confirmYesButton) {
      elements.confirmYesButton.addEventListener("click", placeOrder);
    }

    // Mobile info panel
    const mobileInfoPanel = document.getElementById("mobile-info-panel");
    const mobileInfoClose = document.getElementById("mobile-info-close");
    const mobileInfoBackdrop = document.getElementById("mobile-info-backdrop");
    const mobileInfoContent = document.getElementById("mobile-info-content");

    const infoSections = {
      "mnav-about": {
        kicker: "About Us",
        title: "Auraline Living",
        body: "We curate refined everyday products with a clean digital buying experience, careful category sorting, and transparent product details for customers.",
      },
      "mnav-contact": {
        kicker: "Contact Us",
        title: "Speak with our team",
        body: "Email: hello@auralineliving.com<br>Phone: +91 90000 12345<br>Support hours: 9:00 AM to 7:00 PM",
      },
      "mnav-why": {
        kicker: "Why Us",
        title: "Separate Admin Experience",
        body: "Our customer storefront stays clean and non-editable. Admins manage products, categories, and orders from a separate secured panel — so you always see an accurate, curated catalog.",
      },
    };

    function openInfoPanel(id) {
      const info = infoSections[id];
      if (!info || !mobileInfoPanel) return;
      mobileInfoContent.innerHTML = `
        <p class="kicker">${info.kicker}</p>
        <h3>${info.title}</h3>
        ${info.body.split("<br>").map((line) => `<p>${line}</p>`).join("")}
      `;
      mobileInfoPanel.classList.add("open");
      document.body.style.overflow = "hidden";
    }

    function closeInfoPanel() {
      if (mobileInfoPanel) {
        mobileInfoPanel.classList.remove("open");
        document.body.style.overflow = "";
      }
    }

    mobileInfoClose?.addEventListener("click", closeInfoPanel);
    mobileInfoBackdrop?.addEventListener("click", closeInfoPanel);

    Object.keys(infoSections).forEach((id) => {
      const link = document.getElementById(id);
      if (link) {
        link.addEventListener("click", (e) => {
          // Only intercept on mobile
          if (window.innerWidth <= 680) {
            e.preventDefault();
            // Close the nav popup first
            document.getElementById("mobile-nav-popup")?.classList.remove("open");
            document.body.style.overflow = "hidden";
            openInfoPanel(id);
          }
        });
      }
    });
    elements.heroViewButton.addEventListener("click", () => {
      if (state.heroProduct) {
        openDetail(state.heroProduct);
      }
    });
    elements.detailAddCartButton.addEventListener("click", () => {
      if (state.detailProduct) {
        addToCart(state.detailProduct);
      }
    });
    elements.cartButton.addEventListener("click", () => {
      renderCart();
      elements.cartDialog.showModal();
    });
    elements.checkoutForm.addEventListener("submit", submitOrder);

    elements.adminAccessButton.addEventListener("dblclick", () => {
      const answer = window.prompt("Enter admin password");
      if (answer === window.StockflowStore.adminPassword()) {
        window.StockflowStore.unlockAdmin();
        window.location.href = "./admin.html";
      } else if (answer !== null) {
        window.alert("Incorrect password.");
      }
    });

    startAutoRefresh();
  }

  init();
})();