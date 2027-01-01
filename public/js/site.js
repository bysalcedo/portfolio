// Aparicion de cada parte de seccion, una sola vez; nunca deja contenido oculto.
(() => {
  const targets = document.querySelectorAll('[data-reveal]');
  if (!targets.length) return;
  if (!('IntersectionObserver' in window)) { targets.forEach((el) => el.classList.add('is-in')); return; }
  // Lo que ya esta en pantalla sube en cuanto corre el script, sin esperar al primer callback.
  targets.forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('is-in'); });
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
  targets.forEach((el) => io.observe(el));
  addEventListener('load', () => setTimeout(() => {
    targets.forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('is-in'); });
  }, 2500));
})();

// Pie: que servidor ha entregado esta pagina (/served-by.json en el mismo origen:
// nginx en un pod de Ebro, o worker/index.js en el edge de Cloudflare).
(() => {
  const foot = document.querySelector('[data-served]');
  if (!foot) return;
  fetch('/served-by.json', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((d) => {
      if (!d.pod || !d.node) return;
      foot.textContent = foot.dataset.served.replace('{pod}', d.pod).replace('{node}', d.node);
    })
    .catch(() => {});
})();

// Tarjeta en vivo: pregunta a Ebro aunque la web la sirva otro sitio, y mide la respuesta.
// Si Ebro no contesta en 3 s, lo dice en vez de quedarse en blanco.
(() => {
  const card = document.querySelector('[data-live-src]');
  if (!card) return;
  const set = (k, v) => card.querySelectorAll(`[data-live="${k}"]`).forEach((el) => { el.textContent = v; });
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 3000);
  const t0 = performance.now();
  fetch(card.dataset.liveSrc, { cache: 'no-store', mode: 'cors', signal: ctl.signal })
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((d) => {
      if (!d.pod || !d.node) return Promise.reject();
      set('ms', String(Math.round(performance.now() - t0)));
      set('pod', d.pod);
      set('node', d.node);
    })
    .catch(() => {
      set('pod', '-');
      set('node', '-');
      set('comment', card.dataset.liveOffline);
    })
    .finally(() => clearTimeout(timer));
})();

// Tarjeta en vivo: los comandos se escriben solos, una vez. El texto ya esta en el HTML: aqui solo se
// va descubriendo. Con movimiento reducido se queda como llega.
(() => {
  const term = document.querySelector('[data-typing]');
  if (!term) return;
  const done = () => { term.classList.remove('is-typing'); term.removeAttribute('data-typing'); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) { done(); return; }
  term.classList.add('is-typing');
  const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
  const type = async (el) => {
    const text = el.textContent;
    const typed = document.createElement('span');
    const rest = document.createElement('span');
    typed.className = 'typed';
    rest.className = 'rest';
    el.replaceChildren(typed, rest);
    for (let i = 0; i <= text.length; i++) {
      typed.textContent = text.slice(0, i);
      rest.textContent = text.slice(i);
      await wait(28 + Math.random() * 34);
    }
    el.textContent = text;
  };
  const run = async () => {
    for (const step of term.querySelectorAll('[data-step]')) {
      const cmd = step.querySelector('[data-type]');
      if (cmd) { const t = type(cmd); step.classList.add('is-on'); await t; }
      else { step.classList.add('is-on'); await wait(320); }
    }
    done();
  };
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); run(); }
  }, { threshold: 0.2 });
  io.observe(term);
})();

// Indice de casos: filtro por tema. Sin JS no se ve (html.js en global.css) y salen todos.
(() => {
  const bar = document.querySelector('[data-filters]');
  if (!bar) return;
  const buttons = [...bar.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('[data-kind]')];
  const status = bar.querySelector('[data-filter-status]');
  const root = document.documentElement;
  let current = 0;
  bar.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-filter]');
    if (!btn) return;
    const apply = () => {
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      const kind = btn.dataset.filter;
      cards.forEach((c) => { c.hidden = Boolean(kind) && c.dataset.kind !== kind; });
      status.textContent = status.dataset.filterStatus.replace('{n}', String(cards.filter((c) => !c.hidden).length));
    };
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { apply(); return; }
    // Cada tarjeta lleva nombre solo mientras dura: las que se quedan viajan a su nuevo sitio. La pagina
    // queda fuera de la captura, porque lo capturado no recibe clics y se perderian los seguidos.
    root.style.viewTransitionName = 'none';
    const turn = ++current;
    cards.forEach((c, i) => { c.style.viewTransitionName = `case-${i}`; });
    const vt = document.startViewTransition(apply);
    vt.ready.catch(() => {});
    vt.finished.finally(() => { if (turn === current) [root, ...cards].forEach((el) => { el.style.viewTransitionName = ''; }); });
  });
})();

// Foco de luz de las tarjetas: posicion del puntero respecto a cada una, una vez por fotograma.
(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.querySelectorAll('.cards').forEach((grid) => {
    const cards = [...grid.querySelectorAll('.card')];
    let frame = 0;
    let x = 0;
    let y = 0;
    grid.addEventListener('pointermove', (ev) => {
      x = ev.clientX;
      y = ev.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rects = cards.map((c) => c.getBoundingClientRect());
        cards.forEach((c, i) => {
          c.style.setProperty('--mx', `${Math.round(x - rects[i].left)}px`);
          c.style.setProperty('--my', `${Math.round(y - rects[i].top)}px`);
        });
        grid.classList.add('is-lit');
      });
    });
  });
})();

// Indice del articulo: marca el apartado que se esta leyendo.
(() => {
  const links = [...document.querySelectorAll('[data-toc] a')];
  const heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  if (!links.length || heads.includes(null)) return;
  let frame = 0;
  const mark = () => {
    frame = 0;
    const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const at = end ? heads.length - 1 : Math.max(0, heads.findLastIndex((h) => h.getBoundingClientRect().top < innerHeight * 0.3));
    links.forEach((a, i) => { if (i === at) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
  };
  addEventListener('scroll', () => { frame ||= requestAnimationFrame(mark); }, { passive: true });
  mark();
})();

// Cifras de la portada: cuentan hasta su valor al aparecer. El valor ya esta en el HTML; si se ven
// nada mas cargar no se tocan, para que no salten.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const text = e.target.textContent;
      const goal = parseInt(text, 10);
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, Math.max(0, now - t0) / 900);
        e.target.textContent = p < 1 ? text.replace(/^\d+/, String(Math.round(goal * (1 - (1 - p) ** 3)))) : text;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  });
  document.querySelectorAll('[data-count]').forEach((el) => {
    if (parseInt(el.textContent, 10) > 0 && el.getBoundingClientRect().top > innerHeight) io.observe(el);
  });
})();
