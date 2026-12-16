// Effets visuels partagés par les deux pages. Tout est décoratif : sans script, ou avec
// « réduire les animations » activé, le contenu reste complet et lisible.
(() => {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const souris = matchMedia('(pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ------------------------------------------------------------------
  // 1. Rideau d'ouverture : une ligne de métro traverse l'écran, une fois par visite
  // ------------------------------------------------------------------
  if (!calme && !sessionStorage.getItem('rideau-vu')) {
    sessionStorage.setItem('rideau-vu', '1');
    const r = document.createElement('div');
    r.className = 'rideau';
    r.setAttribute('aria-hidden', 'true');
    r.innerHTML = '<span class="rideau-ligne"></span>'
      + '<span class="rideau-station" style="--x:18%"></span>'
      + '<span class="rideau-station" style="--x:50%"></span>'
      + '<span class="rideau-station" style="--x:82%"></span>'
      + `<span class="rideau-nom">${document.body.dataset.rideau || 'Mohamed Jirari'}</span>`;
    document.body.append(r);
    setTimeout(() => r.classList.add('part'), 1250);
    setTimeout(() => r.remove(), 2200);
    document.documentElement.classList.add('avec-rideau');
  }

  // ------------------------------------------------------------------
  // 2. Titres principaux : les lettres montent une par une
  // ------------------------------------------------------------------
  for (const h of document.querySelectorAll('[data-lettres]')) {
    const texte = h.textContent.trim();
    h.setAttribute('aria-label', texte);
    let i = 0;
    const morceaux = [...h.querySelectorAll(':scope > span')];
    const blocs = morceaux.length ? morceaux : [h];
    for (const bloc of blocs) {
      const mot = bloc.textContent;
      bloc.textContent = '';
      for (const c of mot) {
        const s = document.createElement('span');
        s.className = 'lettre';
        s.setAttribute('aria-hidden', 'true');
        s.style.setProperty('--i', i++);
        s.textContent = c === ' ' ? ' ' : c;
        bloc.append(s);
      }
    }
    h.classList.add('lettres-pretes');
  }

  // ------------------------------------------------------------------
  // 3. Réseau de métro animé derrière les en-têtes (canvas)
  // ------------------------------------------------------------------
  for (const canvas of document.querySelectorAll('canvas.reseau')) {
    const ctx = canvas.getContext('2d');
    // Le thème peut changer pendant la visite (bouton jour/nuit) : on le relit à chaque image
    let sombre = true;
    const lireTheme = () => { sombre = canvas.dataset.theme === 'sombre' && document.documentElement.dataset.theme !== 'jour'; };
    lireTheme();
    const couleurs = ['#5fd4c3', '#e5a019', '#d4473e', '#6aa6ff', '#7ed36a'];
    let lignes = [];
    let trains = [];
    let L = 0, H = 0, dpr = 1;
    let mx = 0, my = 0, cx = 0, cy = 0;

    const construire = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      L = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = L * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lignes = [];
      const n = L < 700 ? 4 : 6;
      for (let k = 0; k < n; k++) {
        // Une ligne : segments horizontaux et diagonales à 45°, comme sur un plan de métro
        let x = -40, y = H * (0.12 + 0.76 * ((k + 0.5) / n)) + (Math.random() - 0.5) * 60;
        const pts = [[x, y]];
        while (x < L + 40) {
          const lg = 90 + Math.random() * 170;
          const dir = Math.random();
          if (dir < 0.5 || y < 40 || y > H - 40) { x += lg; }
          else { const s = dir < 0.75 ? -1 : 1; const d = lg * 0.6; x += d; y = clamp(y + s * d, 30, H - 30); }
          pts.push([x, y]);
        }
        const longueurs = [0];
        for (let i = 1; i < pts.length; i++) longueurs.push(longueurs[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        lignes.push({ pts, longueurs, total: longueurs.at(-1), couleur: couleurs[k % couleurs.length], prof: 0.3 + Math.random() * 0.9 });
      }
      trains = lignes.flatMap((ligne) => Array.from({ length: 2 }, () => ({ ligne, d: Math.random() * ligne.total, v: 70 + Math.random() * 90 })));
    };

    const point = (ligne, d) => {
      d = ((d % ligne.total) + ligne.total) % ligne.total;
      let i = 1;
      while (i < ligne.longueurs.length - 1 && ligne.longueurs[i] < d) i++;
      const [x0, y0] = ligne.pts[i - 1], [x1, y1] = ligne.pts[i];
      const t = (d - ligne.longueurs[i - 1]) / (ligne.longueurs[i] - ligne.longueurs[i - 1] || 1);
      return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
    };

    let actif = false, avant = 0, rafId = 0;
    const dessiner = (t) => {
      const dt = Math.min(0.05, (t - avant) / 1000 || 0);
      avant = t;
      cx += (mx - cx) * 0.06; cy += (my - cy) * 0.06;
      lireTheme();
      ctx.clearRect(0, 0, L, H);
      for (const ligne of lignes) {
        const ox = cx * 22 * ligne.prof, oy = cy * 14 * ligne.prof;
        ctx.save(); ctx.translate(ox, oy);
        ctx.globalAlpha = sombre ? 0.22 : 0.16;
        ctx.strokeStyle = ligne.couleur; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ligne.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
        ctx.globalAlpha = sombre ? 0.35 : 0.28;
        for (const [x, y] of ligne.pts) {
          ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fillStyle = sombre ? '#142131' : '#eef2f5'; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
        }
        ctx.restore();
      }
      for (const tr of trains) {
        tr.d += tr.v * dt;
        const ox = cx * 22 * tr.ligne.prof, oy = cy * 14 * tr.ligne.prof;
        ctx.save(); ctx.translate(ox, oy);
        // traînée lumineuse
        for (let k = 0; k < 14; k++) {
          const [x, y] = point(tr.ligne, tr.d - k * 7);
          ctx.globalAlpha = (1 - k / 14) * (sombre ? 0.75 : 0.55);
          ctx.fillStyle = tr.ligne.couleur;
          ctx.beginPath(); ctx.arc(x, y, 4.5 - k * 0.22, 0, Math.PI * 2); ctx.fill();
        }
        const [x, y] = point(tr.ligne, tr.d);
        ctx.globalAlpha = 1;
        ctx.shadowColor = tr.ligne.couleur; ctx.shadowBlur = sombre ? 18 : 10;
        ctx.fillStyle = sombre ? '#ffffff' : tr.ligne.couleur;
        ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      if (actif) rafId = requestAnimationFrame(dessiner);
    };

    construire();
    addEventListener('resize', () => { construire(); if (calme) dessiner(0); });
    if (calme) { dessiner(0); continue; }
    const zone = canvas.parentElement;
    zone.addEventListener('pointermove', (e) => {
      const r = zone.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5;
    });
    new IntersectionObserver(([e]) => {
      actif = e.isIntersecting;
      cancelAnimationFrame(rafId);
      if (actif) { avant = performance.now(); rafId = requestAnimationFrame(dessiner); }
    }).observe(canvas);
  }

  // En-tête qui se pose (fond vitré) dès qu'on quitte le haut de la page
  const entete = document.querySelector('.entete--flottante');
  if (entete) {
    const poser = () => entete.classList.toggle('posee', scrollY > 30);
    addEventListener('scroll', poser, { passive: true });
    poser();
  }

  // Plan de ligne : la rame s'arrête exactement à chaque station
  const plan = document.querySelector('.plan-ligne');
  if (plan) {
    const caler = () => {
      const li = plan.querySelectorAll('li');
      if (li.length < 2) return;
      plan.style.setProperty('--pas', `${li[1].offsetTop - li[0].offsetTop}px`);
      plan.style.setProperty('--demi', `${li[0].offsetHeight / 2}px`);
    };
    caler();
    addEventListener('resize', caler);
  }
  for (const a of document.querySelectorAll('[data-ouvre-plan]')) {
    a.addEventListener('click', (e) => {
      const d = document.getElementById(a.dataset.ouvrePlan);
      if (!d) return;
      e.preventDefault();
      d.showModal();
    });
  }

  // Halo qui suit la souris sur les cartes
  for (const el of document.querySelectorAll('[data-spot]')) {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  }

  // Fiches détaillées des projets (fenêtres <dialog>)
  for (const b of document.querySelectorAll('[data-ouvre]')) {
    const d = document.getElementById(b.dataset.ouvre);
    if (!d) continue;
    b.addEventListener('click', () => d.showModal());
    d.querySelector('.fermer')?.addEventListener('click', () => d.close());
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  }

  if (calme) return;

  // ------------------------------------------------------------------
  // 4. Titres de section balayés par une barre, blocs qui apparaissent
  // ------------------------------------------------------------------
  for (const h of document.querySelectorAll('main h2')) {
    const s = document.createElement('span');
    s.className = 'balaye';
    const t = document.createElement('span');
    t.className = 'balaye-txt';
    t.append(...h.childNodes);
    s.append(t);
    h.append(s);
  }
  document.querySelectorAll('.projet, .trajet li, .garanties li, .correspondances div, .ecran-ligne > div, .a-propos dl > div, .chiffres div, .suite-projet li, .p-etape, .p-decision, .p-bilan > div, .p-maquette, .p-legende > div, .mt-douleurs li, .mt-tech, .mt-role, .p-demarche li, .p-competences > div')
    .forEach((el) => {
      el.setAttribute('data-apparait', '');
      el.style.setProperty('--rang', [...el.parentElement.children].indexOf(el) % 6);
    });
  const observeur = new IntersectionObserver((entrees) => {
    for (const e of entrees) if (e.isIntersecting) { e.target.classList.add('vu'); observeur.unobserve(e.target); }
  }, { threshold: 0.25, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.balaye, [data-apparait], .pourquoi').forEach((el) => observeur.observe(el));
  document.documentElement.classList.add('effets');

  // ------------------------------------------------------------------
  // 5. Bandeau défilant dont la vitesse suit le défilement de la page
  // ------------------------------------------------------------------
  const bandes = [...document.querySelectorAll('.bandeau-piste')];
  if (bandes.length) {
    let decal = 0, vitesse = 0, dernierY = scrollY;
    const tourner = () => {
      const dy = scrollY - dernierY; dernierY = scrollY;
      vitesse += (dy * 0.6 - vitesse) * 0.12;
      decal -= 0.6 + Math.abs(vitesse);
      for (const b of bandes) {
        const moitie = b.scrollWidth / 2;
        const sens = b.dataset.sens === 'inverse' ? -1 : 1;
        const x = ((decal % moitie) + moitie) % moitie;
        b.style.transform = `translateX(${sens === 1 ? -x : x - moitie}px) skewX(${clamp(-vitesse * 0.4, -12, 12)}deg)`;
      }
      requestAnimationFrame(tourner);
    };
    requestAnimationFrame(tourner);
  }

  // ------------------------------------------------------------------
  // 6. Captures d'écran qui se redressent en 3D pendant le défilement
  // ------------------------------------------------------------------
  const figures = [...document.querySelectorAll('.ecran-ligne figure, .vedette .cadre')];
  if (figures.length) {
    let attente = false;
    const maj = () => {
      attente = false;
      for (const f of figures) {
        const r = f.getBoundingClientRect();
        const d = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        f.style.setProperty('--sx', `${clamp(d * 34, -10, 28).toFixed(2)}deg`);
        f.style.setProperty('--sc', (1 - Math.min(Math.abs(d), 1) * 0.1).toFixed(3));
      }
    };
    addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(maj); } }, { passive: true });
    maj();
  }

  if (!souris) return;

  // ------------------------------------------------------------------
  // 7. Curseur : un anneau qui suit la souris et s'ouvre sur les liens, ondes au clic
  // ------------------------------------------------------------------
  const anneau = document.createElement('div');
  anneau.className = 'curseur';
  anneau.setAttribute('aria-hidden', 'true');
  document.body.append(anneau);
  let ax = innerWidth / 2, ay = innerHeight / 2, px = ax, py = ay;
  addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; anneau.classList.add('visible'); });
  document.addEventListener('pointerleave', () => anneau.classList.remove('visible'));
  const suivre = () => {
    ax += (px - ax) * 0.2; ay += (py - ay) * 0.2;
    anneau.style.transform = `translate(${ax}px, ${ay}px)`;
    requestAnimationFrame(suivre);
  };
  requestAnimationFrame(suivre);
  document.addEventListener('pointerover', (e) => anneau.classList.toggle('sur-lien', !!e.target.closest('a, button')));
  addEventListener('pointerdown', (e) => {
    for (let k = 0; k < 3; k++) {
      const o = document.createElement('span');
      o.className = 'onde-clic';
      o.style.left = `${e.clientX}px`; o.style.top = `${e.clientY}px`;
      o.style.animationDelay = `${k * 90}ms`;
      document.body.append(o);
      setTimeout(() => o.remove(), 900 + k * 90);
    }
  });

  // ------------------------------------------------------------------
  // 8. Boutons magnétiques et carte projet qui s'incline avec un reflet
  // ------------------------------------------------------------------
  for (const b of document.querySelectorAll('.bouton')) {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  }
  for (const f of figures) {
    f.addEventListener('pointermove', (e) => {
      const r = f.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      f.style.setProperty('--hx', `${((x - 0.5) * 10).toFixed(2)}deg`);
      f.style.setProperty('--hy', `${((0.5 - y) * 10).toFixed(2)}deg`);
      f.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
      f.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
      f.classList.add('survol');
    });
    f.addEventListener('pointerleave', () => { f.style.setProperty('--hx', '0deg'); f.style.setProperty('--hy', '0deg'); f.classList.remove('survol'); });
  }
})();
