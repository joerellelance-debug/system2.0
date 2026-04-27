// Shared front-end logic for the Chill'n Shakers prototype.

const STORAGE_KEYS = {
  users: "cs_users",
  inquiries: "cs_inquiries",
  reservations: "cs_reservations",
  currentUser: "cs_current_user"
};

const ADMIN_CREDENTIALS = {
  username: "admin",
  password: "admin123"
};

function getData(key) {
  const rawValue = localStorage.getItem(key);
  return rawValue ? JSON.parse(rawValue) : [];
}

function setData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getCurrentUser() {
  const rawUser = localStorage.getItem(STORAGE_KEYS.currentUser);
  return rawUser ? JSON.parse(rawUser) : null;
}

function setCurrentUser(user) {
  localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(user));
}

function showMessage(targetId, message, type) {
  const box = document.getElementById(targetId);

  if (!box) {
    return;
  }

  box.textContent = message;
  box.className = `message-box ${type}`;
}

function redirectTo(page) {
  window.location.href = page;
}

function requireCustomer() {
  const currentUser = getCurrentUser();

  if (!currentUser || currentUser.role !== "customer") {
    redirectTo("login.html");
  }

  return currentUser;
}

function requireAdmin() {
  const currentUser = getCurrentUser();

  if (!currentUser || currentUser.role !== "admin") {
    redirectTo("login.html");
  }

  return currentUser;
}

function updateWelcomeName() {
  const welcomeTarget = document.getElementById("welcomeName");

  if (!welcomeTarget) {
    return;
  }

  const currentUser = requireCustomer();
  welcomeTarget.textContent = currentUser.fullName;
}

function updateServicePackageTrigger() {
  const trigger = document.querySelector(".multi-select-trigger");
  const selectedOptions = document.querySelectorAll('input[name="servicePackage"]:checked');

  if (!trigger) {
    return;
  }

  if (!selectedOptions.length) {
    trigger.textContent = "Select one or more services";
    return;
  }

  trigger.textContent = Array.from(selectedOptions)
    .map((option) => option.value)
    .join(", ");
}

function setupMultiSelect() {
  const multiSelect = document.querySelector("[data-multi-select]");

  if (!multiSelect) {
    return;
  }

  const trigger = multiSelect.querySelector(".multi-select-trigger");
  const checkboxes = multiSelect.querySelectorAll('input[name="servicePackage"]');

  trigger.addEventListener("click", () => {
    const isOpen = multiSelect.classList.toggle("open");
    trigger.setAttribute("aria-expanded", String(isOpen));
  });

  checkboxes.forEach((checkbox) => {
    checkbox.addEventListener("change", updateServicePackageTrigger);
  });

  document.addEventListener("click", (event) => {
    if (!multiSelect.contains(event.target)) {
      multiSelect.classList.remove("open");
      trigger.setAttribute("aria-expanded", "false");
    }
  });

  updateServicePackageTrigger();
}

function registerUser(event) {
  event.preventDefault();

  const form = event.target;
  const users = getData(STORAGE_KEYS.users);
  const formData = new FormData(form);

  const user = {
    fullName: formData.get("fullName").trim(),
    email: formData.get("email").trim(),
    contactNumber: formData.get("contactNumber").trim(),
    address: formData.get("address").trim(),
    username: formData.get("username").trim(),
    password: formData.get("password"),
    role: "customer"
  };

  const usernameExists = users.some((item) => item.username === user.username);

  if (usernameExists || user.username === ADMIN_CREDENTIALS.username) {
    showMessage("registerMessage", "Username already exists. Please choose another one.", "error");
    return;
  }

  users.push(user);
  setData(STORAGE_KEYS.users, users);

  form.reset();
  showMessage("registerMessage", "Registration successful. You may now log in.", "success");
}

function loginUser(event) {
  event.preventDefault();

  const formData = new FormData(event.target);
  const username = formData.get("username").trim();
  const password = formData.get("password");
  const users = getData(STORAGE_KEYS.users);

  // Admin credentials are hard-coded for the prototype.
  if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
    setCurrentUser({
      fullName: "System Administrator",
      username: ADMIN_CREDENTIALS.username,
      role: "admin"
    });
    redirectTo("admin.html");
    return;
  }

  const matchedUser = users.find(
    (user) => user.username === username && user.password === password
  );

  if (!matchedUser) {
    showMessage("loginMessage", "Invalid username or password. Please try again.", "error");
    return;
  }

  setCurrentUser(matchedUser);
  redirectTo("dashboard.html");
}

function saveInquiry(event) {
  event.preventDefault();

  const currentUser = requireCustomer();
  const inquiries = getData(STORAGE_KEYS.inquiries);
  const form = event.target;
  const formData = new FormData(form);

  inquiries.push({
    customerName: currentUser.fullName,
    username: currentUser.username,
    subject: formData.get("subject").trim(),
    message: formData.get("message").trim(),
    preferredContact: formData.get("preferredContact"),
    submittedAt: new Date().toLocaleString()
  });

  setData(STORAGE_KEYS.inquiries, inquiries);
  form.reset();
  showMessage("inquiryMessage", "Inquiry submitted successfully.", "success");
}

function saveReservation(event) {
  event.preventDefault();

  const currentUser = requireCustomer();
  const reservations = getData(STORAGE_KEYS.reservations);
  const form = event.target;
  const formData = new FormData(form);
  const selectedPackages = formData.getAll("servicePackage");

  if (!selectedPackages.length) {
    showMessage("reservationMessage", "Please select at least one service or package.", "error");
    return;
  }

  reservations.push({
    customerName: currentUser.fullName,
    username: currentUser.username,
    eventName: formData.get("eventName").trim(),
    eventType: formData.get("eventType").trim(),
    date: formData.get("date"),
    time: formData.get("time"),
    venue: formData.get("venue").trim(),
    guests: formData.get("guests"),
    servicePackage: selectedPackages,
    notes: formData.get("notes").trim(),
    submittedAt: new Date().toLocaleString()
  });

  setData(STORAGE_KEYS.reservations, reservations);
  form.reset();
  updateServicePackageTrigger();
  showMessage("reservationMessage", "Reservation request submitted successfully.", "success");
}

function logoutUser() {
  localStorage.removeItem(STORAGE_KEYS.currentUser);
  redirectTo("index.html");
}

function deleteInquiry(index) {
  requireAdmin();

  const inquiries = getData(STORAGE_KEYS.inquiries);
  inquiries.splice(index, 1);
  setData(STORAGE_KEYS.inquiries, inquiries);
  showMessage("adminMessage", "Inquiry deleted successfully.", "success");
  renderAdminData();
}

function deleteReservation(index) {
  requireAdmin();

  const reservations = getData(STORAGE_KEYS.reservations);
  reservations.splice(index, 1);
  setData(STORAGE_KEYS.reservations, reservations);
  showMessage("adminMessage", "Reservation deleted successfully.", "success");
  renderAdminData();
}

function renderTableRows(targetId, rows, emptyMessage) {
  const target = document.getElementById(targetId);

  if (!target) {
    return;
  }

  if (!rows.length) {
    target.innerHTML = `<tr><td colspan="20" class="empty-state">${emptyMessage}</td></tr>`;
    return;
  }

  target.innerHTML = rows.join("");
}

function renderAdminData() {
  const usersTable = document.getElementById("usersTableBody");
  const inquiriesTable = document.getElementById("inquiriesTableBody");
  const reservationsTable = document.getElementById("reservationsTableBody");

  if (!usersTable || !inquiriesTable || !reservationsTable) {
    return;
  }

  requireAdmin();

  const users = getData(STORAGE_KEYS.users);
  const inquiries = getData(STORAGE_KEYS.inquiries);
  const reservations = getData(STORAGE_KEYS.reservations);

  const totalUsers = document.getElementById("totalUsers");
  const totalInquiries = document.getElementById("totalInquiries");
  const totalReservations = document.getElementById("totalReservations");

  if (totalUsers) {
    totalUsers.textContent = users.length;
  }

  if (totalInquiries) {
    totalInquiries.textContent = inquiries.length;
  }

  if (totalReservations) {
    totalReservations.textContent = reservations.length;
  }

  const userRows = users.map(
    (user) => `
      <tr>
        <td>${user.fullName}</td>
        <td>${user.email}</td>
        <td>${user.contactNumber}</td>
        <td>${user.address}</td>
        <td>${user.username}</td>
      </tr>
    `
  );

  const inquiryRows = inquiries.map(
    (inquiry, index) => `
      <tr>
        <td>${inquiry.customerName}</td>
        <td>${inquiry.subject}</td>
        <td>${inquiry.message}</td>
        <td>${inquiry.preferredContact}</td>
        <td>${inquiry.submittedAt}</td>
        <td>
          <button
            type="button"
            class="table-action-button secondary"
            data-delete-type="inquiry"
            data-delete-index="${index}"
          >
            Delete
          </button>
        </td>
      </tr>
    `
  );

  const reservationRows = reservations.map(
    (reservation, index) => `
      <tr>
        <td>${reservation.customerName}</td>
        <td>${reservation.eventName}</td>
        <td>${reservation.eventType}</td>
        <td>${reservation.date}</td>
        <td>${reservation.time}</td>
        <td>${reservation.venue}</td>
        <td>${reservation.guests}</td>
        <td>${Array.isArray(reservation.servicePackage) ? reservation.servicePackage.join(", ") : reservation.servicePackage}</td>
        <td>${reservation.notes || "-"}</td>
        <td>${reservation.submittedAt}</td>
        <td>
          <button
            type="button"
            class="table-action-button secondary"
            data-delete-type="reservation"
            data-delete-index="${index}"
          >
            Delete
          </button>
        </td>
      </tr>
    `
  );

  renderTableRows("usersTableBody", userRows, "No registered users yet.");
  renderTableRows("inquiriesTableBody", inquiryRows, "No inquiries submitted yet.");
  renderTableRows("reservationsTableBody", reservationRows, "No reservations submitted yet.");
}

function bindForms() {
  const registerForm = document.getElementById("registerForm");
  const loginForm = document.getElementById("loginForm");
  const inquiryForm = document.getElementById("inquiryForm");
  const reservationForm = document.getElementById("reservationForm");
  const logoutButtons = document.querySelectorAll("[data-logout]");
  const adminSection = document.querySelector(".admin-section");

  if (registerForm) {
    registerForm.addEventListener("submit", registerUser);
  }

  if (loginForm) {
    loginForm.addEventListener("submit", loginUser);
  }

  if (inquiryForm) {
    inquiryForm.addEventListener("submit", saveInquiry);
  }

  if (reservationForm) {
    reservationForm.addEventListener("submit", saveReservation);
  }

  logoutButtons.forEach((button) => {
    button.addEventListener("click", logoutUser);
  });

  if (adminSection) {
    adminSection.addEventListener("click", (event) => {
      const deleteButton = event.target.closest("[data-delete-type]");

      if (!deleteButton) {
        return;
      }

      const index = Number(deleteButton.dataset.deleteIndex);
      const deleteType = deleteButton.dataset.deleteType;
      const confirmed = window.confirm("Delete this submitted record?");

      if (!confirmed) {
        return;
      }

      if (deleteType === "inquiry") {
        deleteInquiry(index);
      }

      if (deleteType === "reservation") {
        deleteReservation(index);
      }
    });
  }
}

function runPageProtection() {
  const page = document.body.dataset.page;

  if (page === "dashboard" || page === "inquiry" || page === "reservation") {
    requireCustomer();
  }

  if (page === "admin") {
    requireAdmin();
  }

  if (page === "logout") {
    logoutUser();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  runPageProtection();
  bindForms();
  setupMultiSelect();
  updateWelcomeName();
  renderAdminData();
});
