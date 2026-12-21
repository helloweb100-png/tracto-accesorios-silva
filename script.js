/* ==========================================================================
   TRACTO ACCESORIOS SILVA — script.js
   Vanilla JS + canvas + CSS 3D. Sin librerías externas.
   Un solo bucle requestAnimationFrame para todo lo ligado al scroll.
   ========================================================================== */
"use strict";

/* ---- Constantes del negocio (el número de WhatsApp vive SOLO aquí) ---- */
const WHATSAPP_NUMBER = "525562882993";
const TEL = "+525562882993";
const TZ = "America/Mexico_City";
const waLink = (texto) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(texto)}`;

/* ---- Utilidades ---- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const root = document.documentElement;
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const safe = (fn) => { try { return fn(); } catch (e) { return null; } };

/* Estado compartido del bucle */
const S = { y: window.scrollY, vh: window.innerHeight, vw: window.innerWidth, sv: 0 };
const tasks = [];
const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

/* ==========================================================================
   CARGADOR (≤ 2.4 s; respaldo CSS aparte)
   ========================================================================== */
safe(() => {
  const loader = $("#loader");
  const pct = $("#loaderPct");
  root.classList.add("lock");
  setTimeout(() => root.classList.remove("lock"), 2300);
  const t0 = performance.now();
  const upd = () => {
    const p = clamp((performance.now() - t0) / 1500);
    if (pct) pct.textContent = `ARRANCANDO MOTOR… ${Math.round(p * 100)}%`;
    if (p < 1) requestAnimationFrame(upd);
  };
  upd();
  const ready = reduce ? 500 : 1600;
  setTimeout(() => root.classList.add("is-ready"), ready);
  setTimeout(() => { if (loader) loader.hidden = true; }, ready + 650);
  setTimeout(() => $$(".gauge").forEach((g) => g.classList.add("on")), reduce ? 100 : 1750);
});

/* ==========================================================================
   WHATSAPP: enlaces, ocultar si no hay número
   ========================================================================== */
safe(() => {
  if (!WHATSAPP_NUMBER) {
    root.classList.add("no-wa");
    const off = $("#formOff");
    if (off) off.hidden = false;
    const btn = $("#formBtn");
    if (btn) btn.hidden = true;
    return;
  }
  $$("[data-wa]").forEach((a) => {
    a.href = waLink(a.dataset.wa);
    a.target = "_blank";
    a.rel = "noopener";
  });
  const fl = $("#waFloat");
  if (fl) {
    setTimeout(() => { fl.classList.add("show"); setTimeout(() => fl.classList.remove("show"), 4000); }, 6000);
  }
});

/* ==========================================================================
   ESTADO ABIERTO / CERRADO + DÍA DE HOY (zona CDMX)
   ========================================================================== */
function mxNow() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date());
  const get = (t) => (parts.find((p) => p.type === t) || {}).value;
  const map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return { d: map[get("weekday")], h: parseInt(get("hour"), 10) % 24, m: parseInt(get("minute"), 10) };
}
function refreshStatus() {
  const { d, h } = mxNow();
  const open = h >= 7 && h < 21;
  $$("[data-status]").forEach((el) => {
    const t = $(".status__t", el);
    el.classList.toggle("is-closed", !open);
    if (t) t.textContent = open ? "Abierto ahora · cierra a las 21:00" : "Cerrado · abrimos a las 7:00";
  });
  $$("#hours li").forEach((li) => li.classList.toggle("is-today", Number(li.dataset.d) === d));
}
safe(() => { refreshStatus(); setInterval(refreshStatus, 60000); });

/* ==========================================================================
   ENCABEZADO, PROGRESO Y MENÚ
   ========================================================================== */
const header = $("#header");
const progress = $("#progress");
tasks.push((dt, s) => {
  if (header) header.classList.toggle("is-scrolled", s.y > 40);
  if (progress) {
    const max = document.documentElement.scrollHeight - s.vh;
    progress.style.transform = `scaleX(${max > 0 ? clamp(s.y / max) : 0})`;
  }
});
safe(() => {
  const burger = $("#burger");
  const menu = $("#menu");
  if (!burger || !menu) return;
  const set = (open) => {
    root.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    menu.setAttribute("aria-hidden", String(!open));
  };
  burger.addEventListener("click", () => set(!root.classList.contains("menu-open")));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
  window.matchMedia("(min-width:1024px)").addEventListener("change", (e) => { if (e.matches) set(false); });
});

/* ==========================================================================
   REVEALS (IntersectionObserver + respaldo por geometría)
   ========================================================================== */
let pending = [];
safe(() => {
  pending = $$(".reveal, .split, .clip");
  if (!("IntersectionObserver" in window)) { pending.forEach((el) => el.classList.add("in")); pending = []; return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
    pending = pending.filter((el) => !el.classList.contains("in"));
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
  pending.forEach((el) => io.observe(el));
});
function revealGeo() {
  if (!pending.length) return;
  const vh = window.innerHeight, vw = window.innerWidth;
  pending.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < vh * 0.92 && r.bottom > 0 && r.left < vw && r.right > 0) el.classList.add("in");
  });
  pending = pending.filter((el) => !el.classList.contains("in"));
}
let geoTick = false;
const geoSoon = () => { if (geoTick) return; geoTick = true; requestAnimationFrame(() => { geoTick = false; revealGeo(); }); };
window.addEventListener("scroll", geoSoon, { passive: true });
window.addEventListener("resize", geoSoon);
window.addEventListener("load", () => { setTimeout(revealGeo, 2000); setTimeout(revealGeo, 4000); });
setTimeout(revealGeo, 2200);

/* ==========================================================================
   MANÓMETROS: marcas
   ========================================================================== */
safe(() => {
  $$(".g-ticks").forEach((g) => {
    const ns = "http://www.w3.org/2000/svg";
    for (let i = 0; i <= 12; i++) {
      const a = ((150 + i * 20) * Math.PI) / 180;
      const l = document.createElementNS(ns, "line");
      const r1 = i % 3 === 0 ? 47.5 : 49;
      l.setAttribute("x1", (60 + r1 * Math.cos(a)).toFixed(2));
      l.setAttribute("y1", (60 + r1 * Math.sin(a)).toFixed(2));
      l.setAttribute("x2", (60 + 52 * Math.cos(a)).toFixed(2));
      l.setAttribute("y2", (60 + 52 * Math.sin(a)).toFixed(2));
      g.appendChild(l);
    }
  });
});

/* ==========================================================================
   PUNTERO (hero, tilt) + spotlight
   ========================================================================== */
window.addEventListener("pointermove", (e) => {
  pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
  pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
}, { passive: true });
window.addEventListener("deviceorientation", (e) => {
  if (e.gamma == null || e.beta == null) return;
  pointer.tx = clamp(e.gamma / 35, -1, 1);
  pointer.ty = clamp((e.beta - 45) / 35, -1, 1);
}, { passive: true });
safe(() => {
  $$(".spot").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    }, { passive: true });
  });
});

/* ==========================================================================
   HERO: carretera infinita en canvas
   ========================================================================== */
const road = safe(() => {
  const c = $("#roadCanvas");
  if (!c || !c.getContext) return null;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  let w = 0, h = 0, dpr = 1, off = 0, boost = 0, visible = true;
  let speedLines = [];
  const mobile = () => window.innerWidth < 768;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = c.clientWidth; h = c.clientHeight;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = mobile() ? 40 : 70;
    speedLines = Array.from({ length: n }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random(), k: 0.5 + Math.random() }));
  }

  function draw(v, dt) {
    const hx = w * 0.5 + pointer.x * w * 0.03;
    const hy = h * 0.44 + pointer.y * h * 0.01;
    const rw = w * (mobile() ? 1.05 : 0.62);
    ctx.clearRect(0, 0, w, h);

    // Cielo
    let g = ctx.createLinearGradient(0, 0, 0, hy);
    g.addColorStop(0, "#05070A"); g.addColorStop(1, "#150a0e");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, hy + 1);
    // Resplandor del horizonte
    g = ctx.createRadialGradient(hx, hy, 0, hx, hy, Math.max(w, h) * 0.62);
    g.addColorStop(0, "rgba(215,25,45,.45)"); g.addColorStop(0.35, "rgba(255,180,0,.18)"); g.addColorStop(1, "rgba(215,25,45,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, hy + 1);
    // Suelo
    ctx.fillStyle = "#07090C"; ctx.fillRect(0, hy, w, h - hy);
    // Asfalto
    g = ctx.createLinearGradient(0, hy, 0, h);
    g.addColorStop(0, "#14181d"); g.addColorStop(1, "#0E1115");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(hx - 1, hy); ctx.lineTo(hx + 1, hy); ctx.lineTo(hx + rw, h); ctx.lineTo(hx - rw, h); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(199,206,214,.32)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(hx - 1, hy); ctx.lineTo(hx - rw, h); ctx.moveTo(hx + 1, hy); ctx.lineTo(hx + rw, h); ctx.stroke();

    // Líneas de velocidad
    const R = Math.max(w, h);
    ctx.lineWidth = 1;
    for (const l of speedLines) {
      l.r += dt * (0.2 + v * 0.9) * (0.3 + l.r * 2.2) * l.k;
      if (l.r > 1.1) { l.r = 0.02 + Math.random() * 0.1; l.a = Math.random() * Math.PI * 2; }
      const r1 = l.r * R, r2 = (l.r + 0.03 + 0.09 * l.r) * R;
      const al = (0.08 + 0.1 * l.k * 0.6) * Math.min(1, l.r * 3);
      ctx.strokeStyle = `rgba(255,255,255,${al.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(hx + Math.cos(l.a) * r1, hy + Math.sin(l.a) * r1 * 0.8);
      ctx.lineTo(hx + Math.cos(l.a) * r2, hy + Math.sin(l.a) * r2 * 0.8);
      ctx.stroke();
    }

    // Guiones de carril
    const N = 14, len = 0.04;
    const lanes = [0, -0.66, 0.66];
    for (const lane of lanes) {
      for (let i = 0; i < N; i++) {
        const t = (i / N + off) % 1;
        const u1 = t * t, t2 = Math.min(1, t + len), u2 = t2 * t2;
        const y1 = hy + (h - hy) * u1, y2 = hy + (h - hy) * u2;
        const x1 = hx + lane * rw * u1, x2 = hx + lane * rw * u2;
        const w1 = rw * 0.014 * u1 + 0.3, w2 = rw * 0.014 * u2 + 0.3;
        ctx.fillStyle = `rgba(244,247,250,${(0.2 + 0.7 * u1).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(x1 - w1, y1); ctx.lineTo(x1 + w1, y1); ctx.lineTo(x2 + w2, y2); ctx.lineTo(x2 - w2, y2); ctx.closePath(); ctx.fill();
      }
    }
    // Postes reflectantes
    const P = 10;
    for (const side of [-1, 1]) {
      for (let i = 0; i < P; i++) {
        const t = (i / P + off * (N / P)) % 1;
        const u = t * t;
        const x = hx + side * rw * 1.16 * u, y = hy + (h - hy) * u;
        const rad = 0.8 + 6.5 * u;
        const col = (i + (side > 0 ? 1 : 0)) % 2 ? "255,180,0" : "255,66,88";
        ctx.fillStyle = `rgba(${col},${(0.12 + 0.18 * u).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x, y - 18 * u, rad * 2.6, 0, 6.283); ctx.fill();
        ctx.fillStyle = `rgba(${col},${(0.5 + 0.5 * u).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x, y - 18 * u, rad, 0, 6.283); ctx.fill();
        ctx.strokeStyle = `rgba(199,206,214,${(0.15 + 0.3 * u).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.5, 2 * u);
        ctx.beginPath(); ctx.moveTo(x, y - 18 * u); ctx.lineTo(x, y + 6 * u); ctx.stroke();
      }
    }
    // Faros
    for (const fx of [0.3, 0.7]) {
      g = ctx.createRadialGradient(w * fx, h * 1.02, 0, w * fx, h * 1.02, h * 0.58);
      g.addColorStop(0, "rgba(255,244,214,.2)"); g.addColorStop(1, "rgba(255,244,214,0)");
      ctx.fillStyle = g; ctx.fillRect(0, hy, w, h - hy);
    }
  }

  const io = "IntersectionObserver" in window ? new IntersectionObserver((en) => { visible = en[0].isIntersecting; }) : null;
  if (io) io.observe(c);
  resize();
  window.addEventListener("resize", () => { resize(); if (reduce) draw(0.32, 0); });
  if (reduce) draw(0.32, 0);

  return {
    update(dt, s) {
      if (reduce || !visible || document.hidden) return;
      boost = lerp(boost, clamp(s.sv / 30) * 1.6, 0.08);
      const v = 0.32 + boost;
      off = (off + dt * v * 0.5) % 1;
      draw(v, dt);
    },
  };
});
if (road) tasks.push((dt, s) => road.update(dt, s));

/* Pila de fotos 3D con tilt */
safe(() => {
  const stack = $("#stack");
  if (!stack) return;
  tasks.push(() => {
    pointer.x = lerp(pointer.x, pointer.tx, 0.06);
    pointer.y = lerp(pointer.y, pointer.ty, 0.06);
    if (reduce) return;
    stack.style.setProperty("--rx", `${(-pointer.y * 8).toFixed(2)}deg`);
    stack.style.setProperty("--ry", `${(pointer.x * 8).toFixed(2)}deg`);
  });
});

/* Cinta de fotos (móvil): avanza sola y también se desliza con el dedo */
safe(() => {
  const ribbon = $(".ribbon");
  const track = $(".ribbon__track");
  if (!ribbon || !track) return;
  let pos = 0, holdUntil = 0;
  const hold = () => { holdUntil = performance.now() + 4000; };
  ["touchstart", "touchend", "pointerdown", "pointerup", "wheel"].forEach((ev) => ribbon.addEventListener(ev, hold, { passive: true }));
  tasks.push((dt, s, now) => {
    if (reduce || !ribbon.clientWidth) return;
    if (now < holdUntil) { pos = ribbon.scrollLeft; return; }
    const r = ribbon.getBoundingClientRect();
    if (r.bottom < 0 || r.top > s.vh) return;
    const half = (track.scrollWidth + 12) / 2;
    pos += dt * 17;
    if (pos >= half) pos -= half;
    ribbon.scrollLeft = pos;
  });
});

/* ==========================================================================
   S1 · CINTA: velocidad extra con el scroll
   ========================================================================== */
safe(() => {
  if (reduce) return;
  const anims = [];
  const grab = () => { $$(".ticker__row").forEach((r) => { const a = r.getAnimations()[0]; if (a) anims.push(a); }); };
  window.addEventListener("load", grab);
  let rate = 1;
  tasks.push((dt, s) => {
    if (!anims.length) return;
    const target = 1 + Math.min(s.sv * 0.12, 4);
    rate = lerp(rate, target, 0.1);
    anims.forEach((a) => { if (Math.abs(a.playbackRate - rate) > 0.02) a.playbackRate = rate; });
  });
});

/* ==========================================================================
   S2 · MANIFIESTO: texto que se enciende
   ========================================================================== */
safe(() => {
  const sec = $("#nosotros");
  const text = $("#manifestText");
  const hex = $("#manifestHex");
  if (!sec || !text) return;
  const words = [];
  const walk = (node, target, k) => {
    node.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach((tok) => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) target.appendChild(document.createTextNode(" "));
          else {
            const s = document.createElement("span");
            s.className = "w" + (k ? " k" : "");
            s.textContent = tok;
            target.appendChild(s);
            words.push(s);
          }
        });
      } else if (n.nodeType === 1) {
        const c = n.cloneNode(false);
        target.appendChild(c);
        walk(n, c, k || n.tagName === "EM");
      }
    });
  };
  const frag = document.createDocumentFragment();
  walk(text, frag, false);
  text.replaceChildren(frag);
  let last = -1;
  tasks.push((dt, s) => {
    const r = sec.getBoundingClientRect();
    if (r.bottom < -50 || r.top > s.vh + 50) return;
    const p = clamp(-r.top / Math.max(1, r.height - s.vh));
    const n = Math.round(p * 1.15 * words.length);
    if (n !== last) { words.forEach((w, i) => w.classList.toggle("on", i < n)); last = n; }
    if (hex) hex.style.setProperty("--rot", `${(p * 120).toFixed(1)}deg`);
  });
});

/* ==========================================================================
   S3 · CATÁLOGO: scroll horizontal fijado (≥1024 px)
   ========================================================================== */
safe(() => {
  const cat = $("#catalogo");
  const track = $("#catTrack");
  if (!cat || !track) return;
  const panels = $$(".panel", track);
  const marks = $$("#catMarks i");
  const count = $("#catCount");
  const mq = window.matchMedia("(min-width:1024px)");
  let pinned = false, dist = 0, cur = 0, active = -1;

  const setActive = (i) => {
    if (i === active) return;
    active = i;
    panels.forEach((p, k) => p.classList.toggle("is-active", k === i));
    const n = Math.min(5, i);
    if (count) count.textContent = String(n + 1).padStart(2, "0");
    marks.forEach((m, k) => m.classList.toggle("on", k <= n));
  };
  function layout() {
    const want = mq.matches && !reduce;
    if (want !== pinned) {
      pinned = want;
      cat.classList.toggle("is-pinned", pinned);
      if (!pinned) { track.style.transform = ""; cat.style.height = ""; panels.forEach((p) => p.style.removeProperty("--pt")); }
      cur = 0;
    }
    if (pinned) {
      dist = Math.max(0, track.scrollWidth - window.innerWidth);
      cat.style.height = `${window.innerHeight + dist}px`;
    }
  }
  layout();
  window.addEventListener("resize", layout);
  window.addEventListener("load", layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);

  /* Flechas (solo cuando el catálogo no está fijado): avanzan un producto */
  const prev = $("#catPrev");
  const next = $("#catNext");
  const pitch = () => (panels[0] ? panels[0].getBoundingClientRect().width + 16 : 1);
  const go = (dir) => track.scrollBy({ left: dir * pitch(), behavior: reduce ? "auto" : "smooth" });
  if (prev) prev.addEventListener("click", () => go(-1));
  if (next) next.addEventListener("click", () => go(1));

  tasks.push((dt, s) => {
    if (pinned) {
      const r = cat.getBoundingClientRect();
      if (r.bottom < -100 || r.top > s.vh + 100) return;
      const p = dist > 0 ? clamp(-r.top / dist) : 0;
      cur = lerp(cur, -p * dist, Math.min(1, dt * 7.5));
      track.style.transform = `translate3d(${cur.toFixed(1)}px,0,0)`;
      let best = 0, bd = 1e9;
      panels.forEach((pn, i) => {
        const b = pn.getBoundingClientRect();
        const c = b.left + b.width / 2;
        const d = Math.abs(c - s.vw / 2);
        if (d < bd) { bd = d; best = i; }
        pn.style.setProperty("--pt", `${clamp((c - s.vw / 2) / s.vw, -1, 1) * -6}%`);
      });
      setActive(best);
    } else {
      const pw = panels[0] ? panels[0].getBoundingClientRect().width + 16 : 1;
      setActive(clamp(Math.round(track.scrollLeft / pw), 0, panels.length - 1));
      if (prev && next) {
        const atStart = track.scrollLeft <= 4;
        const atEnd = track.scrollLeft >= track.scrollWidth - track.clientWidth - 4;
        if (prev.disabled !== atStart) prev.disabled = atStart;
        if (next.disabled !== atEnd) next.disabled = atEnd;
      }
    }
  });
});

/* ==========================================================================
   S4 · BANCO DE PIEZAS: la foto se abre a pantalla completa
   ========================================================================== */
safe(() => {
  const sec = $("#banco");
  const stage = $("#zoomStage");
  if (!sec || !stage) return;
  const pts = $$(".pt", stage);
  const N = pts.length;
  const items = $$("#zoomList li");
  const bg = $("#zoomBg");
  const cta = $("#zoomCta");
  const title = $("#zoomTitle");
  pts.forEach((pt) => { if (parseFloat(pt.style.getPropertyValue("--x")) > 52) pt.classList.add("flip"); });
  let manual = -1, manualUntil = 0;
  const pick = (i) => { manual = i; manualUntil = performance.now() + 4000; };
  pts.forEach((pt, i) => ["mouseenter", "focus", "click"].forEach((ev) => pt.addEventListener(ev, () => pick(i))));
  items.forEach((it, i) => it.addEventListener("click", () => pick(i)));
  let sig = "";
  tasks.push((dt, s, now) => {
    const r = sec.getBoundingClientRect();
    if (r.bottom < -50 || r.top > s.vh + 50) return;
    const p = reduce ? 1 : clamp(-r.top / Math.max(1, r.height - s.vh));
    const mob = s.vw < 768;
    const q = clamp(p / 0.6);
    const e = q * q * (3 - 2 * q);
    if (!reduce) {
      stage.style.setProperty("--s", lerp(mob ? 0.9 : 0.58, 1, e).toFixed(4));
      stage.style.setProperty("--r", `${lerp(mob ? 22 : 42, 0, e).toFixed(1)}px`);
      stage.style.setProperty("--sh", (1 - e).toFixed(3));
      if (bg) { bg.style.setProperty("--bgx", `${(-p * s.vw * 0.55).toFixed(0)}px`); bg.style.setProperty("--bgo", (1 - clamp(p / 0.6)).toFixed(3)); }
      if (title) title.style.setProperty("--to", (p < 0.2 ? 1 - p / 0.2 : 0).toFixed(3));
    }
    const n = reduce ? N : p < 0.55 ? 0 : Math.min(N, Math.floor((p - 0.55) / 0.06) + 1);
    let act = p < 0.55 ? -1 : clamp(Math.floor(((p - 0.55) / 0.45) * N), 0, N - 1);
    if (manual >= 0 && now < manualUntil) act = manual;
    act = Math.min(act, n - 1);
    const k = `${n}|${act}|${p > 0.88}`;
    if (k !== sig) {
      sig = k;
      pts.forEach((pt, i) => { pt.classList.toggle("on", i < n); pt.classList.toggle("active", i === act); });
      items.forEach((it, i) => it.classList.toggle("active", i === act));
      if (cta) cta.classList.toggle("on", p > 0.88);
    }
  });
});

/* ==========================================================================
   S5 · GORRAS: anillo 3D giratorio
   ========================================================================== */
const ringCtl = safe(() => {
  const sec = $("#gorras");
  const ring = $("#ring");
  const scene = $("#scene");
  const ui = $(".cap-ui__info");
  if (!sec || !ring || !scene || reduce) return null;
  sec.classList.add("is-3d");
  const caps = $$(".cap", ring);
  const N = caps.length, STEP = 360 / N;
  const name = $("#capName"), desc = $("#capDesc"), cta = $("#capCta"), ctaT = $("#capCtaT");
  let angle = 0, target = null, dragging = false, hover = false, pauseUntil = 0, front = -1, visible = false;
  let startX = 0, startA = 0, swapT = 0;

  const paint = (c) => {
    name.textContent = c.dataset.brand;
    desc.textContent = c.dataset.desc;
    ctaT.textContent = `Quiero mi gorra ${c.dataset.brand}`;
    cta.dataset.wa = `Hola, me interesa la gorra ${c.dataset.brand}.`;
    if (WHATSAPP_NUMBER) cta.href = waLink(cta.dataset.wa);
  };
  const setFront = (i, instant) => {
    if (i === front) return;
    front = i;
    if (instant) { paint(caps[i]); return; }
    ui.classList.add("swap");
    clearTimeout(swapT);
    swapT = setTimeout(() => { paint(caps[i]); ui.classList.remove("swap"); }, 180);
  };
  setFront(0, true);

  const step = (dir) => {
    const base = target !== null ? target : Math.round(angle / STEP) * STEP;
    target = base + dir * STEP;
    pauseUntil = performance.now() + 6000;
  };
  $("#capPrev").addEventListener("click", () => step(-1));
  $("#capNext").addEventListener("click", () => step(1));
  scene.addEventListener("mouseenter", () => { hover = true; });
  scene.addEventListener("mouseleave", () => { hover = false; });
  $("#capUi").addEventListener("focusin", () => { hover = true; });
  $("#capUi").addEventListener("focusout", () => { hover = false; });
  scene.addEventListener("pointerdown", (e) => {
    dragging = true; target = null; startX = e.clientX; startA = angle;
    scene.classList.add("grabbing");
    try { scene.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
  });
  scene.addEventListener("pointermove", (e) => { if (dragging) angle = startA - (e.clientX - startX) * 0.35; });
  const end = () => {
    if (!dragging) return;
    dragging = false; scene.classList.remove("grabbing");
    target = Math.round(angle / STEP) * STEP;
    pauseUntil = performance.now() + 6000;
  };
  scene.addEventListener("pointerup", end);
  scene.addEventListener("pointercancel", end);
  if ("IntersectionObserver" in window) new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { rootMargin: "100px" }).observe(sec);
  else visible = true;

  return {
    update(dt, s, now) {
      if (!visible) return;
      if (target !== null) {
        angle += (target - angle) * Math.min(1, dt * 6);
        if (Math.abs(target - angle) < 0.15) { angle = target; target = null; }
      } else if (!dragging && !hover && now > pauseUntil) {
        angle += (14 + clamp(s.sv * 0.35, 0, 40)) * dt;
      }
      ring.style.transform = `rotateY(${(-angle).toFixed(2)}deg)`;
      caps.forEach((c, i) => {
        const cs = Math.cos(((i * STEP - angle) * Math.PI) / 180);
        const k = (cs + 1) / 2;
        c.style.opacity = (0.35 + 0.65 * k).toFixed(3);
        c.style.filter = `brightness(${(0.45 + 0.55 * k).toFixed(3)})`;
      });
      setFront(((Math.round(angle / STEP) % N) + N) % N);
    },
  };
});
if (ringCtl) tasks.push((dt, s, now) => ringCtl.update(dt, s, now));

/* ==========================================================================
   S6 · COLGANTES: parallax por columnas
   ========================================================================== */
safe(() => {
  const sec = $("#colgantes");
  const cols = $$(".pcol");
  if (!sec || !cols.length || reduce) return;
  tasks.push((dt, s) => {
    const r = sec.getBoundingClientRect();
    if (r.bottom < -50 || r.top > s.vh + 50) return;
    if (s.vw < 768) { cols.forEach((c) => { c.style.transform = ""; }); return; }
    const p = clamp((s.vh - r.top) / (s.vh + r.height));
    cols.forEach((c) => { c.style.transform = `translate3d(0,${(p * Number(c.dataset.px)).toFixed(1)}px,0)`; });
  });
});

/* ==========================================================================
   S7 · RUTA: el camino se dibuja y el emblema viaja
   ========================================================================== */
safe(() => {
  const body = $("#routeBody");
  if (!body) return;
  const roads = $$(".road", body).map((el) => {
    const path = $(".road-line", el);
    const [vw, vh] = el.dataset.vb.split(" ").map(Number);
    return { el, path, vw, vh, L: path.getTotalLength(), marker: $(".marker", el) };
  });
  const stops = $$(".stop", body);
  let sig = "";
  tasks.push((dt, s) => {
    const r = body.getBoundingClientRect();
    if (r.bottom < -100 || r.top > s.vh + 100) return;
    const p = reduce ? 1 : clamp((s.vh * 0.72 - r.top) / (r.height * 0.9));
    roads.forEach((rd) => {
      if (!rd.el.offsetParent) return;
      const W = rd.el.clientWidth, H = rd.el.clientHeight;
      rd.path.style.strokeDashoffset = String((1 - p).toFixed(4));
      const d = p * rd.L;
      const a = rd.path.getPointAtLength(d);
      const b = rd.path.getPointAtLength(Math.min(rd.L, d + 3));
      const c = rd.path.getPointAtLength(Math.max(0, d - 3));
      const x = (a.x / rd.vw) * W, y = (a.y / rd.vh) * H;
      const dx = ((b.x - c.x) / rd.vw) * W, dy = ((b.y - c.y) / rd.vh) * H;
      const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
      rd.marker.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${ang.toFixed(1)}deg)`;
    });
    const k = stops.map((st) => (p >= Number(st.dataset.at) - 0.04 ? 1 : 0)).join("");
    if (k !== sig) { sig = k; stops.forEach((st, i) => st.classList.toggle("lit", k[i] === "1")); }
  });
});

/* ==========================================================================
   S11 · FOOTER: palabra que se llena
   ========================================================================== */
safe(() => {
  const foot = $("#footer");
  const word = $("#footWord");
  if (!foot || !word) return;
  tasks.push((dt, s) => {
    const r = foot.getBoundingClientRect();
    if (r.top > s.vh) return;
    const p = clamp((s.vh - r.top) / (r.height * 0.9));
    word.style.setProperty("--f", `${(p * 100).toFixed(1)}%`);
  });
  $("#toTop").addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));
});

/* ==========================================================================
   FORMULARIO → WHATSAPP
   ========================================================================== */
safe(() => {
  const form = $("#form");
  if (!form) return;
  const msg = $("#formMsg");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nombre = form.nombre.value.trim();
    const field = form.nombre.closest(".field");
    msg.className = "form__msg";
    if (!nombre) {
      field.classList.add("invalid");
      msg.textContent = "Dinos tu nombre para armar tu pedido.";
      form.nombre.focus();
      return;
    }
    field.classList.remove("invalid");
    if (!WHATSAPP_NUMBER) { msg.textContent = `Escríbenos por teléfono: ${TEL.replace("+52", "")}`; return; }
    const unidad = form.unidad.value;
    const needs = $$("input[name=need]:checked", form).map((i) => i.value);
    const extra = form.mensaje.value.trim();
    const partes = [`Hola, soy ${nombre}.`];
    if (unidad !== "Aún no lo sé") partes.push(`Manejo ${unidad}.`);
    partes.push(`Busco: ${needs.length ? needs.join(", ") : "una pieza (te cuento por aquí)"}.`);
    if (extra) partes.push(extra);
    partes.push("(Los vi en su página web.)");
    window.open(waLink(partes.join(" ")), "_blank", "noopener");
    msg.classList.add("ok");
    msg.textContent = "Listo, se abrió tu WhatsApp.";
  });
  form.nombre.addEventListener("input", () => form.nombre.closest(".field").classList.remove("invalid"));
  const copy = $("#copyAddr");
  if (copy) copy.addEventListener("click", async () => {
    const txt = "Real de San Martín No. 92, Col. Reynosa, Alcaldía Azcapotzalco, C.P. 02200, Ciudad de México";
    try { await navigator.clipboard.writeText(txt); copy.textContent = "¡Dirección copiada!"; }
    catch (err) { copy.textContent = "Selecciónala y cópiala"; }
    setTimeout(() => { copy.textContent = "Copiar dirección"; }, 2500);
  });
});

/* ==========================================================================
   VISOR DE FOTOS: al tocar una foto de producto se abre completa
   ========================================================================== */
safe(() => {
  const box = $("#lightbox");
  const big = $("#lbImg");
  const cap = $("#lbCap");
  const closeBtn = $("#lbClose");
  if (!box || !big || !closeBtn) return;
  const PHOTO = ".panel__media .shot, .piel .shot, .hero__stack .shot, .cap__img";
  let back = null, openedAt = 0;

  const open = (frame) => {
    const im = $("img", frame);
    if (!im) return;
    big.src = im.currentSrc || im.src;
    big.alt = im.alt || "";
    cap.textContent = im.alt || "";
    back = document.activeElement;
    openedAt = performance.now();
    box.hidden = false;
    closeBtn.focus({ preventScroll: true });
  };
  const close = () => {
    if (box.hidden) return;
    box.hidden = true;
    big.removeAttribute("src");
    if (back && back.focus) back.focus({ preventScroll: true });
    back = null;
  };

  /* Clic o toque normal (en el anillo 3D de gorras se maneja aparte, para no confundirlo con arrastrar) */
  document.addEventListener("click", (e) => {
    const frame = e.target.closest(PHOTO);
    if (!frame || frame.closest(".gorras.is-3d .scene")) return;
    open(frame);
  });
  const scene = $("#scene");
  if (scene) {
    let down = null;
    scene.addEventListener("pointerdown", (e) => {
      const frame = e.button === 0 ? e.target.closest(".cap__img") : null;
      down = frame ? { frame, x: e.clientX, y: e.clientY, t: performance.now() } : null;
    });
    scene.addEventListener("pointerup", (e) => {
      const d = down;
      down = null;
      if (!d || !scene.closest(".gorras.is-3d")) return;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || performance.now() - d.t > 700) return;
      open(d.frame);
    });
  }

  /* Cerrar: botón, tocar fuera de la foto o Escape */
  closeBtn.addEventListener("click", close);
  box.addEventListener("click", (e) => {
    if (performance.now() - openedAt < 350) return;
    if (!e.target.closest("img, figcaption, .lightbox__close")) close();
  });
  box.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });
  document.addEventListener("keydown", (e) => {
    if (box.hidden) return;
    if (e.key === "Escape") close();
    else if (e.key === "Tab") { e.preventDefault(); closeBtn.focus({ preventScroll: true }); }
  });
});

/* ==========================================================================
   BUCLE ÚNICO
   ========================================================================== */
let lastT = performance.now(), lastY = window.scrollY, lastGeo = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  S.y = window.scrollY; S.vh = window.innerHeight; S.vw = window.innerWidth;
  const dy = S.y - lastY;
  lastY = S.y;
  S.sv = lerp(S.sv, Math.abs(dy), 0.15);
  for (const t of tasks) { try { t(dt, S, now); } catch (e) { /* una tarea rota no detiene el resto */ } }
  if (pending.length && (dy !== 0 || now - lastGeo > 500)) { lastGeo = now; revealGeo(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
