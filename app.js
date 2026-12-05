// Interações e animações da landing page dos testadores do Orbity.
// Valores de tempo e cor vêm de tokens.css (ODS); com movimento reduzido, nada se move.
(() => {
  document.documentElement.classList.add("js");
  const root = getComputedStyle(document.documentElement);
  const token = (name) => root.getPropertyValue(`--${name}`).trim();
  const msToken = (name) => parseFloat(token(name)) || 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

  /* ---------- Céu: motion.ambient.* (uma estrela por célula, cintilar 2,6–7 s, estrela cadente a cada 7 s) ---------- */
  const canvas = $(".sky");
  const ctx = canvas.getContext("2d");
  const colors = [token("color-on-surface"), token("color-on-surface-variant"), token("color-focus")];
  const cell = Number(token("motion-ambient-star-cell")) || 36;
  const twMin = msToken("motion-twinkle-min"), twMax = msToken("motion-twinkle-max");
  const shootEvery = msToken("motion-ambient-shooting-every"), shootDur = msToken("motion-ambient-shooting-duration");
  let stars = [], shooting = null, lastShot = 0, w = 0, h = 0, dpr = 1, scrollY = 0;

  function buildSky() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.width = innerWidth * dpr;
    h = canvas.height = innerHeight * dpr;
    stars = [];
    for (let y = 0; y < innerHeight; y += cell) {
      for (let x = 0; x < innerWidth; x += cell) {
        if (Math.random() > 0.38) continue;
        stars.push({
          x: (x + Math.random() * cell) * dpr,
          y: (y + Math.random() * cell) * dpr,
          r: (Math.random() * 1.1 + 0.4) * dpr,
          c: colors[Math.random() < 0.7 ? 0 : Math.random() < 0.6 ? 1 : 2],
          period: twMin + Math.random() * (twMax - twMin),
          phase: Math.random() * Math.PI * 2,
          depth: Math.random() * 0.5 + 0.1,
        });
      }
    }
  }

  function drawSky(t) {
    ctx.clearRect(0, 0, w, h);
    for (const s of stars) {
      const a = reduce.matches ? 0.7 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin((t / s.period) * Math.PI * 2 + s.phase));
      const y = (((s.y - scrollY * s.depth * dpr) % h) + h) % h;
      ctx.globalAlpha = a;
      ctx.fillStyle = s.c;
      ctx.beginPath();
      ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!reduce.matches) {
      if (!shooting && t - lastShot > shootEvery) {
        lastShot = t;
        shooting = { t0: t, x: Math.random() * w * 0.7 + w * 0.2, y: Math.random() * h * 0.4 };
      }
      if (shooting) {
        const p = (t - shooting.t0) / shootDur;
        if (p >= 1) shooting = null;
        else {
          const len = 140 * dpr, dx = -420 * dpr * p, dy = 220 * dpr * p;
          const x = shooting.x + dx, y = shooting.y + dy;
          const g = ctx.createLinearGradient(x, y, x + len, y - len * 0.52);
          g.addColorStop(0, colors[0]);
          g.addColorStop(1, "transparent");
          ctx.globalAlpha = Math.sin(p * Math.PI);
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.5 * dpr;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + len, y - len * 0.52);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
    if (!reduce.matches) requestAnimationFrame(drawSky);
  }
  buildSky();
  requestAnimationFrame(drawSky);
  addEventListener("resize", () => { buildSky(); if (reduce.matches) drawSky(0); });
  reduce.addEventListener("change", () => requestAnimationFrame(drawSky));

  /* ---------- Rolagem: barra de progresso, aba ativa, parallax do céu, linha dos passos ---------- */
  const bar = $(".scroll-progress");
  function onScroll() {
    scrollY = window.scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty("--scroll", max > 0 ? scrollY / max : 0);
    if (reduce.matches) drawSky(0);
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Menu em telas estreitas: abre e fecha, fecha com Esc, ao escolher um link ou ao tocar fora.
  const menuBtn = $(".menu-toggle");
  const menu = $("#menu");
  function setMenu(open) {
    menu.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", open);
    menuBtn.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
  }
  menuBtn.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("is-open")) { setMenu(false); menuBtn.focus(); }
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".topbar")) setMenu(false); });

  const navLinks = $$('.nav a[href^="#"]');
  const sections = navLinks.map((a) => $(a.getAttribute("href")));
  const navObserver = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      navLinks.forEach((a) => {
        const on = a.getAttribute("href") === `#${e.target.id}`;
        a.classList.toggle("is-active", on);
        on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
      });
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => s && navObserver.observe(s));

  /* ---------- Revelação ao entrar na tela e contadores ---------- */
  const revealObserver = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("is-in");
      revealObserver.unobserve(e.target);
      $$("[data-count]", e.target).forEach(countUp);
    }
  }, { threshold: 0.15 });
  $$(".reveal").forEach((el) => revealObserver.observe(el));

  function countUp(el) {
    const end = Number(el.dataset.count);
    if (reduce.matches || end === 0) { el.textContent = end; return; }
    const dur = msToken("motion-duration-medium") * 4, t0 = performance.now();
    const ease = (p) => 1 - Math.pow(1 - p, 3);
    (function frame(t) {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(end * ease(p));
      if (p < 1) requestAnimationFrame(frame);
    })(t0);
  }

  /* ---------- Parallax do planeta e inclinação do celular ---------- */
  const orbit = $("[data-parallax]");
  const phone = $(".phone");
  addEventListener("pointermove", (e) => {
    if (reduce.matches || e.pointerType !== "mouse") return;
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    orbit.style.setProperty("--px", x * 2);
    orbit.style.setProperty("--py", y * 2);
    const r = phone.getBoundingClientRect();
    const px = (e.clientX - (r.left + r.width / 2)) / innerWidth, py = (e.clientY - (r.top + r.height / 2)) / innerHeight;
    phone.style.setProperty("--tilt-x", (px * 10).toFixed(2));
    phone.style.setProperty("--tilt-y", (-py * 8).toFixed(2));
  }, { passive: true });

  /* ---------- Abas da demonstração (teclado: setas, Home, End) ---------- */
  const tabs = $$('[role="tab"]');
  function selectTab(tab, focus = false) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      $(`#${t.getAttribute("aria-controls")}`).hidden = !on;
    });
    $$(".phone__nav span").forEach((n) => n.classList.toggle("is-active", n.dataset.nav === tab.id));
    if (focus) tab.focus();
    if (tab.id === "tab-conquistas") pendingUnlocks.splice(0).forEach((b) => b.classList.add("just-unlocked"));
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => selectTab(t));
    t.addEventListener("keydown", (e) => {
      const keys = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      selectTab(tabs[(keys[e.key] + tabs.length) % tabs.length], true);
    });
  });

  /* ---------- Toast de conquista (motion.toast.visible) e desbloqueio ---------- */
  const toast = $(".toast");
  const pendingUnlocks = [];
  let toastTimer;
  function unlock(key, name) {
    const badge = $(`[data-badge="${key}"]`);
    if (!badge || badge.classList.contains("is-unlocked")) return;
    badge.classList.add("is-unlocked");
    pendingUnlocks.push(badge);
    $(".toast__name", toast).textContent = name;
    toast.classList.remove("is-leaving");
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add("is-leaving");
      setTimeout(() => (toast.hidden = true), msToken("motion-duration-medium"));
    }, msToken("motion-toast-visible"));
  }

  /* ---------- Tarefas: círculo de concluir + barra de progresso ---------- */
  const checks = $$("#tela-tarefas .check");
  const prog = $("[data-progress]");
  function updateTasks() {
    const done = checks.filter((c) => c.getAttribute("aria-pressed") === "true").length;
    const pct = Math.round((done / checks.length) * 100);
    $(".progress__count", prog).textContent = `${done} / ${checks.length}`;
    $(".progress__pct", prog).textContent = `${pct}%`;
    $(".progress__fill", prog).style.setProperty("--value", pct);
    $(".progress__track", prog).setAttribute("aria-valuenow", pct);
    if (done === checks.length) unlock("tarefas", "Dia completo");
  }
  checks.forEach((c) => c.addEventListener("click", () => {
    const on = c.getAttribute("aria-pressed") !== "true";
    c.setAttribute("aria-pressed", on);
    c.closest(".task").classList.toggle("is-done", on);
    updateTasks();
  }));

  /* ---------- Rotinas: dias ---------- */
  const days = $$("#tela-rotinas .days input");
  const sum = $(".routine__sum");
  days.forEach((d) => d.addEventListener("change", () => {
    const n = days.filter((x) => x.checked).length;
    sum.innerHTML = n === 0 ? "Escolha ao menos um dia" : n === 7 ? "<strong>Todos os dias</strong>" : `<strong>${n} ${n === 1 ? "dia" : "dias"}</strong> por semana`;
    if (n >= 5) unlock("rotina", "Semana montada");
  }));

  /* ---------- Modo foco: anel que esvazia (demonstração 60× mais rápida) ---------- */
  const focus = $(".focus");
  const timeEl = $(".focus__time");
  const phaseEl = $(".focus__phase");
  const startBtn = $(".focus__start");
  const modes = $$(".focus__modes .pill");
  let total = 25 * 60, left = total, timer = null;
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  function renderFocus() {
    timeEl.textContent = fmt(left);
    focus.style.setProperty("--focus", 1 - left / total);
  }
  function setRunning(run) {
    focus.classList.toggle("is-running", run);
    $("span", startBtn).textContent = run ? "Pausar" : left < total ? "Continuar" : "Iniciar foco";
    $("svg path", startBtn).setAttribute("d", run ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5v14l11-7z");
  }
  startBtn.addEventListener("click", () => {
    if (timer) { clearInterval(timer); timer = null; setRunning(false); return; }
    if (left === 0) left = total;
    setRunning(true);
    timer = setInterval(() => {
      left = Math.max(0, left - 60);
      renderFocus();
      if (left === 0) {
        clearInterval(timer); timer = null;
        phaseEl.textContent = "Ciclo concluído! Hora da pausa";
        setRunning(false);
        $("span", startBtn).textContent = "Recomeçar";
        unlock("foco", "Primeiro foco");
      }
    }, 1000);
  });
  modes.forEach((m) => m.addEventListener("click", () => {
    modes.forEach((x) => x.setAttribute("aria-checked", x === m));
    clearInterval(timer); timer = null;
    total = left = Number(m.dataset.min) * 60;
    phaseEl.textContent = "Foco · ciclo 1";
    renderFocus(); setRunning(false);
  }));
  renderFocus();

  /* ---------- Jornada: constelação de 14 estrelas ---------- */
  const svgNS = "http://www.w3.org/2000/svg";
  const pts = [[30,150],[80,95],[130,130],[175,70],[225,110],[270,45],[320,90],[365,150],[410,110],[455,165],[505,120],[550,60],[600,100],[665,40]];
  const group = $(".constellation__stars");
  const line = $(".constellation__line");
  const starEls = pts.map(([x, y], i) => {
    const g = document.createElementNS(svgNS, "g");
    g.setAttribute("class", "star");
    g.innerHTML = `<circle class="core" cx="${x}" cy="${y}" r="7"/><text x="${x}" y="${y + 30}">${i + 1}</text>`;
    group.append(g);
    return g;
  });
  const range = $("#dia");
  const out = $("#dia-out");
  const msg = $(".journey__msg");
  const messages = {
    1: "<strong>Dia 1.</strong> Você entra no grupo, vira testador e instala o Orbity pela Play Store. Primeira estrela acesa!",
    3: "<strong>Dia 3.</strong> Hora de criar suas tarefas e montar uma rotina de verdade.",
    5: "<strong>Dia 5.</strong> Experimente o modo foco numa sessão de estudo.",
    7: "<strong>Dia 7.</strong> Metade do caminho. Se algo estiver estranho, conta pra gente.",
    10: "<strong>Dia 10.</strong> Sua constelação já tem forma. Continue com o app instalado.",
    13: "<strong>Dia 13.</strong> Falta pouco. Esse é um bom momento para mandar seu feedback.",
    14: "<strong>Dia 14.</strong> Missão cumprida! Com no mínimo 12 testadores, o Orbity pode pedir acesso à produção.",
  };
  function renderJourney() {
    const d = Number(range.value);
    out.value = d;
    range.style.setProperty("--fill", ((d - 1) / 13) * 100);
    starEls.forEach((s, i) => {
      s.classList.toggle("is-lit", i < d);
      s.classList.toggle("is-today", i === d - 1);
      s.querySelector(".core").setAttribute("r", i < d ? 9 : 6);
    });
    line.setAttribute("points", pts.slice(0, d).map((p) => p.join(",")).join(" "));
    const key = Math.max(...Object.keys(messages).map(Number).filter((k) => k <= d));
    msg.innerHTML = messages[key];
  }
  range.addEventListener("input", renderJourney);
  renderJourney();
  // Ao aparecer, a jornada avança sozinha até o dia 14 (só uma vez, e não com movimento reduzido).
  const journeyObs = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    journeyObs.disconnect();
    if (reduce.matches) return;
    let d = 1;
    const id = setInterval(() => {
      if (document.activeElement === range || ++d > 14) return clearInterval(id);
      range.value = d; renderJourney();
    }, msToken("motion-duration-medium") * 1.2);
  }, { threshold: 0.5 });
  journeyObs.observe($(".journey"));

  /* ---------- FAQ: altura animada ---------- */
  $$(".faq details").forEach((d) => {
    const summary = $("summary", d), body = $(".faq__body", d);
    summary.addEventListener("click", (e) => {
      if (reduce.matches) return;
      e.preventDefault();
      const dur = msToken("motion-duration-medium");
      const opts = { duration: dur, easing: token("motion-easing-standard") };
      if (d.open) {
        body.animate([{ height: `${body.offsetHeight}px`, opacity: 1 }, { height: "0px", opacity: 0 }], opts).onfinish = () => (d.open = false);
      } else {
        d.open = true;
        body.animate([{ height: "0px", opacity: 0 }, { height: `${body.offsetHeight}px`, opacity: 1 }], opts);
      }
    });
  });

  /* ---------- Copiar e-mail + snackbar ---------- */
  const snack = $(".snackbar");
  let snackTimer;
  function showSnack(text) {
    $(".snackbar__msg", snack).textContent = text;
    snack.hidden = false;
    clearTimeout(snackTimer);
    snackTimer = setTimeout(() => (snack.hidden = true), msToken("motion-toast-visible"));
  }
  $$("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
      showSnack(b.dataset.copyMsg || "E-mail copiado. É só colar no seu app de e-mail.");
    } catch {
      showSnack(`${b.dataset.copyLabel || "Nosso e-mail"}: ${b.dataset.copy}`);
    }
  }));
})();
