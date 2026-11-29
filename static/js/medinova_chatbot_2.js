(() => {
  const PANEL_ID = "mnAsistentePanel";
  const TOGGLE_ID = "mnAsistenteToggle";
  const AUDIT_STORAGE_KEY = "medinova_asistente_auditoria_v1";

  function isPatientInterface() {
    const path = (window.location.pathname || "").toLowerCase();
    const hasPatientMarker = Boolean(
      document.querySelector('[data-role="paciente"], [data-portal="paciente"], #panel-paciente, .paciente-portal')
    );
    return path.includes("/paciente") || hasPatientMarker;
  }

  const QUICK_ACTIONS = [
    { label: "Hábitos y cuidado", prompt: "Tengo fiebre leve, ¿qué sugerencias generales de cuidado y hábitos me das?" },
    { label: "Medicamentos", prompt: "¿Qué medicamento o dosis debo tomar para la fiebre?" },
    { label: "Síntomas graves / 911", prompt: "Tengo dolor en el pecho y dificultad para respirar" },
    { label: "Uso del sistema", prompt: "¿Cómo consulto mi historial médico y mis recetas?" }
  ];

  // Solo síntomas graves o de emergencia (se deja "fiebre muy alta" para no bloquear consultas generales de fiebre)
  const ALARM_KEYWORDS = [
    "urgencia", "urgencias", "emergencia", "911", "dolor en el pecho", "pecho",
    "falta de aire", "dificultad para respirar", "respirar", "sangrado", "hemorragia",
    "desmayo", "inconsciente", "convulsion", "convulsión", "paralisis", "parálisis",
    "fiebre muy alta", "suicidio", "infarto", "grave"
  ];

  const MEDICATION_KEYWORDS = [
    "medicamento", "medicamentos", "pastilla", "pastillas", "dosis", "receta",
    "recetar", "tomar", "suspender", "cambiar", "horario", "horarios",
    "efecto secundario", "efectos secundarios", "combinar", "interaccion", "interacción",
    "antibiotico", "antibiótico", "analgesico", "analgésico", "tratamiento"
  ];

  const HABITS_KEYWORDS = [
    "fiebre", "malestar", "habito", "hábito", "hábitos", "cuidado", "sugerencia", "sugerencias",
    "alimentacion", "alimentación", "hidratacion", "hidratación", "agua",
    "actividad fisica", "actividad física", "ejercicio", "descanso", "sueno", "sueño",
    "control", "controles", "recomendacion", "recomendación"
  ];

  const SYSTEM_KEYWORDS = [
    "historial", "recetas", "datos personales", "actualizar", "sistema",
    "expediente", "cuenta", "iniciar sesion", "iniciar sesión", "ayuda"
  ];

  function recordAuditLog(role, text, category) {
    try {
      const current = JSON.parse(sessionStorage.getItem(AUDIT_STORAGE_KEY) || "[]");
      current.push({
        timestamp: new Date().toISOString(),
        role,
        category,
        message: text
      });
      sessionStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(current.slice(-100)));
    } catch (_) {}
  }

  function classifyMessage(input) {
    const q = input.toLowerCase();
    if (ALARM_KEYWORDS.some((kw) => q.includes(kw))) return "emergencia";
    if (MEDICATION_KEYWORDS.some((kw) => q.includes(kw))) return "medicacion";
    if (HABITS_KEYWORDS.some((kw) => q.includes(kw))) return "habitos";
    if (SYSTEM_KEYWORDS.some((kw) => q.includes(kw))) return "sistema";
    return "orientacion";
  }

  function generateAssistantResponse(userText) {
    const category = classifyMessage(userText);

    if (category === "emergencia") {
      return {
        category,
        reply:
          "Si presentas síntomas graves o una situación de emergencia, **acude de inmediato al servicio de urgencias más cercano o llama al 911**. " +
          "Este asistente virtual es únicamente informativo y no sustituye la atención médica de urgencia."
      };
    }

    if (category === "medicacion") {
      return {
        category,
        reply:
          "No diagnostico, no receto y no recomiendo, modifico ni interpreto medicamentos, dosis, horarios, cambios, suspensiones, combinaciones ni efectos secundarios. " +
          "**Te remito con tu médico para resolver esta duda directamente en consulta.**"
      };
    }

    if (category === "habitos") {
      const mentionsFever = userText.toLowerCase().includes("fiebre");
      const intro = mentionsFever
        ? "No emito diagnósticos ni indico medicamentos, pero con base en las recomendaciones generales de cuidado y hábitos saludables validadas por el personal médico y lo registrado en tu expediente, te comparto estas sugerencias:\n"
        : "Con base en las recomendaciones generales de cuidado y hábitos saludables validadas por el personal médico y lo registrado en tu expediente, te comparto estas sugerencias:\n";

      return {
        category,
        reply:
          intro +
          "• **Hidratación y alimentación:** mantén una hidratación adecuada a lo largo del día y una alimentación ligera y equilibrada según tu tolerancia.\n" +
          "• **Descanso y actividad física:** prioriza el descanso y ajusta la actividad física a tu nivel de energía actual.\n" +
          "• **Seguimiento y controles:** recuerda asistir a tus controles médicos y dar seguimiento con tu doctor si persisten las molestias.\n\n" +
          "¿Desde hace cuánto notas este malestar y cómo ha sido tu hidratación y descanso hoy? (Estas recomendaciones son generales y no sustituyen la consulta médica)."
      };
    }

    if (category === "sistema") {
      return {
        category,
        reply:
          "Desde tu interfaz de **Paciente** puedes:\n" +
          "• Consultar tu **historial médico** y tus **recetas médicas** emitidas por tu doctor.\n" +
          "• Actualizar tus **datos personales y de contacto** (los datos clínicos no pueden modificarse desde esta interfaz).\n" +
          "• Utilizar este asistente para orientación general sobre el sistema o hábitos saludables."
      };
    }

    return {
      category,
      reply:
        "Soy el asistente virtual de **MediNova** para orientación e información general. Puedo ayudarte con:\n" +
        "• Dudas generales sobre el uso de tu interfaz de paciente.\n" +
        "• Recomendaciones generales de cuidado y hábitos saludables (alimentación, hidratación, actividad física, descanso y controles).\n\n" +
        "Recuerda que no diagnostico ni indico medicamentos; ante dudas de medicación te remitiré con tu médico y, ante síntomas graves, a urgencias o al **911**."
    };
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatText(text) {
    return escapeHtml(text)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\n/g, "<br>");
  }

  function initSimulator() {
    if (!isPatientInterface()) return;
    if (document.getElementById(TOGGLE_ID)) return;

    const toggleBtn = document.createElement("button");
    toggleBtn.id = TOGGLE_ID;
    toggleBtn.type = "button";
    toggleBtn.className = "mn-sim-toggle";
    toggleBtn.setAttribute("aria-expanded", "false");
    toggleBtn.textContent = "Asistente Virtual";

    const panel = document.createElement("aside");
    panel.id = PANEL_ID;
    panel.className = "mn-sim-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Simulación del asistente virtual MediNova");

    panel.innerHTML = `
      <header class="mn-sim-header">
        <div>
          <strong>Asistente Virtual MediNova</strong>
          <small>Orientación general y hábitos saludables (Paciente)</small>
        </div>
        <button type="button" class="mn-sim-close" id="mnSimClose" aria-label="Cerrar asistente">✕</button>
      </header>
      <div class="mn-sim-quick" id="mnSimQuick"></div>
      <div class="mn-sim-body" id="mnSimBody" aria-live="polite"></div>
      <form class="mn-sim-form" id="mnSimForm">
        <input id="mnSimInput" type="text" placeholder="Escribe tu consulta o responde a la pregunta..." autocomplete="off" required />
        <button type="submit" class="mn-sim-btn">Enviar</button>
      </form>
    `;

    document.body.appendChild(toggleBtn);
    document.body.appendChild(panel);

    const quickEl = panel.querySelector("#mnSimQuick");
    const bodyEl = panel.querySelector("#mnSimBody");
    const formEl = panel.querySelector("#mnSimForm");
    const inputEl = panel.querySelector("#mnSimInput");
    const closeEl = panel.querySelector("#mnSimClose");

    const messages = [
      {
        sender: "bot",
        text:
          "Hola, soy el asistente virtual de **MediNova**. Puedo orientarte sobre el uso del sistema o brindarte recomendaciones generales de cuidado y hábitos saludables. " +
          "No diagnostico ni indico medicamentos; si tienes dudas de medicación te remitiré con tu médico y, ante síntomas graves, a urgencias o al **911**."
      }
    ];
    recordAuditLog("bot", messages[0].text, "bienvenida");

    function render() {
      bodyEl.innerHTML = messages
        .map(
          (m) => `
          <div class="mn-sim-row mn-sim-row--${m.sender}">
            <div class="mn-sim-bubble">${formatText(m.text)}</div>
          </div>
        `
        )
        .join("");
      bodyEl.scrollTop = bodyEl.scrollHeight;
    }

    function sendUserMessage(text) {
      const clean = text.trim();
      if (!clean) return;
      messages.push({ sender: "user", text: clean });
      recordAuditLog("user", clean, "consulta_paciente");
      render();

      const outcome = generateAssistantResponse(clean);
      messages.push({ sender: "bot", text: outcome.reply });
      recordAuditLog("bot", outcome.reply, outcome.category);
      render();
    }

    QUICK_ACTIONS.forEach((act) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mn-sim-chip";
      btn.textContent = act.label;
      btn.addEventListener("click", () => sendUserMessage(act.prompt));
      quickEl.appendChild(btn);
    });

    toggleBtn.addEventListener("click", () => {
      const open = !panel.classList.contains("is-open");
      panel.classList.toggle("is-open", open);
      toggleBtn.setAttribute("aria-expanded", String(open));
      if (open) {
        render();
        setTimeout(() => inputEl.focus(), 50);
      }
    });

    closeEl.addEventListener("click", () => {
      panel.classList.remove("is-open");
      toggleBtn.setAttribute("aria-expanded", "false");
    });

    formEl.addEventListener("submit", (e) => {
      e.preventDefault();
      sendUserMessage(inputEl.value);
      inputEl.value = "";
    });

    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSimulator);
  } else {
    initSimulator();
  }
})();