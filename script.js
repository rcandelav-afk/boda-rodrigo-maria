(() => {
  const weddingDate = new Date("2027-05-08T13:00:00+02:00").getTime();
  const ids = ["days", "hours", "minutes", "seconds"];
  const updateCountdown = () => {
    const distance = weddingDate - Date.now();
    const values = distance <= 0
      ? [0, 0, 0, 0]
      : [
          Math.floor(distance / 86400000),
          Math.floor((distance % 86400000) / 3600000),
          Math.floor((distance % 3600000) / 60000),
          Math.floor((distance % 60000) / 1000)
        ];
    ids.forEach((id, index) => {
      const node = document.getElementById(id);
      if (node) node.textContent = String(values[index]).padStart(2, "0");
    });
  };

  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const opened = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(opened));
      toggle.setAttribute("aria-label", opened ? "Cerrar menú" : "Abrir menú");
      toggle.textContent = opened ? "×" : "☰";
    });
    nav.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Abrir menú");
        toggle.textContent = "☰";
      });
    });
  }
})();