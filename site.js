const { contactEmail, contactPhone, streetAddress, formEndpoint } = window.MCDS_CONFIG;
const menu = document.querySelector(".menu-button");
const navigation = document.querySelector("#navigation");
const mobile = window.matchMedia("(max-width: 659px)");

function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  navigation.classList.toggle("is-open", open);
}

function syncMenu() {
  menu.hidden = !mobile.matches;
  setMenu(false);
}

navigation.dataset.enhanced = "";
syncMenu();
mobile.addEventListener("change", syncMenu);
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") === "false"));
navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});

function linkContact(id, value, href) {
  if (!value) return;
  const link = document.createElement("a");
  link.textContent = value;
  link.href = href;
  document.getElementById(id).replaceChildren(link);
}

linkContact("contact-email", contactEmail, `mailto:${contactEmail}`);
const dialNumber = contactPhone.replace(/(?:;ext=|ext(?:ension)?\.?|x|#)\s*\d+\s*$/i, "").replace(/[^+\d]/g, "");
linkContact("contact-phone", contactPhone, `tel:${dialNumber}`);
if (streetAddress) {
  const address = document.getElementById("contact-address");
  address.textContent = streetAddress;
  address.hidden = false;
}

const form = document.getElementById("account-form");
const submitButton = document.getElementById("submit-request");
const status = document.getElementById("form-status");
const requiredText = [form.elements.namedItem("company"), form.elements.namedItem("contact")];
const fieldLabels = [
  ["company", "Company"],
  ["contact", "Contact"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["orgType", "Organization type"],
  ["categories", "Categories of interest"],
  ["monthlyVolume", "Estimated monthly volume"],
  ["notes", "Notes"],
];

for (const field of requiredText) {
  field.addEventListener("input", () => field.setCustomValidity(""));
}

document.querySelectorAll("[data-category]").forEach((link) => {
  link.addEventListener("click", () => {
    const category = Array.from(form.elements.namedItem("categories"))
      .find((field) => field.value === link.dataset.category);
    if (category) category.checked = true;
  });
});

if (formEndpoint || contactEmail) {
  submitButton.disabled = false;
} else {
  status.textContent = "Online requests aren’t available yet. A verified contact will be listed when requests open.";
}

function prepareEmail(request) {
  const subject = encodeURIComponent(`Wholesale account request: ${request.company}`);
  const body = encodeURIComponent(fieldLabels.map(([key, label]) => {
    const value = key === "categories" ? request.categories.join(", ") : request[key];
    return `${label}: ${value || "Not provided"}`;
  }).join("\r\n"));
  window.location.href = `mailto:${contactEmail}?subject=${subject}&body=${body}`;
  status.textContent = "Your email app should open with a draft. Review and send it there; nothing was sent from this page.";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;

  for (const field of requiredText) {
    field.setCustomValidity(field.value.trim() ? "" : "Enter a value.");
  }
  if (!form.reportValidity()) return;

  const data = new FormData(form);
  const request = Object.fromEntries(fieldLabels.map(([key]) => [
    key,
    key === "categories" ? data.getAll(key) : data.get(key).trim(),
  ]));

  if (!formEndpoint) {
    prepareEmail(request);
    return;
  }

  submitButton.disabled = true;
  status.textContent = "Sending your request…";
  try {
    const response = await fetch(formEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(request),
    });
    if (!response.ok) throw new Error("Request was not accepted");
    form.reset();
    status.textContent = "Your request was sent.";
  } catch {
    status.textContent = contactEmail
      ? `We couldn’t send your request. Try again or email ${contactEmail} directly.`
      : "We couldn’t send your request. Your entries are still here; please try again.";
  } finally {
    submitButton.disabled = false;
  }
});
