// database setup

let db;

const request = indexedDB.open("offline_pos_db", 2);

request.onupgradeneeded = function (event) {
  db = event.target.result;

  if (!db.objectStoreNames.contains("products")) {
    db.createObjectStore("products", {
      keyPath: "id",
      autoIncrement: true,
    });
  }

  if (!db.objectStoreNames.contains("purchases")) {
    db.createObjectStore("purchases", {
      keyPath: "id",
      autoIncrement: true,
    });
  }
};

request.onsuccess = function (event) {
  db = event.target.result;
  loadProducts();
  loadPurchases();
};

request.onerror = function () {
  console.log("Database error");
};

// sidebar

// Buttons
const productBtn = document.querySelector(".nav-product");
const purchaseBtn = document.querySelector(".nav-purchase");
const saleBtn = document.querySelector(".nav-sale");

// Sections
const productList = document.querySelector("#product-list");
const purchaseList = document.querySelector("#purchase-list");
const newSale = document.querySelector("#new-sale");

function hideAllSections() {
  productList.style.display = "none";
  purchaseList.style.display = "none";
  newSale.style.display = "none";
  paymentPage.style.display = "none";
}

function removeActive() {
  productBtn.classList.remove("active");
  purchaseBtn.classList.remove("active");
  saleBtn.classList.remove("active");
}

productBtn.addEventListener("click", () => {
  hideAllSections();
  productList.style.display = "block";

  removeActive();
  productBtn.classList.add("active");
});

purchaseBtn.addEventListener("click", () => {
  hideAllSections();
  purchaseList.style.display = "block";

  removeActive();
  purchaseBtn.classList.add("active");
});

saleBtn.addEventListener("click", () => {
  hideAllSections();
  newSale.style.display = "block";

  removeActive();
  saleBtn.classList.add("active");

  if (typeof loadProductsForSale === "function") {
    loadProductsForSale();
  }
});

// model section

const addBtn = document.querySelector(".add-btn");
const modal = document.querySelector("#add-product-modal");
const closeBtn = document.querySelector(".close-modal");
const cancelBtn = document.querySelector(".cancel-btn");

if (addBtn) {
  addBtn.addEventListener("click", () => {
    modal.style.display = "flex";
  });
}

if (closeBtn) {
  closeBtn.addEventListener("click", () => {
    modal.style.display = "none";
  });
}

if (cancelBtn) {
  cancelBtn.addEventListener("click", () => {
    modal.style.display = "none";
  });
}

window.addEventListener("click", (e) => {
  if (e.target === modal) {
    modal.style.display = "none";
  }
});

// add product

document.querySelector(".save-btn").onclick = function () {
  if (!db) {
    alert("Database not ready");
    return;
  }

  const name = document.getElementById("product-name").value.trim();
  const description = document.getElementById("product-description").value;
  const price = document.getElementById("product-price").value;
  const stock = document.getElementById("product-stock").value;

  if (!name || !price || !stock) {
    alert("Fill required fields");
    return;
  }

  const tx = db.transaction("products", "readwrite");
  const store = tx.objectStore("products");

  store.add({
    name: name,
    description: description,
    price: Number(price),
    stock: Number(stock),
  });

  tx.oncomplete = function () {
    modal.style.display = "none";
    clearForm();
    loadProducts();
  };
};

// load product table

function loadProducts() {
  const tbody = document.querySelector("tbody");
  tbody.innerHTML = "";

  const tx = db.transaction("products", "readonly");
  const store = tx.objectStore("products");

  let hasData = false;

  store.openCursor().onsuccess = function (event) {
    const cursor = event.target.result;

    if (cursor) {
      hasData = true;
      const p = cursor.value;

      tbody.innerHTML += `
        <tr>
          <td>${cursor.key}</td>
          <td>${p.name}</td>
          <td>${p.description}</td>
          <td>${p.price}</td>
          <td>${p.stock}</td>
          <td>-</td>
        </tr>
      `;

      cursor.continue();
    } else if (!hasData) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6">No products yet</td>
        </tr>
      `;
    }
  };
}

function clearForm() {
  document.getElementById("product-name").value = "";
  document.getElementById("product-description").value = "";
  document.getElementById("product-price").value = "";
  document.getElementById("product-stock").value = "";
}

// load product for sale

function loadProductsForSale() {
  const select = document.getElementById("sale-product-select");
  select.innerHTML = `<option value="">Choose a product...</option>`;

  const tx = db.transaction("products", "readonly");
  const store = tx.objectStore("products");

  store.openCursor().onsuccess = function (event) {
    const cursor = event.target.result;

    if (cursor) {
      const p = cursor.value;

      const option = document.createElement("option");
      option.value = cursor.key;
      option.textContent = `${p.name} (Stock: ${p.stock})`;
      option.dataset.price = p.price;
      option.dataset.stock = p.stock;

      select.appendChild(option);

      cursor.continue();
    }
  };
}

// new sale

const saleSelect = document.getElementById("sale-product-select");
const salePriceInput = document.getElementById("sale-product-price");
const quantityInput = document.getElementById("sale-quantity");
const addToCartBtn = document.querySelector(".add-cart-btn");

const cartItems = document.getElementById("cart-items");
const emptyCart = document.getElementById("empty-cart");
const summaryFooter = document.getElementById("summary-footer");
const grandTotalEl = document.getElementById("grand-total");

let cart = [];

saleSelect.onchange = function () {
  const selected = saleSelect.options[saleSelect.selectedIndex];

  if (!saleSelect.value) {
    salePriceInput.value = "";
    return;
  }

  salePriceInput.value = selected.dataset.price + " BDT";
};

addToCartBtn.onclick = function () {
  if (!saleSelect.value) {
    alert("Select product first");
    return;
  }

  const selected = saleSelect.options[saleSelect.selectedIndex];

  const name = selected.textContent;
  const price = Number(selected.dataset.price);
  const stock = Number(selected.dataset.stock);
  const qty = Number(quantityInput.value);

  if (qty <= 0) {
    alert("Enter valid quantity");
    return;
  }

  if (qty > stock) {
    alert("Stock not enough");
    return;
  }

const productId = Number(saleSelect.value);

cart.push({
  id: productId,
  name,
  price,
  qty,
  total: price * qty,
});
  renderCart();
};

function renderCart() {
  cartItems.innerHTML = "";

  if (cart.length === 0) {
    emptyCart.style.display = "block";
    summaryFooter.style.display = "none";
    return;
  }

  emptyCart.style.display = "none";
  summaryFooter.style.display = "block";

  let total = 0;

  cart.forEach((item) => {
    total += item.total;

    cartItems.innerHTML += `
      <div class="cart-row">
        <span>${item.name}</span>
        <span>${item.price}</span>
        <span>${item.qty}</span>
        <span>${item.total}</span>
      </div>
    `;
  });

  grandTotalEl.textContent = total;
}

// go to payment
const paymentBtn = document.getElementById("payment-btn");
const paymentPage = document.getElementById("payment-page");
const paymentItems = document.getElementById("payment-items");
const paymentTotal = document.getElementById("payment-total");

paymentBtn.addEventListener("click", function () {
  if (cart.length === 0) {
    alert("Cart is empty");
    return;
  }

  hideAllSections();
  paymentPage.style.display = "block";

  paymentItems.innerHTML = "";

  let total = 0;

  cart.forEach((item) => {
    total += item.total;

    paymentItems.innerHTML += `
      <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
        <span>${item.name}</span>
        <span>${item.qty} × ${item.price}</span>
        <span>${item.total}</span>
      </div>
    `;
  });

  paymentTotal.textContent = total;
});

// comfirm payment

const confirmPaymentBtn = document.getElementById("confirm-payment-btn");

confirmPaymentBtn.addEventListener("click", function () {
  const customerName = document.getElementById("customer-name").value.trim();
  const paymentMethod = document.getElementById("payment-method").value;

  if (!customerName) {
    alert("Enter customer name");
    return;
  }

  if (cart.length === 0) {
    alert("Cart empty");
    return;
  }

  let total = 0;
  cart.forEach((item) => (total += item.total));

  // STOCK UPDATE
  const productTx = db.transaction("products", "readwrite");
  const productStore = productTx.objectStore("products");

  cart.forEach((item) => {
    const req = productStore.get(item.id);

    req.onsuccess = function () {
      const product = req.result;

      if (product) {
        product.stock = product.stock - item.qty;
        productStore.put(product);
      }
    };
  });

  // SAVE PURCHASE
  const tx = db.transaction("purchases", "readwrite");
  const store = tx.objectStore("purchases");

  store.add({
    customer: customerName,
    items: cart,
    total: total,
    method: paymentMethod,
    date: new Date().toLocaleString(),
  });

  tx.oncomplete = function () {
    alert("Payment Successful!");

    cart = [];
    renderCart();

    paymentPage.style.display = "none";

    productList.style.display = "none";
    newSale.style.display = "none";
    purchaseList.style.display = "block";

    loadPurchases();
    loadProducts();
    loadProductsForSale();
  };
});

function loadPurchases() {
  const container = document.getElementById("purchase-container");
  container.innerHTML = "";

  const tx = db.transaction("purchases", "readonly");
  const store = tx.objectStore("purchases");

  store.openCursor(null, "prev").onsuccess = function (event) {
    const cursor = event.target.result;

    if (cursor) {
      const data = cursor.value;

      let itemsHTML = "";

      data.items.forEach((item) => {
        itemsHTML += `
          <div class="purchase-row">
            <span>${item.name}</span>
            <span>${item.qty} × ${item.price}</span>
            <span>${item.total} BDT</span>
          </div>
        `;
      });

      const card = document.createElement("div");
      card.classList.add("purchase-card");

      card.innerHTML = `
        <div class="purchase-header">
          <h4>Customer: ${data.customer}</h4>
          <div class="purchase-date">${data.date}</div>
        </div>

        <div class="purchase-items">
          ${itemsHTML}
        </div>

        <div class="purchase-total">
          Total: ${data.total} BDT
        </div>
      `;

      container.appendChild(card);

      cursor.continue();
    } else {
      if (container.innerHTML === "") {
        container.innerHTML = `
          <div style="text-align:center; padding:40px; color:#888;">
            No purchase history yet
          </div>
        `;
      }
    }
  };
}

// dark mode system

const themeBtn = document.querySelector(".theme-btn");

// Load saved theme
if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
  themeBtn.innerHTML = '<i class="fa-regular fa-sun"></i> Light';
}

themeBtn.addEventListener("click", function () {
  document.body.classList.toggle("dark");

  if (document.body.classList.contains("dark")) {
    localStorage.setItem("theme", "dark");
    themeBtn.innerHTML = '<i class="fa-regular fa-sun"></i> Light';
  } else {
    localStorage.setItem("theme", "light");
    themeBtn.innerHTML = '<i class="fa-regular fa-moon"></i> Dark';
  }
});
