(() => {
  const weddingDate = new Date("2027-05-08T00:00:00+02:00").getTime();
  const ids = ["days", "hours", "minutes", "seconds"];
  const updateCountdown = () => {
    const distance = weddingDate - Date.now();
    const values = distance <= 0 ? [0,0,0,0] : [
      Math.floor(distance / 86400000),
      Math.floor((distance % 86400000) / 3600000),
      Math.floor((distance % 3600000) / 60000),
      Math.floor((distance % 60000) / 1000)
    ];
    ids.forEach((id, i) => {
      const node = document.getElementById(id);
      if (node) node.textContent = String(values[i]).padStart(2, "0");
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
    nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Abrir menú");
      toggle.textContent = "☰";
    }));
  }

  const form = document.getElementById("rsvp-form");
  if (!form) return;
  const list = document.getElementById("companions-list");
  const addButton = document.getElementById("add-person");
  const message = document.getElementById("form-message");
  const submit = document.getElementById("submit-rsvp");
  const companionsBlock = document.getElementById("companions-block");
  let personCount = 0;
  let pendingSubmissionNonce = "";
  let resultPoller = null;
  const MAX_TOTAL_PEOPLE = 10; // Incluye a la persona que rellena el formulario.

  const updateAttendanceFields = () => {
    const attendance = form.querySelector('input[name="attendance"]:checked')?.value || "";
    const attending = attendance.startsWith("Sí");
    companionsBlock.hidden = !attending;
    if (!attending) {
      list.innerHTML = "";
      personCount = 0;
      addButton.disabled = true;
      addButton.textContent = "No es necesario añadir acompañantes";
    } else {
      addButton.disabled = personCount >= MAX_TOTAL_PEOPLE - 1;
      addButton.textContent = addButton.disabled ? "Límite de personas alcanzado" : "+ Añadir acompañante";
    }
  };

  const addPerson = () => {
    if (personCount >= MAX_TOTAL_PEOPLE - 1) return;
    personCount += 1;
    const card = document.createElement("div");
    card.className = "person-card";
    card.innerHTML = `
      <button type="button" class="remove-person" aria-label="Eliminar acompañante">Eliminar ×</button>
      <h4>Acompañante ${personCount}</h4>
      <label class="field-label">Nombre y apellidos *</label>
      <input class="guest-name" maxlength="100" required placeholder="Nombre y apellidos">
      <label class="field-label">Relación contigo</label>
      <input class="guest-relation" maxlength="60" placeholder="Pareja, hijo/a, familiar, amigo/a...">
      <label class="field-label">Alergias, intolerancias o necesidades alimentarias</label>
      <textarea class="guest-dietary" rows="2" maxlength="500" placeholder="Indica cualquier necesidad alimentaria"></textarea>\n      <label class="field-label">Preferencia de menú (si procede)</label>\n      <input class="guest-menu" maxlength="120" placeholder="Por ejemplo, menú infantil o vegetariano">
    `;
    card.querySelector(".remove-person").addEventListener("click", () => {
      card.remove();
      personCount = list.querySelectorAll(".person-card").length;
      [...list.querySelectorAll(".person-card h4")].forEach((heading, i) => heading.textContent = "Acompañante " + (i + 1));
      updateAttendanceFields();
    });
    list.appendChild(card);
    updateAttendanceFields();
  };
  addButton.addEventListener("click", addPerson);
  form.querySelectorAll('input[name="attendance"]').forEach(radio => radio.addEventListener("change", updateAttendanceFields));
  updateAttendanceFields();

  const readPerson = (name, relationship, dietary, menu) => ({name, relationship, dietary, menu});
  form.addEventListener("submit", event => {
    event.preventDefault();
    message.textContent = "";
    if (!form.reportValidity()) return;
    if (form.elements.website.value) return;
    const attendance = form.querySelector('input[name="attendance"]:checked')?.value || "";
    const attendees = attendance.startsWith("Sí")
      ? [readPerson(form.elements.mainName.value.trim(), "Invitado principal", form.elements.mainDietary.value.trim(), form.elements.mainMenu.value.trim()),
         ...[...list.querySelectorAll(".person-card")].map(card => readPerson(
           card.querySelector(".guest-name").value.trim(),
           card.querySelector(".guest-relation").value.trim(),
           card.querySelector(".guest-dietary").value.trim(),
           card.querySelector(".guest-menu").value.trim()
         ))]
      : [readPerson(form.elements.mainName.value.trim(), "Invitado principal", form.elements.mainDietary.value.trim(), form.elements.mainMenu.value.trim())];

    const payload = {
      mainName: form.elements.mainName.value.trim(),
      email: form.elements.email.value.trim(),
      attendance,
      attendees,
      song: form.elements.song.value.trim(),
      notes: form.elements.notes.value.trim(),
      privacy: form.elements.privacy.checked,
      website: form.elements.website.value,
      nonce: crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("")
    };

    const endpoint = window.RSVP_ENDPOINT || "";
    if (!endpoint) {
      message.textContent = "El formulario está preparado, pero todavía estamos conectando el sistema privado de confirmaciones. Aún no se ha enviado ningún dato.";
      return;
    }
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint)) {
      message.textContent = "La conexión de confirmaciones no está configurada correctamente. Por favor, inténtalo más tarde.";
      return;
    }
    pendingSubmissionNonce = payload.nonce;
    const target = document.getElementById("rsvp-target");
    const postForm = document.createElement("form");
    postForm.method = "POST";
    postForm.action = endpoint;
    postForm.target = target.name;
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = "payload";
    input.value = JSON.stringify(payload);
    postForm.appendChild(input);
    document.body.appendChild(postForm);
    submit.disabled = true;
    submit.textContent = "Enviando...";
    message.textContent = "Estamos enviando vuestra confirmación...";
    postForm.submit();
    postForm.remove();

    // Confirmación JSONP: no depende de postMessage ni de leer el iframe de Google.
    let elapsed = 0;
    resultPoller = window.setInterval(() => {
      if (!pendingSubmissionNonce) {
        window.clearInterval(resultPoller);
        resultPoller = null;
        return;
      }
      elapsed += 1000;
      const check = document.createElement("script");
      check.src = endpoint + "?check=" + encodeURIComponent(pendingSubmissionNonce) +
        "&prefix=weddingRsvpJsonp&v=" + Date.now();
      check.async = true;
      check.onload = () => check.remove();
      check.onerror = () => check.remove();
      document.body.appendChild(check);
      if (elapsed >= 25000) {
        window.clearInterval(resultPoller);
        resultPoller = null;
        if (pendingSubmissionNonce) {
          submit.disabled = false;
          submit.textContent = "Enviar confirmación";
          message.textContent = "No hemos podido verificar la respuesta. Antes de volver a enviarla, comprueba con nosotros si se ha registrado.";
          pendingSubmissionNonce = "";
        }
      }
    }, 1000);
  });

  window.weddingRsvpJsonp = data => {
    if (!data || !pendingSubmissionNonce || data.nonce !== pendingSubmissionNonce) return;
    if (data.status === "pending") return;
    if (resultPoller) {
      window.clearInterval(resultPoller);
      resultPoller = null;
    }
    if (data.status === "success") {
      message.textContent = "¡Muchas gracias! Hemos recibido vuestra confirmación.";
      form.reset();
      list.innerHTML = "";
      personCount = 0;
      updateAttendanceFields();
    } else {
      message.textContent = "No hemos podido guardar la confirmación. Por favor, inténtalo de nuevo o contacta con nosotros.";
    }
    submit.disabled = false;
    submit.textContent = "Enviar confirmación";
    pendingSubmissionNonce = "";
  };
})();
