// Andamento ao vivo do teste fechado e passo a passo de inscrição.
// Os dados vêm do Google Apps Script configurado em config.js (veja apps-script/README.md).
(() => {
  const cfg = Object.assign({ endpoint: "", refreshMs: 20000, supportEmail: "suporte.orbity@gmail.com" }, window.ORBITY_CONFIG);
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  // Em desenvolvimento local, ?api=/caminho troca o endpoint (só caminhos do próprio servidor local).
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  const override = new URLSearchParams(location.search).get("api");
  const endpoint = local && override && override.startsWith("/") && !override.startsWith("//") ? override : cfg.endpoint;

  /* =================== Andamento ao vivo =================== */
  const live = $(".live");
  const seatsList = $("[data-seats]");
  const sats = $$(".orbit--outer .sat");
  const caption = $("[data-orbit-caption]");
  let state = null, lastFetch = 0, filledBefore = 0, countBefore = null, pollTimer = null;

  const STORE = "orbity-testers:v1";
  const saved = () => { try { return JSON.parse(localStorage.getItem(STORE)) || null; } catch { return null; } };
  const save = (v) => { try { v ? localStorage.setItem(STORE, JSON.stringify(v)) : localStorage.removeItem(STORE); } catch {} };

  for (let i = 0; i < 12; i++) seatsList.append(document.createElement("li"));

  const PHASES = {
    inscricoes: { chip: "Inscrições abertas", text: () => "Estamos reunindo os testadores da versão 0.1.0. Inscreva-se e libere seu acesso em 3 passos." },
    aberto: { chip: "Teste em andamento", text: (s) => s.dia > 0 ? `Estamos no dia ${s.dia} de 14. Ainda dá tempo de entrar: inscreva-se e libere seu acesso em 3 passos.` : "O teste fechado abriu! Inscreva-se e libere seu acesso em 3 passos." },
    encerrado: { chip: "Teste concluído", text: () => "Os 14 dias terminaram. Obrigado a cada pessoa que testou o Orbity!" },
  };

  function render() {
    const s = state;
    const meta = s ? s.meta : 12;
    const phase = PHASES[s?.status] ? s.status : "inscricoes";
    live.dataset.phase = phase;
    $("[data-phase-chip]").textContent = PHASES[phase].chip;
    $("[data-phase-text]").textContent = PHASES[phase].text(s || {});
    $("[data-meta]").textContent = meta;

    const count = s ? s.inscritos : null;
    const filled = Math.min(count ?? 0, meta);
    $("[data-count-live]").textContent = count ?? "–";
    const bar = $("[data-live-bar]");
    bar.setAttribute("aria-valuemax", meta);
    bar.setAttribute("aria-valuenow", filled);
    $(".progress__fill", bar).style.setProperty("--value", Math.round((filled / meta) * 100));

    // 12 é o mínimo da Google Play, não um limite: a contagem continua depois dele.
    const reached = count !== null && count >= meta;
    $("[data-meter-suffix]").innerHTML = reached
      ? `inscritos · mínimo de <span data-meta>${meta}</span> batido`
      : `de no mínimo <span data-meta>${meta}</span>`;
    const extra = reached ? count - meta : 0;
    const missing = $("[data-missing]");
    if (count === null) missing.textContent = "A contagem ao vivo aparece aqui assim que o cadastro estiver ligado.";
    else if (count === 0) missing.innerHTML = "Ninguém se inscreveu ainda. <strong>Seja o primeiro testador do Orbity!</strong> Precisamos de no mínimo 12, e quanto mais, melhor.";
    else if (!reached) missing.innerHTML = `${meta - count === 1 ? "Falta" : "Faltam"} <strong>${meta - count}</strong> para o mínimo de ${meta}. Quanto mais testadores, melhor!`;
    else missing.innerHTML = `<strong>Mínimo de ${meta} batido${extra ? `, com +${extra} além dele` : ""}!</strong> A contagem continua: quanto mais testadores, mais problemas a gente encontra antes do lançamento.`;

    // Número grande: inscritos enquanto as inscrições estão abertas; dia do teste depois que ele abre.
    const big = $("[data-big]");
    const before = big.textContent;
    if (phase === "inscricoes") {
      big.textContent = count ?? "–";
      $("[data-big-total]").textContent = reached ? "" : `/${meta}`;
      $("[data-big-label]").textContent = count === 0 ? "nenhum testador ainda"
        : reached ? "testadores inscritos · mínimo batido!"
        : count === 1 ? "testador inscrito" : "testadores inscritos";
    } else {
      big.textContent = s?.dia ?? 0;
      $("[data-big-total]").textContent = "/14";
      $("[data-big-label]").textContent = phase === "encerrado" ? "dias de teste concluídos" : "dias de teste";
    }
    if (before !== big.textContent && before !== "0" && !reduce.matches) {
      big.classList.remove("is-pop"); void big.offsetWidth; big.classList.add("is-pop");
    }

    // Vagas (painel e satélites do hero): as novas pulsam.
    const me = saved();
    [...seatsList.children].forEach((li, i) => {
      li.classList.toggle("is-filled", i < filled);
      li.classList.toggle("is-new", i < filled && i >= filledBefore && !reduce.matches);
    });
    sats.forEach((sat, i) => {
      sat.classList.toggle("is-filled", i < filled);
      sat.classList.toggle("is-new", i < filled && i >= filledBefore && !reduce.matches);
      sat.classList.toggle("sat--you", !me && i === filled && filled < 12);
    });
    if (count !== null && countBefore !== null && count > countBefore) {
      live.classList.remove("is-bump"); void live.offsetWidth; live.classList.add("is-bump");
    }
    filledBefore = filled;
    countBefore = count;
    if (caption) {
      caption.innerHTML = count === null
        ? "No mínimo 12 em órbita, <span>e uma vaga é sua</span>"
        : count === 0
          ? "No mínimo 12 em órbita, <span>a primeira vaga pode ser sua</span>"
        : reached
          ? `${count} testadores em órbita! <span>${me ? "Você é um deles." : "Quanto mais, melhor: ainda dá para entrar"}</span>`
          : `${count} de no mínimo 12 em órbita, <span>${me ? "uma vaga é sua!" : "a próxima pode ser sua"}</span>`;
    }
    renderUpdated();
    document.dispatchEvent(new CustomEvent("orbity:status", { detail: s }));
  }

  function renderUpdated() {
    const el = $("[data-updated]");
    if (!endpoint) { el.textContent = "Contagem ao vivo ainda não conectada."; return; }
    if (live.dataset.liveState === "error") { el.textContent = "Sem conexão com o painel. Tentando de novo…"; return; }
    if (!lastFetch) { el.textContent = "Carregando…"; return; }
    const sec = Math.round((Date.now() - lastFetch) / 1000);
    el.textContent = sec < 5 ? "Atualizado agora · atualiza sozinho a cada 20 s" : `Atualizado há ${sec} s · atualiza sozinho`;
  }

  async function fetchStatus() {
    if (!endpoint) return;
    try {
      const res = await fetch(endpoint, { cache: "no-store" });
      const data = await res.json();
      if (!data.ok) throw new Error("status");
      state = data;
      lastFetch = Date.now();
      live.dataset.liveState = "ok";
    } catch {
      live.dataset.liveState = "error";
    }
    render();
  }

  function schedule() {
    clearInterval(pollTimer);
    if (!endpoint) return;
    pollTimer = setInterval(() => { if (!document.hidden) fetchStatus(); }, cfg.refreshMs);
  }

  if (!endpoint) { live.dataset.liveState = "offline"; $("[data-refresh]").hidden = true; }
  render();
  fetchStatus();
  schedule();
  setInterval(renderUpdated, 5000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - lastFetch > 5000) fetchStatus(); });
  addEventListener("online", fetchStatus);
  $("[data-refresh]").addEventListener("click", fetchStatus);

  /* =================== Passo a passo =================== */
  const wizard = $("[data-wizard]");
  const form = $(".wizard__form", wizard);
  const steps = $$(".wstep", wizard);
  const dots = $$("[data-step-dot]", wizard);
  const nav = $("[data-wizard-nav]", wizard);
  const backBtn = $("[data-back]", wizard);
  const nextBtn = $("[data-next]", wizard);
  const nextLabel = $("[data-next-label]", wizard);
  const liveMsg = $("[data-wizard-live]", wizard);
  const titles = ["Aparelho", "Seus dados", "Confirmar", "Próximos passos"];
  let step = 1;

  const f = {
    nome: $("#f-nome"),
    email: $("#f-email"),
    aceite: form.elements.aceite,
    site: form.elements.site,
  };

  function go(n, { focus = true } = {}) {
    wizard.classList.toggle("is-back", n < step);
    step = n;
    steps.forEach((s) => (s.hidden = Number(s.dataset.step) !== n));
    dots.forEach((d) => {
      const i = Number(d.dataset.stepDot);
      d.classList.toggle("is-current", i === n);
      d.classList.toggle("is-done", i < n);
      i === n ? d.setAttribute("aria-current", "step") : d.removeAttribute("aria-current");
    });
    wizard.style.setProperty("--wizard", n / 4);
    nav.hidden = n === 4;
    backBtn.style.visibility = n === 1 ? "hidden" : "visible";
    updateNext();
    liveMsg.textContent = `Passo ${n} de 4: ${titles[n - 1]}`;
    if (focus) {
      $(".wstep__title", steps[n - 1]).focus({ preventScroll: true });
      const top = wizard.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight * 0.6) wizard.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "start" });
    }
  }

  function updateNext() {
    const device = form.elements.aparelho.value;
    $("[data-ios-note]").hidden = device !== "ios";
    nextBtn.disabled = step === 1 && device !== "android";
    nextLabel.textContent = step === 3 ? (endpoint ? "Confirmar inscrição" : "Enviar por e-mail") : "Continuar";
    $("[data-offline-hint]").hidden = !!endpoint;
  }
  $$('input[name="aparelho"]', form).forEach((r) => r.addEventListener("change", updateNext));

  // Validação (campos-formulario.md: mensagem associada e anunciada, valor mantido).
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  let tried = false;
  function setError(input, errId, bad) {
    const err = $(`#${errId}`);
    err.hidden = !bad;
    if (input.type !== "checkbox") {
      input.setAttribute("aria-invalid", bad);
      input.classList.toggle("is-valid", !bad && input.value.trim() !== "");
    }
    return !bad;
  }
  function validate() {
    const a = setError(f.nome, "e-nome", f.nome.value.trim().length < 2);
    const b = setError(f.email, "e-email", !emailOk(f.email.value.trim()));
    const c = setError(f.aceite, "e-aceite", !f.aceite.checked);
    return a && b && c;
  }
  function emailHint() {
    const v = f.email.value.trim().toLowerCase();
    const help = $("[data-email-help]");
    const warn = emailOk(v) && !/@(gmail|googlemail)\.com$/.test(v);
    help.classList.toggle("is-warn", warn);
    help.textContent = warn
      ? "Confira se esse e-mail é de uma conta Google usada na Play Store. Na dúvida, use o seu @gmail.com."
      : "O mesmo que aparece na Play Store do seu celular.";
  }
  [f.nome, f.email].forEach((i) => {
    i.addEventListener("input", () => { if (tried) validate(); if (i === f.email) emailHint(); });
    i.addEventListener("blur", () => { if (i.value) setError(i, i === f.nome ? "e-nome" : "e-email", i === f.nome ? i.value.trim().length < 2 : !emailOk(i.value.trim())); });
  });
  f.aceite.addEventListener("change", () => { if (tried) validate(); });

  backBtn.addEventListener("click", () => go(Math.max(1, step - 1)));
  $$("[data-goto]", wizard).forEach((b) => b.addEventListener("click", () => go(Number(b.dataset.goto))));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (step === 1) { if (form.elements.aparelho.value === "android") go(2); return; }
    if (step === 2) {
      tried = true;
      if (!validate()) { $('[aria-invalid="true"], input[name="aceite"]:not(:checked)', form)?.focus(); return; }
      $('[data-review="nome"]').textContent = f.nome.value.trim();
      $('[data-review="email"]').textContent = f.email.value.trim().toLowerCase();
      go(3);
      return;
    }
    if (step === 3) await submit();
  });

  const ERROS = {
    nome: "Confira o nome digitado.",
    email: "Esse e-mail não parece válido. Volte e confira.",
    aceite: "É preciso concordar com o uso dos dados para continuar.",
  };

  async function submit() {
    const nome = f.nome.value.trim();
    const email = f.email.value.trim().toLowerCase();
    const errBox = $("[data-submit-error]");
    errBox.hidden = true;

    if (!endpoint) {
      const body = encodeURIComponent(`Olá! Quero participar do teste fechado do Orbity.\n\nNome: ${nome}\nE-mail da conta Google (Play Store): ${email}\nAparelho: Android`);
      location.href = `mailto:${cfg.supportEmail}?subject=${encodeURIComponent("Quero testar o Orbity")}&body=${body}`;
      save({ nome, email, pendente: true, em: new Date().toISOString(), feitos: [] });
      showSuccess();
      return;
    }

    nextBtn.disabled = true;
    nextBtn.classList.add("is-loading");
    nextLabel.textContent = "Enviando…";
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        body: JSON.stringify({ nome, email, aceite: f.aceite.checked, site: f.site.value }),
      });
      const data = await res.json();
      if (!data.ok) throw Object.assign(new Error("api"), { code: data.erro });
      save({ nome, email, posicao: data.posicao, jaInscrito: !!data.jaInscrito, em: new Date().toISOString(), feitos: [] });
      state = data; lastFetch = Date.now(); live.dataset.liveState = "ok";
      render();
      showSuccess();
    } catch (err) {
      errBox.textContent = ERROS[err.code] || `Não conseguimos enviar agora. Verifique sua internet e tente de novo, ou escreva para ${cfg.supportEmail}.`;
      errBox.hidden = false;
    } finally {
      nextBtn.classList.remove("is-loading");
      nextBtn.disabled = false;
      updateNext();
    }
  }

  function showSuccess({ focus = true } = {}) {
    const me = saved();
    if (!me) return;
    const first = me.nome.split(/\s+/)[0];
    $("[data-success-title]").textContent = `Você está na órbita, ${first}!`;
    $("[data-success-text]").textContent = me.pendente
      ? `Abrimos um e-mail com seus dados para confirmar a inscrição. Enquanto isso, já dá para liberar seu acesso com a conta ${me.email}.`
      : me.jaInscrito
        ? `Esse e-mail já estava inscrito. Você é o testador nº ${me.posicao}. Falta só liberar o acesso, se ainda não liberou.`
        : `Inscrição recebida! Você é o testador nº ${me.posicao}. Agora libere seu acesso com a conta ${me.email}.`;
    $$(".todo__item input").forEach((c) => (c.checked = (me.feitos || []).includes(c.id)));
    // Um novo testador acende um satélite.
    render();
    go(4, { focus });
  }

  // Lista de próximos passos: marca salva no navegador e links que chegam ao vivo.
  $$(".todo__item input").forEach((c) => c.addEventListener("change", () => {
    const me = saved();
    if (!me) return;
    const feitos = new Set(me.feitos || []);
    c.checked ? feitos.add(c.id) : feitos.delete(c.id);
    save({ ...me, feitos: [...feitos] });
  }));

  $("[data-reset]").addEventListener("click", () => {
    save(null);
    form.reset();
    tried = false;
    $$(".field__error", form).forEach((x) => (x.hidden = true));
    $$("input", form).forEach((i) => { i.removeAttribute("aria-invalid"); i.classList.remove("is-valid"); });
    emailHint();
    render();
    go(1);
  });

  /* =================== Acesso em 3 passos (grupo, testador, instalação) =================== */
  // Progresso salvo neste navegador, separado da inscrição: quem já se inscreveu em outro aparelho também usa.
  const ACCESS = "orbity-acesso:v1";
  const access = $("[data-access]");
  const ORDER = ["grupo", "testador", "instalar"];
  const NEXT = { grupo: "entre no grupo", testador: "vire testador", instalar: "instale o app" };
  const accessBoxes = $$("[data-access-step]", access);
  const accessDone = () => { try { return new Set(JSON.parse(localStorage.getItem(ACCESS)) || []); } catch { return new Set(); } };
  let accessBefore = null;

  function renderAccess() {
    const done = accessDone();
    const n = ORDER.filter((k) => done.has(k)).length;
    const next = ORDER.find((k) => !done.has(k));
    access.style.setProperty("--done", n);
    access.classList.toggle("is-complete", n === 3);
    $$("[data-station]", access).forEach((st) => {
      const k = st.dataset.station;
      st.classList.toggle("is-done", done.has(k));
      st.classList.toggle("is-current", k === next);
    });
    accessBoxes.forEach((c) => (c.checked = done.has(c.dataset.accessStep)));
    $("[data-access-status]").textContent =
      n === 0 ? "Nenhum passo feito ainda. Comece pelo grupo!"
      : n === 3 ? "3 de 3 feitos. O Orbity chegou ao seu celular!"
      : `${n} de 3 ${n === 1 ? "feito" : "feitos"}. Agora ${NEXT[next]}.`;
    const finish = $("[data-access-finish]");
    finish.hidden = n !== 3;
    // A explosão de estrelas só toca quando o último passo acaba de ser marcado.
    finish.classList.toggle("is-quiet", accessBefore === null || accessBefore === 3);
    accessBefore = n;
    $("[data-access-summary]").textContent =
      n === 0 ? "3 passos rápidos: grupo, testador e instalação."
      : n === 3 ? "Acesso liberado. Tudo pronto!"
      : `${n} de 3 passos feitos. Continue de onde parou.`;
    $('[data-todo="acesso"]').classList.toggle("is-done", n === 3);
  }

  accessBoxes.forEach((c) => c.addEventListener("change", () => {
    const done = accessDone();
    c.checked ? done.add(c.dataset.accessStep) : done.delete(c.dataset.accessStep);
    try { localStorage.setItem(ACCESS, JSON.stringify([...done])); } catch {}
    renderAccess();
  }));
  // Depois de abrir o link de um passo, o "já fiz" pisca para lembrar de marcar.
  $$("[data-station-go]", access).forEach((a) => a.addEventListener("click", () => a.closest(".station").classList.add("is-visited")));
  renderAccess();

  if (saved()) showSuccess({ focus: false });
  else go(1, { focus: false });
})();
