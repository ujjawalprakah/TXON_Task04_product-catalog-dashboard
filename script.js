
const FALLBACK_IMG = "https://placehold.co/600x400?text=No+Image";
const CART_STORAGE_KEY = "shopEaseCartIds";

let allProducts = [];
let activeModalProductId = null;
let cartIds = loadCartFromStorage();

const state = {
  searchQuery: "",
  selectedCategory: "All",
  sortOrder: "default",
};

const searchInputEl = document.getElementById("search-input");
const sortSelectEl = document.getElementById("sort-select");
const resetBtnEl = document.getElementById("reset-btn");
const categoryBarEl = document.getElementById("category-buttons");
const productGridEl = document.getElementById("product-grid");
const itemCountEl = document.getElementById("item-count");
const cartBadgeEl = document.getElementById("cart-badge");

const modalEl = document.getElementById("product-modal");
const closeModalBtn = document.getElementById("close-modal-btn");
const modalImgEl = document.getElementById("modal-img");
const modalCategoryEl = document.getElementById("modal-category");
const modalTitleEl = document.getElementById("modal-title");
const modalRatingEl = document.getElementById("modal-rating");
const modalPriceEl = document.getElementById("modal-price");
const modalDescEl = document.getElementById("modal-desc");
const modalActionBtn = document.getElementById("modal-action-btn");

function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCartToStorage() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartIds));
  } catch {
    // Ignore storage write errors
  }
}

function updateCartBadge() {
  if (cartBadgeEl) {
    cartBadgeEl.textContent = `Cart (${cartIds.length})`;
  }
}

function updateModalActionButton(productId) {
  const isInCart = cartIds.includes(Number(productId));
  modalActionBtn.textContent = isInCart ? "Added to Cart ✓" : "Add to Cart";
}

async function loadProducts() {
  try {
    const response = await fetch("products.json");
    if (!response.ok) {
      throw new Error("Unable to load products.json");
    }
    allProducts = await response.json();
    renderCategoryButtons();
    renderProducts();
    updateCartBadge();
  } catch (error) {
    productGridEl.innerHTML = `<p class="empty-state">Unable to load products.json. Please run this app on a local server (like VS Code Live Server).</p>`;
    itemCountEl.textContent = "Showing 0 products";
    updateCartBadge();
  }
}

function renderCategoryButtons() {
  const categories = ["All", ...new Set(allProducts.map((item) => item.category))];

  categoryBarEl.innerHTML = categories
    .map(
      (category) => `
      <button
        type="button"
        class="cat-btn ${category === state.selectedCategory ? "active" : ""}"
        data-category="${category}"
      >
        ${category}
      </button>
    `
    )
    .join("");
}

function getProcessedProducts() {
  const filtered = allProducts.filter((product) => {
    const matchesCategory =
      state.selectedCategory === "All" || product.category === state.selectedCategory;
    const matchesSearch = product.name
      .toLowerCase()
      .includes(state.searchQuery.trim().toLowerCase());
    return matchesCategory && matchesSearch;
  });

  if (state.sortOrder === "low-high") {
    return [...filtered].sort((a, b) => a.price - b.price);
  }
  if (state.sortOrder === "high-low") {
    return [...filtered].sort((a, b) => b.price - a.price);
  }
  return filtered;
}

function renderProducts() {
  const items = getProcessedProducts();
  itemCountEl.textContent = `Showing ${items.length} product${items.length === 1 ? "" : "s"}`;

  if (items.length === 0) {
    productGridEl.innerHTML = `<p class="empty-state">No matching products found. Try clearing your search or filter.</p>`;
    return;
  }

  productGridEl.innerHTML = items
    .map(
      (product) => `
      <article class="product-card">
        <img
          src="${product.image}"
          alt="${product.name}"
          loading="lazy"
          onerror="this.onerror=null;this.src='${FALLBACK_IMG}';"
        />
        <div class="card-content">
          <span class="badge">${product.category}</span>
          <h3>${product.name}</h3>
          <div class="price-row">
            <span class="price">₹${product.price.toLocaleString("en-IN")}</span>
            <span class="rating">★ ${product.rating}</span>
          </div>
          <button type="button" class="details-btn" data-id="${product.id}">
            View Details
          </button>
        </div>
      </article>
    `
    )
    .join("");
}

function openProductModal(productId) {
  const numericId = Number(productId);
  const selected = allProducts.find((item) => item.id === numericId);
  if (!selected) return;

  activeModalProductId = numericId;
  modalImgEl.onerror = () => {
    modalImgEl.onerror = null;
    modalImgEl.src = FALLBACK_IMG;
  };
  modalImgEl.src = selected.image;
  modalImgEl.alt = selected.name;
  modalCategoryEl.textContent = selected.category;
  modalTitleEl.textContent = selected.name;
  modalRatingEl.textContent = `Rating: ★ ${selected.rating} / 5`;
  modalPriceEl.textContent = `₹${selected.price.toLocaleString("en-IN")}`;
  modalDescEl.textContent = selected.description;
  updateModalActionButton(numericId);

  modalEl.classList.remove("hidden");
}

function closeProductModal() {
  activeModalProductId = null;
  modalEl.classList.add("hidden");
}

function resetFilters() {
  state.searchQuery = "";
  state.selectedCategory = "All";
  state.sortOrder = "default";
  searchInputEl.value = "";
  sortSelectEl.value = "default";
  renderCategoryButtons();
  renderProducts();
}

searchInputEl.addEventListener("input", (event) => {
  state.searchQuery = event.target.value;
  renderProducts();
});

sortSelectEl.addEventListener("change", (event) => {
  state.sortOrder = event.target.value;
  renderProducts();
});

resetBtnEl.addEventListener("click", resetFilters);

categoryBarEl.addEventListener("click", (event) => {
  const btn = event.target.closest(".cat-btn");
  if (!btn) return;
  state.selectedCategory = btn.dataset.category;
  renderCategoryButtons();
  renderProducts();
});

productGridEl.addEventListener("click", (event) => {
  const btn = event.target.closest(".details-btn");
  if (!btn) return;
  openProductModal(btn.dataset.id);
});

modalActionBtn.addEventListener("click", () => {
  if (activeModalProductId === null) return;
  if (!cartIds.includes(activeModalProductId)) {
    cartIds.push(activeModalProductId);
    saveCartToStorage();
    updateCartBadge();
  }
  updateModalActionButton(activeModalProductId);
});

closeModalBtn.addEventListener("click", closeProductModal);

modalEl.addEventListener("click", (event) => {
  if (event.target === modalEl) {
    closeProductModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modalEl.classList.contains("hidden")) {
    closeProductModal();
  }
});

loadProducts();