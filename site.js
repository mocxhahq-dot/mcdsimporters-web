const { contactEmail, contactPhone, streetAddress, formEndpoint, vendorDocumentation } = window.MCDS_CONFIG;
const menu = document.querySelector(".menu-button");
const navigation = document.querySelector("#navigation");
const mobile = window.matchMedia("(max-width: 799px)");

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
  const target = document.getElementById(id);
  if (!value?.trim() || !target) return;
  const link = document.createElement("a");
  link.textContent = value;
  link.href = href;
  target.append(link);
  target.hidden = false;
}

linkContact("contact-email", contactEmail, `mailto:${contactEmail}`);
const dialNumber = contactPhone.replace(/(?:;ext=|ext(?:ension)?\.?|x|#)\s*\d+\s*$/i, "").replace(/[^+\d]/g, "");
linkContact("contact-phone", contactPhone, `tel:${dialNumber}`);
const vendorHeadline = document.querySelector("[data-vendor-documentation]");
if (vendorDocumentation && vendorHeadline) vendorHeadline.textContent = vendorDocumentation;

const address = document.getElementById("contact-address");
if (streetAddress?.trim() && address) {
  address.textContent = streetAddress;
  address.hidden = false;
}

const form = document.getElementById("account-form");
if (form) initAccountForm(form);

function initAccountForm(form) {
  const submitButton = document.getElementById("submit-request");
  const status = document.getElementById("form-status");
  const emailFallback = document.getElementById("email-fallback");
  const isFormSubmit = formEndpoint && new URL(formEndpoint, document.baseURI).origin === "https://formsubmit.co";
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
  form.addEventListener("input", () => {
    emailFallback.hidden = true;
    emailFallback.removeAttribute("href");
    if (!submitButton.disabled) status.textContent = "";
  });

  document.querySelectorAll("[data-category]").forEach((link) => {
    link.addEventListener("click", () => {
      const category = Array.from(form.elements.namedItem("categories"))
        .find((field) => field.value === link.dataset.category);
      if (category && !category.checked) {
        category.checked = true;
        category.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
  });

  if (formEndpoint || contactEmail) {
    submitButton.disabled = false;
  }

  function showEmailRequest(request) {
    const subject = encodeURIComponent(`MCDS Importers request: ${request.company}`);
    const body = encodeURIComponent(fieldLabels.flatMap(([key, label]) => {
      const value = key === "categories" ? request.categories.join(", ") : request[key];
      return value ? [`${label}: ${value}`] : [];
    }).join("\r\n"));
    emailFallback.href = `mailto:${contactEmail}?subject=${subject}&body=${body}`;
    emailFallback.hidden = false;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitButton.disabled) return;

    for (const field of requiredText) {
      field.setCustomValidity(field.value.trim() ? "" : "Enter a value.");
    }
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const honeypot = data.get("_honey");
    if (honeypot) return;
    const request = Object.fromEntries(fieldLabels.map(([key]) => [
      key,
      key === "categories" ? data.getAll(key) : data.get(key).trim(),
    ]));

    if (!formEndpoint) {
      showEmailRequest(request);
      status.textContent = "Your request hasn’t been sent. Open it in your email app to review and send it.";
      emailFallback.click();
      return;
    }

    const payload = isFormSubmit ? {
      ...request,
      categories: request.categories.join(", "),
      _subject: "MCDS Importers quote or wholesale account request",
      _template: "table",
      _honey: honeypot,
      _replyto: request.email,
    } : request;
    emailFallback.hidden = true;
    submitButton.disabled = true;
    status.textContent = "Sending your request…";
    try {
      const response = await fetch(formEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("Request was not accepted");
      if (isFormSubmit) {
        const { success } = await response.json();
        if (success !== true && success !== "true") throw new Error("Request was not accepted");
      }
      form.reset();
      emailFallback.removeAttribute("href");
      status.textContent = "Your request was sent.";
    } catch {
      status.textContent = contactEmail
        ? "We couldn’t send your request online. Your entries are still here. Try again or send your request by email."
        : "We couldn’t send your request. Your entries are still here; please try again.";
      if (contactEmail) showEmailRequest(request);
    } finally {
      submitButton.disabled = false;
    }
  });
}
