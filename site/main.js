(() => {
  const D = document, R = D.documentElement, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const $ = (s, e = D) => e.querySelector(s), $$ = (s, e = D) => [...e.querySelectorAll(s)];
  const B = x => Math.max(0, Math.min(1, x)), k = (t, a, b) => { const x = B((t - a) / (b - a)); return x * x * (3 - 2 * x); };
  R.classList.add('js');
  /* ---- Version légère : images fixes quand la connexion ne suit pas ----
     Décidée avant tout téléchargement si le navigateur connaît le débit, sinon au bout de 4 s d'attente.
     Pour la voir à la demande : ajouter #leger à l'adresse. */
  const memo = v => { try { return v ? sessionStorage.setItem('leger', v) : sessionStorage.getItem('leger'); } catch { return null; } };
  const reseau = navigator.connection;
  const lente = () => location.hash === '#leger' || memo() === '1' || !!reseau && (reseau.saveData || /2g|3g/.test(reseau.effectiveType || '') || reseau.downlink > 0 && reseau.downlink < 1.5);
  let leger = lente();
  const allege = () => {
    leger = true; R.classList.add('leger'); $$('.recit').forEach(e => { e.style.background = ''; });
    $$('.ouvert').forEach(i => i.remove());
    $$('img[srcset]').forEach(i => { if (i.loading === 'lazy' && !i.complete) { i.removeAttribute('srcset'); if (/bureau/.test(i.getAttribute('src')) && !window.APERCU) i.src = innerWidth < 700 ? '/images/bureau-photo-700.webp' : '/images/bureau-photo.webp'; } });
  };
  const charge3D = () => new Promise(ok => {
    if (window.Scene3D) return ok(true); const c = $('#scene'); if (!c || !c.dataset.src) return ok(false);
    const s = D.createElement('script'), t = setTimeout(() => { memo('1'); s.remove(); ok(false); }, 4000);
    s.src = c.dataset.src; s.onload = () => { clearTimeout(t); ok(!!window.Scene3D); }; s.onerror = () => { clearTimeout(t); ok(false); }; D.head.append(s);
  });

  const lenis = window.Lenis && !calme && !leger ? new Lenis({ lerp: .11 }) : null;
  const vu = (b, m = 0) => b.bottom > -m && b.top < innerHeight + m;
  const avance = (b, h) => B(-b.top / (b.height - h)); // 0..1 dans une section épinglée

  /* ---- 3D : premier écran et récit de réparation ---- */
  let api = null, toile = null, foyer = null;
  // La 3D est logée dans le bloc qu'elle illustre : c'est le navigateur qui la déplace au défilement, sans rattrapage ni saut
  const loge = (c, hote) => { const e = hote || foyer; if (c.parentNode !== e) { e.prepend(c); c.classList.toggle('logee', !!hote); } };
  function trois() {
    const c = $('#scene'), H = $('#hero'), Q = $('#recit'); if (!c) return;
    if (c !== toile) { toile = c; foyer = c.parentNode; api = window.Scene3D ? Scene3D(c, false) : null; if (api && H?.dataset.modele) api.forcer(H.dataset.modele); }
    if (!api) { allege(); return; }
    const li = Q ? $$('li', Q) : [], cadre = Q && $('.recit-fixe', Q), rep = Q && $('.reperes', Q), rA = Q ? $$('.reperes a', Q) : [], fil = Q && $('.fil i', Q), S = [.055, .33, .5, .605, .8]; let act = -1, doux = null, cle = '', P = []; const o = {};
    // Téléphone : la console se place et se réduit dans l'espace libre entre le menu et le texte de l'étape
    const place = (e, h) => { const haut = 84, libre = Math.max(120, e.offsetTop - 14 - haut); return [Math.min(-.08, (haut + libre / 2) / h - .5), Math.max(.5, Math.min(1, libre / (innerWidth * .76)))]; };
    const ajuste = (s, h) => {
      const n = `${innerWidth}x${h}x${act}`; if (n !== cle) { cle = n; P = [place(li[0], h), place(li[1], h), [-.13, 1], place(li[5], h)]; }
      const a = k(s, .045, .1), b = k(s, .3, .38), c = k(s, .77, .88); return [0, 1].map(j => { const x = P[0][j] + (P[1][j] - P[0][j]) * a, y = x + (P[2][j] - x) * b; return y + (P[3][j] - y) * c; });
    };
    return () => {
      const bh = H?.getBoundingClientRect(), bq = Q?.getBoundingClientRect(), etroit = innerWidth <= 900;
      if (bq && vu(bq)) {
        loge(c, cadre); const hc = cadre.clientHeight, x = avance(bq, hc); doux = doux === null || Math.abs(x - doux) > .3 ? x : doux + (x - doux) * .2; const s = doux;
        const n = k(s, .3, .38) * (1 - k(s, .78, .86)), m = (a, b) => Math.round(a + (b - a) * n);
        c.style.visibility = 'visible'; Q.style.background = `rgb(${m(233, 7)},${m(239, 13)},${m(248, 36)})`; Q.classList.toggle('nuit', n > .5);
        let i = S.findIndex(v => s < v); if (i < 0) i = 5; if (s > .8 && s < .9) i = 4.5;
        if (i !== act) { act = i; li.forEach((e, j) => { e.classList.toggle('vu', j === i); e.classList.toggle('parti', j < i); }); }
        const ouv = s > .19 && s < .31; rep.classList.toggle('vu', ouv);
        fil.style.transform = etroit ? `scaleX(${s})` : `scaleY(${s})`;
        const cen = k(s, .06, .2) * (1 - k(s, .86, .95));
        const [py, pz] = etroit ? ajuste(s, hc) : [0, 1];
        api.rendre({ s, z: pz, dx: etroit ? 0 : .2 * (1 - cen) + .22 * k(s, .32, .42) * (1 - k(s, .47, .55)) + .1 * k(s, .47, .55) * (1 - k(s, .74, .84)) + .06 * cen * (1 - k(s, .32, .42)), dy: (etroit ? py : -.13 * cen * (1 - k(s, .32, .42)) - .13 * k(s, .74, .8) * (1 - k(s, .86, .95))) });
        if (ouv) rA.forEach((a, j) => {
          api.projette(a.dataset.part, o); const l = a.offsetWidth, t = a.offsetHeight, d = innerWidth * .18 * pz + 22; // d : demi-hauteur de la console et trait
          const x = o.x - l * (etroit ? [.85, .5, .15] : [.95, .3, .1])[j], y = etroit ? (j === 1 ? o.y + d : o.y - d - t) : o.y - hc * .2 - [0, 0, -90][j] - t;
          a.style.transform = `translate(${Math.max(8, Math.min(innerWidth - l - 8, x))}px,${Math.max(76, y)}px)`;
        });
      } else if (bh && vu(bh) && !H.classList.contains('avec-photo')) {
        const p = B(-bh.top / bh.height), court = H.classList.contains('court'); c.style.visibility = 'visible'; loge(c, etroit && court ? H : null); if (H.dataset.modele) api.choisir(H.dataset.modele);
         api.rendre({ h: p, dx: etroit ? 0 : .265, dy: etroit ? (court ? ($('.preuves', H).getBoundingClientRect().bottom - bh.top + Math.min(innerWidth * .46, 260)) / bh.height - .5 : .045 - p * .6) : -p * .35 });
      } else c.style.visibility = 'hidden';
    };
  }

  /* ---- Bureau de travail : un cadre qui s'ouvre jusqu'au plein écran (pleine largeur sur téléphone) ---- */
  function bureau() {
    const s = $('#bureau'); if (!s || leger) return; const c = $('.cadre', s), p = $('.pano img', s), f = $('.bureau-fixe', s);
    return () => {
      const b = s.getBoundingClientRect(); if (!vu(b)) return; const h = innerHeight, tel = innerWidth < 901;
      const e = tel ? k((h - b.top) / h, .12, .68) : k((h * .4 - b.top) / h, 0, 1);
      c.style.clipPath = e === 1 ? 'none' : `inset(${((1 - e) * (tel ? 14 : 20)).toFixed(2)}% ${((1 - e) * (tel ? 18 : 29)).toFixed(2)}% round ${((1 - e) * 36).toFixed(1)}px)`;
      p.style.transform = e === 1 ? 'none' : `scale(${(1 + .14 * (1 - e)).toFixed(4)})`;
      f.classList.toggle('outils', e > .92);
    };
  }
  /* ---- Étapes en photos : chacune se dévoile une fois, quand elle arrive à l'écran ---- */
  function gestes() {
    const L = $$('.gestes li:not(.vu)'); if (!L.length) return;
    if (!window.IntersectionObserver) { L.forEach(e => e.classList.add('vu')); return; }
    const o = new IntersectionObserver(E => E.forEach(x => { if (x.isIntersecting) { x.target.classList.add('vu'); o.unobserve(x.target); } }), { rootMargin: '0px 0px -18% 0px', threshold: .1 }); L.forEach(e => o.observe(e));
  }
  // La vue au microscope fait sa mise au point pendant le défilement
  function oculaire() { const s = $('.oculaire'), e = s?.firstElementChild; if (!s || leger || calme) return; return () => { const b = s.getBoundingClientRect(); if (!vu(b)) return; const t = B((innerHeight - b.top) / (innerHeight * .75)); e.style.filter = t < 1 ? `blur(${(14 * (1 - t)).toFixed(1)}px)` : 'none'; e.style.transform = `scale(${(1.6 - .54 * t).toFixed(3)}) rotate(${(-14 * (1 - t)).toFixed(1)}deg)`; }; }
  function liquide() { const s = $('.nb'), e = $('#eau'); if (!s) return; if (leger) { e.setAttribute('transform', 'translate(0 45)'); return; } return n => { const b = s.getBoundingClientRect(); if (!vu(b)) return; const t = k((innerHeight - b.top) / innerHeight, .15, .95); e.setAttribute('transform', `translate(${calme ? 0 : (n / 9) % 200} ${430 - 385 * t})`); }; }
  // Au défilement vers le bas : rangée du haut vers la gauche, rangée du bas vers la droite.
  // Chaque rangée est doublée pour ne jamais laisser de vide, même sur un très grand écran.
  function avis() {
    const f = $('.fiches'), R = f && $$('.rangee', f); if (!f) return;
    if (!f.classList.contains('anime')) { f.classList.add('anime'); R.forEach(r => [...r.children].forEach(c => { const d = c.cloneNode(true); d.setAttribute('aria-hidden', 'true'); $$('a', d).forEach(a => { a.tabIndex = -1; }); r.append(d); })); }
    return () => { const b = f.getBoundingClientRect(); if (!vu(b)) return; const p = innerHeight - b.top, tour = (innerHeight + b.height) * (calme ? .6 : 1.1); R.forEach((r, i) => { const m = Math.min(tour, r.offsetWidth - innerWidth), x = B(p / (innerHeight + b.height)) * m; r.style.transform = `translate3d(${(i % 2 ? x - m : -x).toFixed(1)}px,0,0)`; }); };
  }
  function puzzles() { const P = $$('.puzzle'); P.forEach(p => $$('i', p).forEach((e, i) => { e.style.setProperty('--d', (p.classList.contains('tout') ? 1300 + (i % 12 + Math.floor(i / 12)) * 45 : 1300) + 'ms'); })); return () => P.forEach(p => { const b = p.getBoundingClientRect(); p.classList.toggle('va', b.top < innerHeight * .72 && b.bottom > 0); }); }
  function cartes() { const A = $$('.app'); if (!A.length || leger || matchMedia('(hover:hover)').matches) return; return () => A.forEach(a => { const b = a.getBoundingClientRect(), m = b.top + b.height / 2, x = b.left + b.width / 2; a.classList.toggle('vise', m < innerHeight * .56 && m > 0 && x > innerWidth * .2 && x < innerWidth * .8); }); }
  function mots() {
    $$('[data-mots],[data-lit]').forEach(e => { if (e.dataset.fait) return; e.dataset.fait = 1; const T = e.textContent; e.textContent = ''; T.split(' ').forEach((m, i) => { const w = D.createElement('w'); w.textContent = m; w.style.setProperty('--n', i); e.append(w, ' '); }); });
    const M = $$('[data-mots]'), L = $$('[data-lit]');
    return () => { M.forEach(e => { if (!e.classList.contains('vu') && e.getBoundingClientRect().top < innerHeight * .88) e.classList.add('vu'); }); L.forEach(e => { const b = e.getBoundingClientRect(), W = $$('w', e), t = B((innerHeight * .85 - b.top) / (innerHeight * .5)) * W.length; W.forEach((w, i) => w.classList.toggle('on', i < t)); }); };
  }
  function schema() {
    const s = $('#schema'); if (!s || leger) return; const P = $$('.fil path', s), N = $$('.pt', s);
    return () => { const b = s.getBoundingClientRect(); if (!vu(b)) return; const t = B((innerHeight * .92 - b.top) / (innerHeight * .6)); P.forEach((p, i) => { p.style.strokeDashoffset = 1 - B(t * P.length - i); }); $('.noms', s).style.opacity = t; N.forEach((n, i) => { n.style.opacity = k(t, .3 + i * .22, .45 + i * .22); }); };
  }

  /* ---- Devis en trois étapes ---- */
  function etapes(f) {
    f.classList.add('etapes'); const P = $$('.pas', f), J = $('.jauge i', f); let i = 0;
    const va = (n, foc) => { i = n; P.forEach((p, j) => p.classList.toggle('vu', j === n)); J.style.width = (n + 1) / P.length * 100 + '%'; if (foc) { const c = $('input:checked,textarea,input', P[n]); c?.focus({ preventScroll: true }); const b = f.getBoundingClientRect(); if (b.top < 80) (lenis ? lenis.scrollTo(f, { offset: -120 }) : f.scrollIntoView()); } };
    const ok = () => { const E = $('.erreur', P[i]); if (E && !$(':checked', P[i])) { E.hidden = false; return false; } return $$('input,textarea', P[i]).every(c => c.reportValidity()); };
    f.addEventListener('click', e => { if (e.target.closest('.suivant') && ok()) va(i + 1, 1); else if (e.target.closest('.retour')) va(i - 1, 1); });
    f.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && i < P.length - 1) { e.preventDefault(); if (ok()) va(i + 1, 1); } });
    va(0); return va;
  }

  // La photo du premier écran avance doucement pendant le défilement
  function photo() { const h = $('.avec-photo'), i = h && $('.hero-photo img', h); if (!i || leger || calme) return; return () => { const b = h.getBoundingClientRect(); if (vu(b)) i.style.transform = `scale(${1 + .12 * B(-b.top / b.height)})`; }; }

  // Barre de devis : les pannes proposées dépendent du matériel choisi
  function express() {
    const a = $('#x-app'), p = $('#x-pan'); if (!a || a.dataset.lie) return; a.dataset.lie = 1;
    const maj = () => { const v = p.value; p.replaceChildren(...JSON.parse(a.selectedOptions[0].dataset.pannes).map(t => new Option(t, t, false, t === v))); };
    a.addEventListener('change', maj); maj();
  }

  // Formulaire : les pannes de l'étape 2 suivent le matériel choisi à l'étape 1
  function pannes(f, voulue) {
    const Z = $('#pannes', f), C = $('.choisi', f), E = $('.erreur', f);
    const maj = () => {
      const r = $('[name=appareil]:checked', f); if (!r) return; const v = $('[name=panne]:checked', f)?.value || voulue; voulue = '';
      const L = JSON.parse(r.dataset.pannes || r.closest('.groupe').dataset.pannes);
      Z.replaceChildren(...L.map((t, i) => { const l = D.createElement('label'), n = D.createElement('input'), s = D.createElement('span'); Object.assign(n, { type: 'radio', name: 'panne', id: 'pan' + i, value: t, checked: t === v }); s.textContent = t; l.append(n, s); return l; }));
      if (v && !L.includes(v) && !f.message.value) f.message.value = v + '. Modèle : ';
      C.textContent = r.dataset.n; C.hidden = false; E.hidden = true;
      $('#carte-seule', f).hidden = !('carte' in r.dataset);
    };
    $$('[name=appareil]', f).forEach(r => r.addEventListener('change', maj)); return maj;
  }

  let actions = [], hd = $('header'), der = 0;
  const boucle = n => {
    lenis?.raf(n); const y = scrollY; { const f = $('.carte-form')?.getBoundingClientRect(); D.body.classList.toggle('sans-barre', (y < 300 && !!$('.avec-photo')) || !!f && f.top < innerHeight * .75 && f.bottom > 120); } if (Math.abs(y - der) > 6) { hd.classList.toggle('cache', y > der && y > 500 && !$('#nav').classList.contains('ouvert')); der = y; }
    actions.forEach(f => f(n)); requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);

  function init(params = new URLSearchParams(location.search)) {
    if (leger) allege();
    express(); gestes();
    actions = [leger ? null : trois(), photo(), bureau(), oculaire(), liquide(), avis(), puzzles(), cartes(), mots(), schema()].filter(Boolean);
    const app = params.get('appareil'), panne = params.get('panne'), f = $('#contact-form');
    if (f) {
      const va = etapes(f), maj = pannes(f, panne), R = $$('[name=appareil]', f);
      const a = app && R.find(r => r.dataset.n === app || r.value === app), g = a ? a.closest('.groupe') : app && $$('.groupe', f).find(e => e.dataset.g === app);
      if (g) g.open = true;
      if (a) { a.checked = true; maj(); va(1); }
    }
    const d = $('#date_depot'); if (d) d.value = new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' });
  }

  const nav = $('#nav'), bg = $('.burger');
  const menu = o => { nav.classList.toggle('ouvert', o); bg.setAttribute('aria-expanded', o); };
  bg.addEventListener('click', () => menu(!nav.classList.contains('ouvert')));
  addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

  window.resetlab = { init, menu, alleger: () => { leger = true; }, haut: () => lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0) };
  if (leger || !$('#scene')) init(); else {
    mots()?.(); express(); gestes();
    // Accueil : la 3D se charge après l'ouverture du premier bloc (ou dès le premier défilement), pour garder l'animation fluide
    const go = () => { if (go.fait) return; go.fait = 1; charge3D().then(ok => { if (!ok) leger = true; init(); }); };
    if ($('.avec-photo') && scrollY < 50 && !location.hash && !location.search) { setTimeout(go, 2100); ['scroll', 'pointerdown', 'keydown'].forEach(e => addEventListener(e, go, { once: true, passive: true })); } else go();
  }
})();
