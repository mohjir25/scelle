// Gadgets du portfolio : tableau des départs, palette de commandes (Ctrl K), thème jour/nuit,
// mini-démo NFC (page MetroTrack) et une rame secrète. Rien de tout ça n'est nécessaire à la lecture.
(() => {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const racine = document.documentElement;
  const deuxChiffres = (n) => String(n).padStart(2, '0');

  // ------------------------------------------------------------------
  // Thème jour / nuit (mémorisé)
  // ------------------------------------------------------------------
  const theme = () => racine.dataset.theme || 'nuit';
  const appliquerTheme = (t) => {
    racine.dataset.theme = t;
    localStorage.setItem('theme', t);
    for (const b of document.querySelectorAll('[data-bascule-theme]')) {
      b.setAttribute('aria-pressed', String(t === 'jour'));
      b.setAttribute('aria-label', t === 'jour' ? 'Passer en thème nuit' : 'Passer en thème jour');
    }
  };
  if (document.querySelector('[data-bascule-theme]')) {
    appliquerTheme(localStorage.getItem('theme') || 'nuit');
    for (const b of document.querySelectorAll('[data-bascule-theme]')) {
      b.addEventListener('click', () => appliquerTheme(theme() === 'jour' ? 'nuit' : 'jour'));
    }
  }

  // ------------------------------------------------------------------
  // Tableau des départs à volets
  // ------------------------------------------------------------------
  const ALPHABET = ' ABCDEFGHIJKLMNOPQRSTUVWXYZÉÈ0123456789:-';
  function volets(el, texte, delai = 0) {
    texte = texte.toUpperCase();
    el.setAttribute('aria-hidden', 'true');
    const n = Math.max(texte.length, el.dataset.largeur ? Number(el.dataset.largeur) : 0);
    if (el.children.length !== n) {
      el.textContent = '';
      for (let i = 0; i < n; i++) { const c = document.createElement('span'); c.className = 'volet'; c.textContent = ' '; el.append(c); }
    }
    [...el.children].forEach((c, i) => {
      const cible = texte[i] ?? ' ';
      if (calme) { c.textContent = cible; return; }
      let tours = 6 + Math.floor(Math.random() * 8) + i;
      setTimeout(function tourner() {
        c.classList.remove('bascule'); void c.offsetWidth; c.classList.add('bascule');
        c.textContent = tours <= 0 ? cible : ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
        if (tours-- > 0) setTimeout(tourner, 55);
      }, delai + i * 35);
    });
  }
  const tableau = document.querySelector('.departs');
  if (tableau) {
    const horloge = tableau.querySelector('.departs-heure');
    const lignes = [...tableau.querySelectorAll('.depart')];
    const majHeures = (premiere) => {
      const maintenant = new Date();
      if (horloge) horloge.textContent = `${deuxChiffres(maintenant.getHours())}:${deuxChiffres(maintenant.getMinutes())}`;
      lignes.forEach((l, k) => {
        const attente = Number(l.dataset.attente);
        const t = new Date(maintenant.getTime() + attente * 60000);
        const quand = attente === 0 ? 'À QUAI' : `${deuxChiffres(t.getHours())}:${deuxChiffres(t.getMinutes())}`;
        const caseHeure = l.querySelector('[data-volets="heure"]');
        if (premiere || caseHeure.dataset.texte !== quand) { caseHeure.dataset.texte = quand; volets(caseHeure, quand, premiere ? 300 + k * 160 : 0); }
      });
    };
    lignes.forEach((l, k) => volets(l.querySelector('[data-volets="nom"]'), l.dataset.nom, 200 + k * 160));
    majHeures(true);
    setInterval(() => majHeures(false), 15000);
  }

  // ------------------------------------------------------------------
  // Rame secrète : code Konami, mot « metro » tapé au clavier, ou palette
  // ------------------------------------------------------------------
  function rameSurprise() {
    if (document.querySelector('.rame-surprise')) return;
    const r = document.createElement('div');
    r.className = 'rame-surprise';
    r.setAttribute('aria-hidden', 'true');
    r.innerHTML = `<svg viewBox="0 0 620 70"><defs><linearGradient id="rs" x1="0" x2="1"><stop offset="0" stop-color="#5fd4c3" stop-opacity="0"/><stop offset="1" stop-color="#5fd4c3" stop-opacity=".6"/></linearGradient></defs>
      <rect x="0" y="30" width="140" height="10" rx="5" fill="url(#rs)"/>
      ${[0, 1, 2, 3].map((k) => `<rect x="${150 + k * 112}" y="6" width="106" height="52" rx="${k === 3 ? 26 : 10}" fill="#e9eef2"/><rect x="${160 + k * 112}" y="16" width="${k === 3 ? 70 : 86}" height="16" rx="4" fill="#142131"/><rect x="${150 + k * 112}" y="40" width="106" height="6" fill="#0b9b8a"/>`).join('')}
      <circle cx="590" cy="44" r="4" fill="#f0b23a"/></svg>`;
    document.body.append(r);
    const msg = document.createElement('div');
    msg.className = 'toast';
    msg.setAttribute('role', 'status');
    msg.textContent = 'Rame spéciale MetroTrack : bon voyage !';
    document.body.append(msg);
    setTimeout(() => { r.remove(); msg.remove(); }, 3600);
  }
  const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let saisie = [];
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, textarea')) return;
    saisie = [...saisie, e.key.length === 1 ? e.key.toLowerCase() : e.key].slice(-10);
    if (konami.every((k, i) => saisie[i] === k) || saisie.slice(-5).join('') === 'metro') { saisie = []; rameSurprise(); }
  });
  console.log('%cMohamed Jirari%c  Curieux ? Tapez « metro » sur la page, ou ouvrez la palette avec Ctrl K.',
    'background:#5fd4c3;color:#06231f;font-weight:700;padding:4px 8px;border-radius:4px', 'color:#5fd4c3');

  // ------------------------------------------------------------------
  // Palette de commandes (Ctrl K)
  // ------------------------------------------------------------------
  const commandes = [
    { t: 'Quai', d: 'Étude de concept 1', f: () => { location.href = 'https://mohjir25.github.io/quai/'; } },
    { t: 'Sentinelle', d: 'Étude de concept 2', f: () => { location.href = 'https://mohjir25.github.io/sentinelle/'; } },
    { t: 'Racines', d: 'Étude de concept 3', f: () => { location.href = 'https://mohjir25.github.io/racines/'; } },
    { t: 'Scellé', d: 'Étude de concept 4', f: () => { location.href = 'https://mohjir25.github.io/scelle/'; } },
    { t: 'Essayer la démo', d: 'Aller à la démonstration interactive', f: () => { location.hash = 'essai'; } },
    { t: 'Code source', d: 'github.com/mohjir25/scelle', f: () => { location.href = 'https://github.com/mohjir25/scelle'; } },
    { t: 'GitHub', d: 'github.com/mohjir25', f: () => { location.href = 'https://github.com/mohjir25'; } },
    ...(document.querySelector('[data-bascule-theme]') ? [{ t: 'Changer de thème', d: 'Jour ou nuit', f: () => appliquerTheme(theme() === 'jour' ? 'nuit' : 'jour') }] : []),
    { t: 'Faire passer une rame', d: 'Une surprise', f: rameSurprise },
  ];
  const palette = document.createElement('dialog');
  palette.className = 'palette';
  palette.setAttribute('aria-label', 'Palette de commandes');
  palette.innerHTML = `<div class="palette-champ"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
    <input type="text" placeholder="Où voulez-vous aller ?" aria-label="Rechercher une page ou une action" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="palette-liste"><kbd>Échap</kbd></div>
    <ul id="palette-liste" role="listbox"></ul>
    <p class="palette-aide"><kbd>↑</kbd><kbd>↓</kbd> pour choisir, <kbd>Entrée</kbd> pour y aller</p>`;
  document.body.append(palette);
  const champ = palette.querySelector('input');
  const liste = palette.querySelector('ul');
  let resultats = [], choix = 0;
  const normal = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const afficher = () => {
    const q = normal(champ.value.trim());
    resultats = commandes.filter((c) => !q || normal(`${c.t} ${c.d}`).includes(q));
    choix = Math.min(choix, Math.max(0, resultats.length - 1));
    liste.innerHTML = '';
    resultats.forEach((c, i) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.id = `cmd-${i}`;
      li.setAttribute('aria-selected', String(i === choix));
      li.innerHTML = '<b></b><span></span>';
      li.querySelector('b').textContent = c.t;
      li.querySelector('span').textContent = c.d;
      li.addEventListener('click', () => executer(i));
      li.addEventListener('pointermove', () => { if (choix !== i) { choix = i; afficher(); } });
      liste.append(li);
    });
    if (!resultats.length) liste.innerHTML = '<li class="vide">Aucun résultat</li>';
    champ.setAttribute('aria-activedescendant', resultats.length ? `cmd-${choix}` : '');
  };
  const executer = (i) => { const c = resultats[i]; if (!c) return; palette.close(); c.f(); };
  const ouvrirPalette = () => { champ.value = ''; choix = 0; afficher(); palette.showModal(); champ.focus(); };
  champ.addEventListener('input', () => { choix = 0; afficher(); });
  champ.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); choix = (choix + 1) % Math.max(1, resultats.length); afficher(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); choix = (choix - 1 + resultats.length) % Math.max(1, resultats.length); afficher(); }
    else if (e.key === 'Enter') { e.preventDefault(); executer(choix); }
  });
  palette.addEventListener('click', (e) => { if (e.target === palette) palette.close(); });
  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette.open ? palette.close() : ouvrirPalette(); }
  });
  for (const b of document.querySelectorAll('[data-palette]')) b.addEventListener('click', ouvrirPalette);

  // ------------------------------------------------------------------
  // Mini-démo NFC (page MetroTrack) : glisser un objet sur un poste,
  // ou cliquer sur l'objet puis sur le poste (souris, clavier, tactile)
  // ------------------------------------------------------------------
  const essai = document.querySelector('.essai-plateau');
  if (essai) {
    const journal = document.querySelector('.essai-journal');
    let enMain = null;
    const choisir = (obj) => {
      enMain = enMain === obj ? null : obj;
      for (const o of essai.querySelectorAll('.objet')) o.setAttribute('aria-pressed', String(o === enMain));
      essai.classList.toggle('en-main', !!enMain);
    };
    const poser = (obj, poste) => {
      const dest = poste.querySelector('.poste-objets');
      if (obj.parentElement === dest) { choisir(null); return; }
      dest.append(obj);
      choisir(null);
      poste.classList.remove('scan'); void poste.offsetWidth; poste.classList.add('scan');
      const n = new Date();
      const li = document.createElement('li');
      li.innerHTML = '<time></time> <b></b> <span></span>';
      li.querySelector('time').textContent = `${deuxChiffres(n.getHours())}:${deuxChiffres(n.getMinutes())}:${deuxChiffres(n.getSeconds())}`;
      li.querySelector('b').textContent = obj.dataset.nom;
      li.querySelector('span').textContent = `arrive à ${poste.dataset.nom}, scan vérifié`;
      journal.querySelector('.vide')?.remove();
      journal.prepend(li);
      while (journal.children.length > 5) journal.lastElementChild.remove();
      obj.focus();
    };
    for (const obj of essai.querySelectorAll('.objet')) {
      obj.addEventListener('click', () => choisir(obj));
      obj.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', obj.id); e.dataTransfer.effectAllowed = 'move'; obj.classList.add('glisse'); });
      obj.addEventListener('dragend', () => obj.classList.remove('glisse'));
    }
    for (const poste of essai.querySelectorAll('.poste')) {
      poste.addEventListener('dragover', (e) => { e.preventDefault(); poste.classList.add('survole'); });
      poste.addEventListener('dragleave', () => poste.classList.remove('survole'));
      poste.addEventListener('drop', (e) => {
        e.preventDefault(); poste.classList.remove('survole');
        const obj = document.getElementById(e.dataTransfer.getData('text/plain'));
        if (obj) poser(obj, poste);
      });
      poste.querySelector('.poste-cible').addEventListener('click', () => { if (enMain) poser(enMain, poste); });
    }
  }
})();
