
/* =========================================================
   RIZZSTORE — COMPLETE STORE ENGINE
   Version 3.0
   Vanilla JavaScript | Responsive | Local Storage
   ========================================================= */

"use strict";

/* =========================================================
   1. CONFIGURATION
========================================================= */

const RIZZSTORE = {
  storageKey: "rizzstore_data_v3",

  // Isi melalui pengaturan toko setelah backend tersedia.
  // Jangan menaruh password admin di file JavaScript.
  currency: "IDR",

  defaultSettings: {
    storeName: "RizzStore",
    contact: "",
    danaNumber: "",
    announcement: "Selamat datang di RizzStore."
  }
};

const $ = (selector, parent = document) =>
  parent.querySelector(selector);

const $$ = (selector, parent = document) =>
  [...parent.querySelectorAll(selector)];

const formatRupiah = value =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: RIZZSTORE.currency,
    maximumFractionDigits: 0
  }).format(Number(value) || 0);

const escapeHTML = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);

const createId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const safeImage = url => {
  const value = String(url || "").trim();

  if (!value) return "";

  try {
    const parsed = new URL(value, window.location.href);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      return "";
    }

    return parsed.href;
  } catch {
    return "";
  }
};

/* =========================================================
   2. DEFAULT DATA
========================================================= */

const initialProducts = [
  {
    id: "demo-001",
    name: "Contoh Akun Elite",
    level: 60,
    rank: "Heroic",
    skins: 45,
    price: 150000,
    image: "",
    description: "Contoh produk. Ganti atau hapus melalui dashboard admin.",
    status: "available",
    createdAt: Date.now()
  },
  {
    id: "demo-002",
    name: "Contoh Akun Premium",
    level: 55,
    rank: "Master",
    skins: 30,
    price: 100000,
    image: "",
    description: "Contoh produk RizzStore.",
    status: "available",
    createdAt: Date.now() - 1000
  },
  {
    id: "demo-003",
    name: "Contoh Akun Collection",
    level: 50,
    rank: "Diamond",
    skins: 20,
    price: 75000,
    image: "",
    description: "Produk contoh untuk menguji tampilan katalog.",
    status: "sold",
    createdAt: Date.now() - 2000
  }
];

function createInitialData() {
  return {
    products: initialProducts,
    cart: [],
    offers: [],
    orders: [],
    settings: { ...RIZZSTORE.defaultSettings }
  };
}

/* =========================================================
   3. STORAGE
========================================================= */

function loadData() {
  try {
    const saved = localStorage.getItem(RIZZSTORE.storageKey);

    if (!saved) {
      const fresh = createInitialData();
      saveData(fresh);
      return fresh;
    }

    const parsed = JSON.parse(saved);

    return {
      products: Array.isArray(parsed.products) ? parsed.products : [],
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
      offers: Array.isArray(parsed.offers) ? parsed.offers : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      settings: {
        ...RIZZSTORE.defaultSettings,
        ...(parsed.settings || {})
      }
    };
  } catch (error) {
    console.error("Gagal membaca data RizzStore:", error);
    return createInitialData();
  }
}

let store = loadData();

function saveData() {
  try {
    localStorage.setItem(
      RIZZSTORE.storageKey,
      JSON.stringify(store)
    );
    return true;
  } catch (error) {
    console.error("Gagal menyimpan data:", error);
    showToast("Penyimpanan gagal. Periksa ruang penyimpanan browser.");
    return false;
  }
}

/* =========================================================
   4. NOTIFICATIONS
========================================================= */

function showToast(message) {
  const container = $("#toastContainer");

  if (!container) {
    console.info("[RizzStore]", message);
    return;
  }

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  container.appendChild(toast);

  window.setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(10px)";

    window.setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/* =========================================================
   5. DIALOG HELPERS
========================================================= */

function openDialog(dialog) {
  if (!dialog) return;

  if (typeof dialog.showModal === "function") {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute("open", "");
  }
}

function closeDialog(dialog) {
  if (!dialog) return;

  if (typeof dialog.close === "function" && dialog.open) {
    dialog.close();
  } else {
    dialog.removeAttribute("open");
  }
}

/* =========================================================
   6. PRODUCT DATA AND FILTERING
========================================================= */

function getProduct(productId) {
  return store.products.find(product =>
    String(product.id) === String(productId)
  );
}

function getFilteredProducts() {
  const search = ($("#searchInput")?.value || "")
    .trim()
    .toLowerCase();

  const rank = $("#rankFilter")?.value || "";
  const status = $("#statusFilter")?.value || "";
  const sort = $("#sortFilter")?.value || "";

  let products = [...store.products];

  if (search) {
    products = products.filter(product => {
      const text = [
        product.name,
        product.rank,
        product.description,
        product.level,
        product.skins
      ].join(" ").toLowerCase();

      return text.includes(search);
    });
  }

  if (rank && rank !== "all") {
    products = products.filter(product =>
      String(product.rank).toLowerCase() === rank.toLowerCase()
    );
  }

  if (status && status !== "all") {
    products = products.filter(product =>
      product.status === status
    );
  }

  switch (sort) {
    case "price-low":
    case "lowest":
      products.sort((a, b) => a.price - b.price);
      break;

    case "price-high":
    case "highest":
      products.sort((a, b) => b.price - a.price);
      break;

    case "newest":
      products.sort((a, b) => b.createdAt - a.createdAt);
      break;

    case "oldest":
      products.sort((a, b) => a.createdAt - b.createdAt);
      break;
  }

  return products;
}

/* =========================================================
   7. PRODUCT RENDERING
========================================================= */

function productImageMarkup(product) {
  const image = safeImage(product.image);

  if (!image) {
    return `
      <div class="product-image product-placeholder"
           aria-label="Gambar belum tersedia">
        <span>RIZZSTORE</span>
      </div>
    `;
  }

  return `
    <img
      class="product-image"
      src="${escapeHTML(image)}"
      alt="${escapeHTML(product.name)}"
      loading="lazy"
      onerror="this.outerHTML='<div class=&quot;product-image product-placeholder&quot;><span>RIZZSTORE</span></div>'"
    >
  `;
}

function renderProducts() {
  const list = $("#productList");
  if (!list) return;

  const products = getFilteredProducts();

  list.innerHTML = products.map((product, index) => {
    const sold = product.status === "sold";

    return `
      <article class="product-card"
               style="animation-delay:${Math.min(index * 60, 360)}ms">

        <div class="product-card-image">
          ${productImageMarkup(product)}

          <span class="product-badge">
            ${sold ? "TERJUAL" : "TERSEDIA"}
          </span>
        </div>

        <div class="product-info">
          <h3>${escapeHTML(product.name)}</h3>

          <p>${escapeHTML(product.description || "Detail akun tersedia.")}</p>

          <div class="product-specs">
            <span>Lv. ${escapeHTML(product.level)}</span>
            <span>${escapeHTML(product.rank)}</span>
            <span>${escapeHTML(product.skins)} Skin</span>
          </div>

          <div class="product-price">
            ${formatRupiah(product.price)}
          </div>

          <div class="product-actions">
            <button
              class="detail-button"
              type="button"
              data-action="detail"
              data-id="${escapeHTML(product.id)}">
              Detail
            </button>

            <button
              type="button"
              data-action="add-cart"
              data-id="${escapeHTML(product.id)}"
              ${sold ? "disabled" : ""}>
              ${sold ? "Terjual" : "Tambah"}
            </button>
          </div>
        </div>
      </article>
    `;
  }).join("");

  const total = $("#productTotal");
  if (total) total.textContent = `${products.length} produk`;

  const empty = $("#emptyState");
  if (empty) empty.hidden = products.length !== 0;

  const activeFilters = $("#activeFilters");
  if (activeFilters) {
    const count = [
      $("#searchInput")?.value,
      $("#rankFilter")?.value,
      $("#statusFilter")?.value
    ].filter(value => value && value !== "all").length;

    activeFilters.textContent = count
      ? `${count} filter aktif`
      : "Semua produk";
  }

  updateOverview();
}

function updateOverview() {
  const available = store.products.filter(
    product => product.status === "available"
  ).length;

  const sold = store.products.filter(
    product => product.status === "sold"
  ).length;

  if ($("#overviewProductCount")) {
    $("#overviewProductCount").textContent = store.products.length;
  }

  if ($("#overviewSoldCount")) {
    $("#overviewSoldCount").textContent = sold;
  }

  if ($("#activeProductCount")) {
    $("#activeProductCount").textContent = available;
  }

  if ($("#soldProductCount")) {
    $("#soldProductCount").textContent = sold;
  }

  if ($("#offerCount")) {
    $("#offerCount").textContent = store.offers.length;
  }

  if ($("#orderCount")) {
    $("#orderCount").textContent = store.orders.length;
  }
}

/* =========================================================
   8. PRODUCT DETAILS
========================================================= */

function showProductDetail(productId) {
  const product = getProduct(productId);
  const content = $("#productDetailContent");

  if (!product || !content) return;

  const sold = product.status === "sold";

  content.innerHTML = `
    ${productImageMarkup(product)}

    <h2>${escapeHTML(product.name)}</h2>

    <div class="product-specs">
      <span>Level ${escapeHTML(product.level)}</span>
      <span>${escapeHTML(product.rank)}</span>
      <span>${escapeHTML(product.skins)} Skin</span>
      <span>${sold ? "Terjual" : "Tersedia"}</span>
    </div>

    <h3 class="product-price">${formatRupiah(product.price)}</h3>

    <p>${escapeHTML(product.description || "Tidak ada deskripsi.")}</p>

    <div class="divider"></div>

    <button
      class="btn"
      type="button"
      data-action="add-cart"
      data-id="${escapeHTML(product.id)}"
      ${sold ? "disabled" : ""}>
      ${sold ? "Produk Terjual" : "Tambah ke Keranjang"}
    </button>
  `;

  openDialog($("#productDialog"));
}

/* =========================================================
   9. CART
========================================================= */

function addToCart(productId) {
  const product = getProduct(productId);

  if (!product) {
    showToast("Produk tidak ditemukan.");
    return;
  }

  if (product.status !== "available") {
    showToast("Produk ini sudah terjual.");
    return;
  }

  const exists = store.cart.some(
    item => String(item.productId) === String(productId)
  );

  if (exists) {
    showToast("Produk sudah ada di keranjang.");
    return;
  }

  store.cart.push({
    productId: product.id,
    quantity: 1
  });

  saveData();
  renderCart();
  showToast("Produk berhasil ditambahkan.");
}

function removeFromCart(productId) {
  store.cart = store.cart.filter(
    item => String(item.productId) !== String(productId)
  );

  saveData();
  renderCart();
  showToast("Produk dihapus dari keranjang.");
}

function getCartProducts() {
  return store.cart
    .map(item => getProduct(item.productId))
    .filter(Boolean);
}

function renderCart() {
  const items = $("#cartItems");
  const empty = $("#cartEmpty");
  const count = $("#cartCount");
  const totalElement = $("#cartTotal");

  const products = getCartProducts();

  if (count) count.textContent = products.length;

  if (empty) empty.hidden = products.length !== 0;

  if (items) {
    items.innerHTML = products.map(product => `
      <div class="cart-item">
        <div>
          <h3>${escapeHTML(product.name)}</h3>
          <p>${formatRupiah(product.price)}</p>
        </div>

        <button
          class="outline"
          type="button"
          data-action="remove-cart"
          data-id="${escapeHTML(product.id)}">
          Hapus
        </button>
      </div>
    `).join("");
  }

  const total = products.reduce(
    (sum, product) => sum + Number(product.price || 0),
    0
  );

  if (totalElement) {
    totalElement.textContent = formatRupiah(total);
  }

  const checkout = $("#checkoutButton");
  if (checkout) checkout.disabled = products.length === 0;
}

function openCart() {
  renderCart();
  openDialog($("#cartDialog"));
}

/* =========================================================
   10. CHECKOUT AND ORDER CREATION
========================================================= */

function checkout() {
  const products = getCartProducts();

  if (!products.length) {
    showToast("Keranjang masih kosong.");
    return;
  }

  const unavailable = products.some(
    product => product.status !== "available"
  );

  if (unavailable) {
    showToast("Ada produk yang sudah tidak tersedia.");
    return;
  }

  const order = {
    id: createId(),
    products: products.map(product => ({
      productId: product.id,
      name: product.name,
      price: Number(product.price)
    })),
    total: products.reduce(
      (sum, product) => sum + Number(product.price || 0),
      0
    ),
    status: "Menunggu konfirmasi",
    createdAt: Date.now()
  };

  store.orders.push(order);
  store.cart = [];

  saveData();
  renderCart();
  updateOverview();

  closeDialog($("#cartDialog"));

  const message = [
    `Halo ${store.settings.storeName}, saya ingin memesan:`,
    "",
    ...order.products.map((product, index) =>
      `${index + 1}. ${product.name} — ${formatRupiah(product.price)}`
    ),
    "",
    `Total: ${formatRupiah(order.total)}`,
    `Kode pesanan: ${order.id}`,
    "",
    "Mohon informasi langkah pembayaran selanjutnya."
  ].join("\n");

  const contact = String(store.settings.contact || "")
    .replace(/\D/g, "");

  if (contact.length >= 8) {
    const url = `https://wa.me/${contact}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    showToast("Pesanan dibuat. Lanjutkan konfirmasi melalui kontak toko.");
  } else {
    showToast("Pesanan tersimpan. Kontak toko belum diatur.");
    copyText(message);
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast("Informasi pesanan berhasil disalin.");
  } catch {
    showToast("Tidak dapat menyalin otomatis. Silakan salin informasi pesanan.");
  }
}

/* =========================================================
   11. SELL ACCOUNT FORM
========================================================= */

function handleOfferSubmit(event) {
  event.preventDefault();

  const form = event.currentTarget;
  if (!form.reportValidity()) return;

  const formData = new FormData(form);

  const offer = {
    id: createId(),
    seller: String(formData.get("seller") || "").trim(),
    contact: String(formData.get("contact") || "").trim(),
    level: Number(formData.get("level")),
    rank: String(formData.get("rank") || "").trim(),
    skins: Number(formData.get("skins")),
    price: Number(formData.get("price")),
    description: String(formData.get("description") || "").trim(),
    imageNames: formData.getAll("images")
      .filter(file => file && file.name)
      .map(file => file.name),
    status: "Menunggu pemeriksaan",
    createdAt: Date.now()
  };

  if (
    !offer.seller ||
    !offer.contact ||
    !offer.rank ||
    offer.level < 1 ||
    offer.skins < 0 ||
    offer.price < 1
  ) {
    showToast("Periksa kembali data penawaran.");
    return;
  }

  store.offers.push(offer);
  saveData();

  form.reset();

  const feedback = $("#offerFeedback");
  if (feedback) {
    feedback.textContent = "Penawaran berhasil dikirim untuk diperiksa.";
  }

  updateOverview();
  showToast("Penawaran berhasil dikirim.");
}

/* =========================================================
   12. ADMIN ACCESS
========================================================= */

/*
  SECURITY:
  Login admin harus memakai backend autentikasi.

  Integrasi yang diharapkan:
  window.RIZZSTORE_AUTH = {
    signIn: async ({ username, password }) => {
      // Hubungkan ke Supabase Auth / backend.
      // Kembalikan { user: ..., authorized: true }
    },
    signOut: async () => {},
    isAuthorized: async () => true
  };

  Jangan memasukkan password asli ke file ini.
*/

let adminAuthenticated = false;

function addAdminEntry() {
  const footer = $("footer");
  if (!footer || $("#rizzAdminEntry")) return;

  const entry = document.createElement("button");
  entry.id = "rizzAdminEntry";
  entry.type = "button";
  entry.className = "outline";
  entry.textContent = "Admin";
  entry.style.marginTop = "20px";
  entry.addEventListener("click", openAdmin);

  footer.appendChild(entry);
}

async function openAdmin() {
  openDialog($("#adminDialog"));

  const auth = window.RIZZSTORE_AUTH;

  if (
    auth &&
    typeof auth.isAuthorized === "function"
  ) {
    try {
      adminAuthenticated = Boolean(await auth.isAuthorized());
    } catch (error) {
      console.error("Pemeriksaan admin gagal:", error);
      adminAuthenticated = false;
    }
  } else {
    adminAuthenticated = false;
  }

  updateAdminVisibility();

  if (adminAuthenticated) {
    renderAdmin();
  }
}

function updateAdminVisibility() {
  const login = $("#adminLoginContent");
  const panel = $("#adminPanel");

  if (login) login.hidden = adminAuthenticated;
  if (panel) panel.hidden = !adminAuthenticated;
}

async function handleAdminLogin(event) {
  event.preventDefault();

  const form = event.currentTarget;
  if (!form.reportValidity()) return;

  const username = $("#adminUsername")?.value.trim() || "";
  const password = $("#adminPassword")?.value || "";
  const auth = window.RIZZSTORE_AUTH;
  const feedback = $("#adminFeedback");

  if (!auth || typeof auth.signIn !== "function") {
    if (feedback) {
      feedback.textContent =
        "Login belum aktif. Hubungkan Supabase Auth atau backend terlebih dahulu.";
    }

    showToast("Autentikasi admin belum dikonfigurasi.");
    return;
  }

  try {
    const result = await auth.signIn({ username, password });

    adminAuthenticated = Boolean(
      result && result.authorized === true
    );

    if (!adminAuthenticated) {
      throw new Error("Akun tidak memiliki izin admin.");
    }

    updateAdminVisibility();
    renderAdmin();
    showToast("Login admin berhasil.");
  } catch (error) {
    adminAuthenticated = false;

    if (feedback) {
      feedback.textContent = error.message || "Login gagal.";
    }

    updateAdminVisibility();
  } finally {
    if ($("#adminPassword")) {
      $("#adminPassword").value = "";
    }
  }
}

async function adminLogout() {
  try {
    const auth = window.RIZZSTORE_AUTH;

    if (auth && typeof auth.signOut === "function") {
      await a
