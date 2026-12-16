/* =========================================
   RIZZSTORE — MAIN JAVASCRIPT
   ========================================= */

(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  const STORAGE = {
    products: "rizzstore_products",
    cart: "rizzstore_cart",
    offers: "rizzstore_offers"
  };

  const money = (value) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(Number(value) || 0);

  const escapeHTML = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);

  function load(key, fallback) {
    try {
      const data = JSON.parse(localStorage.getItem(key));
      return data ?? fallback;
    } catch {
      return fallback;
    }
  }

  function save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  let products = load(STORAGE.products, [
    {
      id: "RS001",
      name: "Akun Free Fire Premium",
      level: 65,
      rank: "Heroic",
      skins: 120,
      price: 250000,
      description: "Akun Free Fire dengan koleksi item.",
      image: "",
      status: "available"
    }
  ]);

  let cart = load(STORAGE.cart, []);
  let offers = load(STORAGE.offers, []);

  let activeProduct = null;
  let editingProduct = null;

  /* =========================================
     PRODUCT CATALOG
     ========================================= */

  function getProductImage(product) {
    if (product.image) {
      return `<img src="${escapeHTML(product.image)}"
        alt="${escapeHTML(product.name)}"
        loading="lazy">`;
    }

    return `<div class="product-image-placeholder">
      <span>RIZZSTORE</span>
    </div>`;
  }

  function renderProducts() {
    const container = $("#productList");
    if (!container) return;

    const search = ($("#searchInput")?.value || "").toLowerCase();
    const rank = $("#rankFilter")?.value || "";
    const status = $("#statusFilter")?.value || "";
    const sort = $("#sortFilter")?.value || "";

    let filtered = products.filter((product) => {
      const text = [
        product.name,
        product.rank,
        product.level
      ].join(" ").toLowerCase();

      return text.includes(search) &&
        (!rank || product.rank === rank) &&
        (!status || product.status === status);
    });

    if (sort === "low") {
      filtered.sort((a, b) => a.price - b.price);
    } else if (sort === "high") {
      filtered.sort((a, b) => b.price - a.price);
    } else if (sort === "level") {
      filtered.sort((a, b) => b.level - a.level);
    }

    const total = $("#productTotal");
    if (total) total.textContent = filtered.length;

    const empty = $("#emptyState");
    if (empty) empty.hidden = filtered.length > 0;

    container.innerHTML = filtered.map((product) => `
      <article class="product-card">
        <div class="product-image-wrap">
          ${getProductImage(product)}
          <span class="product-status">
            ${product.status === "sold" ? "TERJUAL" : "TERSEDIA"}
          </span>
        </div>

        <div class="product-card-body">
          <span class="product-rank">${escapeHTML(product.rank)}</span>
          <h3>${escapeHTML(product.name)}</h3>

          <div class="product-specs">
            <span>Lv. ${Number(product.level)}</span>
            <span>${Number(product.skins)} Skin</span>
          </div>

          <div class="product-card-bottom">
            <strong class="product-price">
              ${money(product.price)}
            </strong>

            <button class="small-button"
              data-action="detail"
              data-id="${escapeHTML(product.id)}">
              Detail
            </button>
          </div>
        </div>
      </article>
    `).join("");
  }

  function openProduct(id) {
    const product = products.find((item) => item.id === id);
    if (!product) return;

    activeProduct = product;

    const content = $("#productDetailContent");
    if (content) {
      content.innerHTML = `
        <div class="detail-image">
          ${getProductImage(product)}
        </div>
        <h2>${escapeHTML(product.name)}</h2>
        <p>${escapeHTML(product.description)}</p>
        <p>Level: ${Number(product.level)}</p>
        <p>Rank: ${escapeHTML(product.rank)}</p>
        <p>Jumlah skin: ${Number(product.skins)}</p>
        <h3>${money(product.price)}</h3>
        <button data-action="add-cart"
          data-id="${escapeHTML(product.id)}"
          ${product.status === "sold" ? "disabled" : ""}>
          Tambahkan ke keranjang
        </button>
      `;
    }

    $("#productDialog")?.showModal();
  }

  /* =========================================
     SEARCH AND FILTER
     ========================================= */

  $("#searchInput")?.addEventListener("input", renderProducts);
  $("#rankFilter")?.addEventListener("change", renderProducts);
  $("#statusFilter")?.addEventListener("change", renderProducts);
  $("#sortFilter")?.addEventListener("change", renderProducts);

  /* =========================================
     CART
     ========================================= */

  function renderCart() {
    const count = $("#cartCount");
    if (count) {
      count.textContent = cart.reduce(
        (sum, item) => sum + item.quantity, 0
      );
    }

    const container = $("#cartItems");
    if (!container) return;

    const validCart = cart.filter((item) =>
      products.some((product) =>
        product.id === item.id && product.status !== "sold"
      )
    );

    cart = validCart;
    save(STORAGE.cart, cart);

    container.innerHTML = cart.map((item) => {
      const product = products.find((p) => p.id === item.id);
      if (!product) return "";

      return `
        <div class="cart-item">
          <div>
            <strong>${escapeHTML(product.name)}</strong>
            <p>${money(product.price)} × ${item.quantity}</p>
          </div>
          <button data-action="remove-cart"
            data-id="${escapeHTML(product.id)}">
            Hapus
          </button>
        </div>
      `;
    }).join("");

    const total = cart.reduce((sum, item) => {
      const product = products.find((p) => p.id === item.id);
      return sum + (product ? product.price * item.quantity : 0);
    }, 0);

    if ($("#cartTotal")) $("#cartTotal").textContent = money(total);
    if ($("#cartEmpty")) $("#cartEmpty").hidden = cart.length > 0;
  }

  function addToCart(id) {
    const product = products.find((item) => item.id === id);
    if (!product || product.status === "sold") return;

    const existing = cart.find((item) => item.id === id);

    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({ id, quantity: 1 });
    }

    save(STORAGE.cart, cart);
    renderCart();
    $("#productDialog")?.close();
  }

  function removeFromCart(id) {
    cart = cart.filter((item) => item.id !== id);
    save(STORAGE.cart, cart);
    renderCart();
  }

  $("#cartButton")?.addEventListener("click", () =>
    $("#cartDialog")?.showModal()
  );

  $("#closeCart")?.addEventListener("click", () =>
    $("#cartDialog")?.close()
  );

  $("#checkoutButton")?.addEventListener("click", () => {
    if (!cart.length) {
      alert("Keranjang masih kosong.");
      return;
    }

    alert(
      "Pesanan belum dikirim. Hubungi pemilik toko untuk memastikan stok dan pembayaran."
    );
  });

  /* BAGIAN 2 MENYAMBUNG DI BAWAH KODE INI */
   /* =========================================
     OFFER FORM — PENAWARAN AKUN
     ========================================= */

  async function readImages(files) {
    return Promise.all(
      [...files].map((file) => new Promise((resolve, reject) => {
        if (!file.type.startsWith("image/")) {
          reject(new Error("File harus berupa gambar."));
          return;
        }

        if (file.size > 1.5 * 1024 * 1024) {
          reject(new Error("Ukuran setiap gambar maksimal 1,5 MB."));
          return;
        }

        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Gagal membaca gambar."));
        reader.readAsDataURL(file);
      }))
    );
  }

  $("#offerForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    const submitButton = form.querySelector('[type="submit"]');
    if (submitButton) submitButton.disabled = true;

    try {
      const images = await readImages(data.getAll("images").filter(
        (file) => file.size > 0
      ));

      const offer = {
        id: "OFF" + Date.now(),
        seller: data.get("seller"),
        contact: data.get("contact"),
        level: Number(data.get("level")),
        rank: data.get("rank"),
        skins: Number(data.get("skins")),
        price: Number(data.get("price")),
        description: data.get("description"),
        images,
        status: "new",
        date: new Date().toISOString()
      };

      offers.unshift(offer);
      save(STORAGE.offers, offers);

      form.reset();

      const feedback = $("#offerFeedback");
      if (feedback) {
        feedback.textContent =
          "Penawaran berhasil disimpan di perangkat ini.";
      }

      renderAdminOffers();

    } catch (error) {
      alert(error.message || "Gagal mengirim penawaran.");
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });

  /* =========================================
     ADMIN — DEMO LOGIN
     ========================================= */

  let adminLoggedIn = false;

  function openAdmin() {
    $("#adminDialog")?.showModal();
  }

  $("#adminOpenButton")?.addEventListener("click", openAdmin);

  $("#adminLogin")?.addEventListener("submit", (event) => {
    event.preventDefault();

    const password = $("#adminPassword")?.value || "";
    const feedback = $("#adminFeedback");

    // PASSWORD DEMO, BUKAN LOGIN AMAN.
    if (password !== "ubah-password-ini") {
      if (feedback) feedback.textContent = "Password tidak sesuai.";
      return;
    }

    adminLoggedIn = true;

    if ($("#adminPanel")) $("#adminPanel").hidden = false;
    if ($("#adminLogin")) $("#adminLogin").hidden = true;
    if (feedback) feedback.textContent = "";

    renderAdminProducts();
    renderAdminOffers();
    updateAdminStats();
  });

  $("#adminLogout")?.addEventListener("click", () => {
    adminLoggedIn = false;

    if ($("#adminPanel")) $("#adminPanel").hidden = true;
    if ($("#adminLogin")) $("#adminLogin").hidden = false;

    $("#adminPassword").value = "";
    $("#adminDialog")?.close();
  });

  /* =========================================
     ADMIN — STATISTIK
     ========================================= */

  function updateAdminStats() {
    const active = products.filter(
      (product) => product.status === "available"
    ).length;

    const sold = products.filter(
      (product) => product.status === "sold"
    ).length;

    const newOffers = offers.filter(
      (offer) => offer.status === "new"
    ).length;

    if ($("#activeProductCount")) {
      $("#activeProductCount").textContent = active;
    }

    if ($("#soldProductCount")) {
      $("#soldProductCount").textContent = sold;
    }

    if ($("#offerCount")) {
      $("#offerCount").textContent = newOffers;
    }
  }

  /* =========================================
     ADMIN — DAFTAR PRODUK
     ========================================= */

  function renderAdminProducts() {
    const container = $("#adminProducts");
    if (!container) return;

    container.innerHTML = products.map((product) => `
      <div class="admin-product-row">
        <div>
          <strong>${escapeHTML(product.name)}</strong>
          <p>${money(product.price)}</p>
          <span>${product.status === "sold" ? "Terjual" : "Tersedia"}</span>
        </div>

        <div class="admin-row-actions">
          <button data-action="edit-product"
            data-id="${escapeHTML(product.id)}">
            Edit
          </button>

          <button data-action="toggle-stock"
            data-id="${escapeHTML(product.id)}">
            ${product.status === "sold" ? "Restock" : "Tandai terjual"}
          </button>

          <button data-action="delete-product"
            data-id="${escapeHTML(product.id)}">
            Hapus
          </button>
        </div>
      </div>
    `).join("");
  }

  /* =========================================
     ADMIN — TAMBAH / EDIT PRODUK
     ========================================= */

  $("#productForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!adminLoggedIn) {
      alert("Silakan login admin terlebih dahulu.");
      return;
    }

    const form = event.currentTarget;
    const data = new FormData(form);
    const id = data.get("productId");

    const existing = products.find((item) => item.id === id);

    let image = existing?.image || "";

    const imageFile = data.get("image");

    if (imageFile && imageFile.size > 0) {
      try {
        const images = await readImages([imageFile]);
        image = images[0];
      } catch (error) {
        alert(error.message);
        return;
      }
    }

    const product = {
      id: id || "RS" + Date.now(),
      name: data.get("name"),
      level: Number(data.get("level")),
      rank: data.get("rank"),
      skins: Number(data.get("skins")),
      price: Number(data.get("price")),
      description: data.get("description"),
      image,
      status: existing?.status || "available"
    };

    if (existing) {
      products = products.map((item) =>
        item.id === id ? product : item
      );
    } else {
      products.unshift(product);
    }

    save(STORAGE.products, products);

    form.reset();
    editingProduct = null;

    renderProducts();
    renderAdminProducts();
    updateAdminStats();

    alert("Produk berhasil disimpan.");
  });

  function editProduct(id) {
    const product = products.find((item) => item.id === id);
    if (!product || !adminLoggedIn) return;

    editingProduct = product;

    const form = $("#productForm");
    if (!form) return;

    form.elements.productId.value = product.id;
    form.elements.name.value = product.name;
    form.elements.level.value = product.level;
    form.elements.rank.value = product.rank;
    form.elements.skins.value = product.skins;
    form.elements.price.value = product.price;
    form.elements.description.value = product.description || "";

    form.scrollIntoView({ behavior: "smooth" });
  }

  $("#cancelProductEdit")?.addEventListener("click", () => {
    $("#productForm")?.reset();
    editingProduct = null;
  });

  /* =========================================
     ADMIN — STATUS STOK
     ========================================= */

  function toggleStock(id) {
    if (!adminLoggedIn) return;

    products = products.map((product) => {
      if (product.id !== id) return product;

      return {
        ...product,
        status: product.status === "sold" ? "available" : "sold"
      };
    });

    save(STORAGE.products, products);

    renderProducts();
    renderAdminProducts();
    renderCart();
    updateAdminStats();
  }

  function deleteProduct(id) {
    if (!adminLoggedIn) return;

    if (!confirm("Yakin ingin menghapus produk ini?")) return;

    products = products.filter((product) => product.id !== id);
    cart = cart.filter((item) => item.id !== id);

    save(STORAGE.products, products);
    save(STORAGE.cart, cart);

    renderProducts();
    renderAdminProducts();
    renderCart();
    updateAdminStats();
  }

  /* BAGIAN 3 MENYAMBUNG DI BAWAH KODE INI */
   /* =========================================
     ADMIN — DAFTAR PENAWARAN
     ========================================= */

  function renderAdminOffers() {
    const container = $("#offersList");
    if (!container) return;

    if (!offers.length) {
      container.innerHTML = "<p>Belum ada penawaran.</p>";
      return;
    }

    container.innerHTML = offers.map((offer) => `
      <div class="offer-row">
        <div>
          <strong>${escapeHTML(offer.seller)}</strong>
          <p>${escapeHTML(offer.rank)} · Level ${Number(offer.level)}</p>
          <p>${money(offer.price)}</p>
          <p>${escapeHTML(offer.contact)}</p>
          <span>Status: ${escapeHTML(offer.status)}</span>
          <p>${offer.images.length} gambar</p>
        </div>

        <div class="admin-row-actions">
          <button data-action="review-offer"
            data-id="${escapeHTML(offer.id)}">Lihat</button>

          <button data-action="accept-offer"
            data-id="${escapeHTML(offer.id)}">Terima</button>

          <button data-action="reject-offer"
            data-id="${escapeHTML(offer.id)}">Tolak</button>
        </div>
      </div>
    `).join("");
  }

  function reviewOffer(id) {
    if (!adminLoggedIn) return;

    const offer = offers.find((item) => item.id === id);
    if (!offer) return;

    alert(
      "Nama: " + offer.seller +
      "\nKontak: " + offer.contact +
      "\nLevel: " + offer.level +
      "\nRank: " + offer.rank +
      "\nSkin: " + offer.skins +
      "\nHarga: " + money(offer.price) +
      "\nJumlah gambar: " + offer.images.length +
      "\nDeskripsi: " + offer.description
    );

    offer.status = "reviewed";
    save(STORAGE.offers, offers);
    renderAdminOffers();
  }

  function updateOfferStatus(id, status) {
    if (!adminLoggedIn) return;

    offers = offers.map((offer) =>
      offer.id === id ? { ...offer, status } : offer
    );

    save(STORAGE.offers, offers);
    renderAdminOffers();
    updateAdminStats();
  }

  /* =========================================
     GLOBAL BUTTON ACTIONS
     ========================================= */

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    switch (action) {
      case "detail":
        openProduct(id);
        break;

      case "add-cart":
        addToCart(id);
        break;

      case "remove-cart":
        removeFromCart(id);
        break;

      case "edit-product":
        editProduct(id);
        break;

      case "toggle-stock":
        toggleStock(id);
        break;

      case "delete-product":
        deleteProduct(id);
        break;

      case "review-offer":
        reviewOffer(id);
        break;

      case "accept-offer":
        updateOfferStatus(id, "accepted");
        break;

      case "reject-offer":
        updateOfferStatus(id, "rejected");
        break;
    }
  });

  /* =========================================
     MOBILE NAVIGATION
     ========================================= */

  $("#menuButton")?.addEventListener("click", () => {
    const nav = $("#primaryNav");
    if (!nav) return;

    nav.classList.toggle("is-open");
  });

  $$("#primaryNav a").forEach((link) => {
    link.addEventListener("click", () => {
      $("#primaryNav")?.classList.remove("is-open");
    });
  });

  /* =========================================
     INITIALIZATION
     ========================================= */

  function initializeStore() {
    renderProducts();
    renderCart();
    renderAdminProducts();
    renderAdminOffers();
    updateAdminStats();

    console.log("RizzStore berhasil dijalankan.");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeStore);
  } else {
    initializeStore();
  }

})();
