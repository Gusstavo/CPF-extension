// Evita registrar listeners duas vezes caso o script seja injetado sob demanda
// pelo background numa página que já o possui.
if (!window.__cpfFillerCarregado) {
  window.__cpfFillerCarregado = true;

  // Guarda o último elemento editável clicado com botão direito
  let lastEditable = null;

  const isEditable = (el) => {
    if (!el) return false;
    if (el.isContentEditable) return true;
    if (el.tagName === "TEXTAREA") return true;
    if (el.tagName === "INPUT") {
      const type = (el.getAttribute("type") || "text").toLowerCase();
      // Tipos comumente aceitos para texto
      return ["text", "search", "tel", "email", "url", "password", "number"].includes(type);
    }
    return false;
  };

  document.addEventListener("contextmenu", (e) => {
    const t = e.target;
    lastEditable = isEditable(t) ? t : null;
  }, true);

  // Gera CPF válido (string com pontos e traço) e também só dígitos
  const gerarCPF = () => {
    // 9 dígitos base
    const n = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));

    const calcDV = (nums, fatorInicial) => {
      let soma = 0;
      let fator = fatorInicial;
      for (const d of nums) {
        soma += d * fator--;
      }
      const resto = soma % 11;
      return resto < 2 ? 0 : 11 - resto;
    };

    const d1 = calcDV(n, 10);
    const d2 = calcDV([...n, d1], 11);
    const digits = [...n, d1, d2];

    const apenasDigitos = digits.join("");
    const formatado = `${digits[0]}${digits[1]}${digits[2]}.${digits[3]}${digits[4]}${digits[5]}.${digits[6]}${digits[7]}${digits[8]}-${digits[9]}${digits[10]}`;
    return { apenasDigitos, formatado };
  };

  // Preenche elemento + dispara eventos para frameworks
  const setValueAndDispatch = (el, value) => {
    try {
      // Para INPUT
      if (el.tagName === "INPUT") {
        const prototype = window.HTMLInputElement && HTMLInputElement.prototype;
        const setter = prototype && Object.getOwnPropertyDescriptor(prototype, "value")?.set;
        setter ? setter.call(el, value) : (el.value = value);
      }
      // Para TEXTAREA
      else if (el.tagName === "TEXTAREA") {
        const prototype = window.HTMLTextAreaElement && HTMLTextAreaElement.prototype;
        const setter = prototype && Object.getOwnPropertyDescriptor(prototype, "value")?.set;
        setter ? setter.call(el, value) : (el.value = value);
      }
      // contenteditable
      else if (el.isContentEditable) {
        el.innerText = value;
      }

      // Dispara eventos de input/change para libs capturarem
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    } catch (e) {
      console.warn("Falha ao setar valor do elemento:", e);
    }
  };

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type !== "FILL_CPF") return;

    // Tenta usar o último clicado com botão direito, senão o elemento ativo
    const el = (lastEditable && isEditable(lastEditable)) ? lastEditable : document.activeElement;
    if (!isEditable(el)) {
      sendResponse({ ok: false, reason: "sem-elemento-editavel" });
      return;
    }

    const { apenasDigitos, formatado } = gerarCPF();

    // Se o input for do tipo "number", evite máscara
    let finalValue = formatado;
    if (el.tagName === "INPUT") {
      const type = (el.getAttribute("type") || "text").toLowerCase();
      if (type === "number") {
        finalValue = apenasDigitos;
      }
    }

    setValueAndDispatch(el, finalValue);
    sendResponse({ ok: true, cpf: finalValue });
  });
}
