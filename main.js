// ====== UTILITAS UMUM ======
function showToast(message) {
  let el = document.querySelector(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("toast--show");
  setTimeout(() => el.classList.remove("toast--show"), 2500);
}

function loadProfileIntoGreeting() {
  const raw = localStorage.getItem("vh_profile");
  const data = raw ? JSON.parse(raw) : null;
  const nameSpan = document.getElementById("greeting-name");
  if (nameSpan) {
    nameSpan.textContent = data?.name || "Guest";
  }
}

// ====== MOBILE SIDEBAR TOGGLE ======
(function () {
  const sidebar = document.querySelector(".sidebar");
  const toggleBtn = document.querySelector(".menu-toggle");
  if (!sidebar || !toggleBtn) return;

  toggleBtn.addEventListener("click", () => {
    sidebar.classList.toggle("collapsed");
  });
})();

// ====== NAV ACTIVE STATE (berdasarkan file) ======
(function () {
  const path = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-link").forEach((link) => {
    const href = link.getAttribute("href");
    if (!href) return;
    if (path === href || (path === "" && href === "index.html")) {
      link.classList.add("active");
    }
  });
})();

// ====== HOMEPAGE: CTA KE CHOOSE ROOM ======
(function () {
  const cta = document.getElementById("cta-choose-room");
  if (!cta) return;
  cta.addEventListener("click", () => {
    window.location.href = "choose-room.html";
  });
})();

// ====== CHOOSE ROOM: pilih kamar & simpan ke localStorage ======
(function () {
  const buttons = document.querySelectorAll(".btn-book-room");
  if (!buttons.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const room = {
        name: btn.dataset.roomName,
        price: Number(btn.dataset.roomPrice || "0"),
        description: btn.dataset.roomDesc || "",
      };
      localStorage.setItem("vh_selected_room", JSON.stringify(room));
      showToast(`Room "${room.name}" selected`);
      setTimeout(() => (window.location.href = "payment.html"), 600);
    });
  });
})();

// ====== PAYMENT PAGE ======
(function () {
  const paymentPage = document.getElementById("payment-page");
  if (!paymentPage) return;

  const selectedRoomRaw = localStorage.getItem("vh_selected_room");
  const selectedRoom = selectedRoomRaw ? JSON.parse(selectedRoomRaw) : null;

  const roomNameEl = document.getElementById("summary-room-name");
  const roomPriceEl = document.getElementById("summary-room-price");
  const totalNightsEl = document.getElementById("summary-nights");
  const totalPriceEl = document.getElementById("summary-total");

  const checkInInput = document.getElementById("checkin-date");
  const checkOutInput = document.getElementById("checkout-date");
  const confirmBtn = document.getElementById("btn-confirm-booking");
  const cancelBtn = document.getElementById("btn-cancel-booking");
  const paymentOptions = document.querySelectorAll(
    ".payment-options input[type=radio]"
  );

  function updateSummary() {
    if (!roomNameEl || !selectedRoom) return;
    roomNameEl.textContent = selectedRoom.name;
    roomPriceEl.textContent = `$${selectedRoom.price.toFixed(2)} / night`;

    const checkInVal = checkInInput.value;
    const checkOutVal = checkOutInput.value;
    if (!checkInVal || !checkOutVal) {
      totalNightsEl.textContent = "-";
      totalPriceEl.textContent = "-";
      return;
    }

    const start = new Date(checkInVal);
    const end = new Date(checkOutVal);
    const diff = end - start;
    const nights = diff / (1000 * 60 * 60 * 24);

    if (isNaN(nights) || nights <= 0) {
      totalNightsEl.textContent = "0";
      totalPriceEl.textContent = "-";
      return;
    }

    totalNightsEl.textContent = nights.toString();
    const totalPrice = nights * selectedRoom.price;
    totalPriceEl.textContent = `$${totalPrice.toFixed(2)}`;
  }

  if (selectedRoom && roomNameEl) {
    updateSummary();
  } else if (roomNameEl) {
    roomNameEl.textContent = "No room selected";
    roomPriceEl.textContent = "-";
  }

  // event date change
  [checkInInput, checkOutInput].forEach((input) => {
    if (!input) return;
    input.addEventListener("change", updateSummary);
  });

  // highlight payment method card
  document.querySelectorAll(".payment-option").forEach((card) =>
    card.addEventListener("click", () => {
      const radio = card.querySelector('input[type="radio"]');
      if (!radio) return;
      radio.checked = true;
      document
        .querySelectorAll(".payment-option")
        .forEach((c) => c.classList.remove("payment-option--active"));
      card.classList.add("payment-option--active");
    })
  );

  cancelBtn?.addEventListener("click", () => {
    window.location.href = "choose-room.html";
  });

  confirmBtn?.addEventListener("click", (e) => {
    e.preventDefault();

    if (!selectedRoom) {
      showToast("Please choose a room first.");
      return;
    }

    const checkInVal = checkInInput.value;
    const checkOutVal = checkOutInput.value;
    if (!checkInVal || !checkOutVal) {
      showToast("Please fill in check-in and check-out dates.");
      return;
    }

    const start = new Date(checkInVal);
    const end = new Date(checkOutVal);
    const diff = end - start;
    const nights = diff / (1000 * 60 * 60 * 24);

    if (isNaN(nights) || nights <= 0) {
      showToast("Check-out date must be after check-in date.");
      return;
    }

    let method = null;
    paymentOptions.forEach((r) => {
      if (r.checked) method = r.value;
    });

    if (!method) {
      showToast("Please select a payment method.");
      return;
    }

    const totalPrice = nights * selectedRoom.price;

    const booking = {
      id: Date.now(),
      roomName: selectedRoom.name,
      pricePerNight: selectedRoom.price,
      nights,
      totalPrice,
      checkIn: checkInVal,
      checkOut: checkOutVal,
      method,
      createdAt: new Date().toISOString(),
    };

    const existingRaw = localStorage.getItem("vh_bookings");
    const existing = existingRaw ? JSON.parse(existingRaw) : [];
    existing.push(booking);
    localStorage.setItem("vh_bookings", JSON.stringify(existing));

    showToast("Booking confirmed!");
    setTimeout(() => (window.location.href = "booking-history.html"), 800);
  });
})();

// ====== BOOKING HISTORY PAGE ======
(function () {
  const historyPage = document.getElementById("booking-history-page");
  if (!historyPage) return;

  const tableBody = document.querySelector("#booking-table-body");
  const emptyState = document.querySelector("#booking-empty-state");
  const clearBtn = document.getElementById("btn-clear-history");

  function render() {
    const raw = localStorage.getItem("vh_bookings");
    const bookings = raw ? JSON.parse(raw) : [];

    if (!bookings.length) {
      if (emptyState) emptyState.style.display = "block";
      if (tableBody) tableBody.innerHTML = "";
      return;
    }

    if (emptyState) emptyState.style.display = "none";
    if (!tableBody) return;

    tableBody.innerHTML = "";
    bookings
      .slice()
      .reverse()
      .forEach((booking, index) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${index + 1}</td>
          <td>${booking.roomName}</td>
          <td>${booking.checkIn}</td>
          <td>${booking.checkOut}</td>
          <td>${booking.nights}</td>
          <td>$${booking.pricePerNight.toFixed(2)}</td>
          <td>$${booking.totalPrice.toFixed(2)}</td>
          <td>${booking.method}</td>
        `;
        tableBody.appendChild(tr);
      });
  }

  clearBtn?.addEventListener("click", () => {
    if (!confirm("Delete all booking history?")) return;
    localStorage.removeItem("vh_bookings");
    render();
    showToast("Booking history cleared.");
  });

  render();
})();

// ====== PROFILE PAGE ======
(function () {
  const profilePage = document.getElementById("profile-page");
  if (!profilePage) {
    // masih bisa update greeting dari profile yang tersimpan
    loadProfileIntoGreeting();
    return;
  }

  const form = document.getElementById("profile-form");
  const nameInput = document.getElementById("profile-name");
  const emailInput = document.getElementById("profile-email");
  const phoneInput = document.getElementById("profile-phone");
  const cityInput = document.getElementById("profile-city");

  const summaryName = document.getElementById("summary-name");
  const summaryEmail = document.getElementById("summary-email");
  const summaryPhone = document.getElementById("summary-phone");
  const summaryCity = document.getElementById("summary-city");

  function updateSummaryFromProfile(data) {
    if (summaryName) summaryName.textContent = data.name || "-";
    if (summaryEmail) summaryEmail.textContent = data.email || "-";
    if (summaryPhone) summaryPhone.textContent = data.phone || "-";
    if (summaryCity) summaryCity.textContent = data.city || "-";
  }

  // muat dari localStorage
  const raw = localStorage.getItem("vh_profile");
  const profile = raw ? JSON.parse(raw) : {};
  if (nameInput) nameInput.value = profile.name || "";
  if (emailInput) emailInput.value = profile.email || "";
  if (phoneInput) phoneInput.value = profile.phone || "";
  if (cityInput) cityInput.value = profile.city || "";
  updateSummaryFromProfile(profile);
  loadProfileIntoGreeting();

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = {
      name: nameInput.value.trim(),
      email: emailInput.value.trim(),
      phone: phoneInput.value.trim(),
      city: cityInput.value.trim(),
    };
    localStorage.setItem("vh_profile", JSON.stringify(data));
    updateSummaryFromProfile(data);
    loadProfileIntoGreeting();
    showToast("Profile saved.");
  });
})();

// Panggil greeting untuk halaman selain profile
document.addEventListener("DOMContentLoaded", loadProfileIntoGreeting);
