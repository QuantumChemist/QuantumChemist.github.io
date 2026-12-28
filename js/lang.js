// DE | EN: Englisch steht im HTML, Deutsch im data-de Attribut
(() => {
  const btn = document.getElementById("lang-toggle");
  const items = document.querySelectorAll("[data-de]");
  items.forEach((el) => (el.dataset.en = el.innerHTML));

  function setLang(lang) {
    items.forEach((el) => (el.innerHTML = el.dataset[lang]));
    document.documentElement.lang = lang;
    btn.querySelectorAll("span").forEach((s) => s.classList.toggle("active", s.dataset.lang === lang));
    try { localStorage.setItem("lang", lang); } catch (_) {}
  }

  btn.onclick = () => setLang(document.documentElement.lang === "de" ? "en" : "de");
  let saved = "en";
  try { saved = localStorage.getItem("lang") || "en"; } catch (_) {}
  setLang(saved);
})();
