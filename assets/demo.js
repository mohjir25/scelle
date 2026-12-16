// Démonstration interactive de Scellé (étude de concept).
// Le chiffrement est réel : Web Crypto, AES-GCM 256, dans le navigateur. Rien ne sort de la page.
// Les textes saisis par le visiteur sont toujours insérés en texte brut (textContent).
(() => {
  const racine = document.querySelector('[data-demo]');
  if (!racine) return;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Gabarit statique → élément (jamais de donnée saisie par le visiteur dans ces gabarits)
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const icone = (d, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const heure = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');
  const surVisibilite = (el, entre, sort) => new IntersectionObserver(([e]) => (e.isIntersecting ? entre() : sort()), { threshold: 0.2 }).observe(el);

  if (racine.dataset.demo === 'scelle') scelle(racine);

  // ================================================================== SCELLÉ
  function scelle(box) {
    box.append(h(`<div class="dsc">
      <div class="dsc-carte">
        <h3>${icone('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>')}Vous</h3>
        <label for="dsc-message">Votre message confidentiel</label>
        <textarea id="dsc-message" maxlength="200" rows="4">Le contrat signé est prêt. Merci de ne pas le diffuser.</textarea>
        <button class="demo-btn demo-btn--plein" type="button" data-sceller>${icone('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>')}Sceller et créer le lien</button>
      </div>
      <div class="dsc-carte dsc-serveur">
        <h3>${icone('<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>')}Le serveur</h3>
        <p class="dsc-attente">En attente d'un envoi…</p>
        <div class="dsc-recu" hidden>
          <small>Ce qu'il stocke</small>
          <code class="dsc-chiffre"></code>
          <small class="dsc-sans-cle">${icone('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><path d="M3 3l18 18"/>')}La clé ? Il ne l'a jamais reçue.</small>
          <button class="demo-btn demo-btn--danger" type="button" data-alterer>Modifier un octet en chemin</button>
        </div>
      </div>
      <div class="dsc-carte">
        <h3>${icone('<path d="M4 4h16v16H4z"/><path d="m4 4 8 8 8-8"/>')}Le destinataire</h3>
        <p class="dsc-attente dsc-attente-dest">Il attend votre lien.</p>
        <button class="demo-btn demo-btn--plein" type="button" data-ouvrir hidden>${icone('<path d="M7 11V7a5 5 0 0 1 9.6-2"/><rect x="5" y="11" width="14" height="10" rx="2"/>')}Ouvrir le lien</button>
        <div class="dsc-resultat" aria-live="polite"></div>
      </div>
      <div class="dsc-lien" hidden>
        <small>Le lien que vous envoyez</small>
        <p><span>https://scelle.app/f/<b class="dsc-id"></b>#</span><mark class="dsc-cle"></mark></p>
        <small>Tout ce qui suit le « # » reste dans le navigateur : le serveur ne le voit jamais.</small>
      </div>
    </div>`));

    const $ = (s) => box.querySelector(s);
    const outil = globalThis.crypto?.subtle;
    const message = $('#dsc-message'), sceller = $('[data-sceller]'), alterer = $('[data-alterer]'), ouvrir = $('[data-ouvrir]');
    const recu = $('.dsc-recu'), attente = $('.dsc-attente'), attenteDest = $('.dsc-attente-dest'), code = $('.dsc-chiffre');
    const lien = $('.dsc-lien'), idEl = $('.dsc-id'), cleEl = $('.dsc-cle'), resultat = $('.dsc-resultat');
    const hex = (octets, n = 60) => [...octets.slice(0, n)].map((b) => b.toString(16).padStart(2, '0')).join(' ') + (octets.length > n ? ' …' : '');
    const base64url = (octets) => btoa(String.fromCharCode(...octets)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    let cle = null, iv = null, chiffre = null;

    function brouiller(final) {
      if (calme) { code.textContent = final; return; }
      let n = 0;
      const t = setInterval(() => {
        code.textContent = hex(crypto.getRandomValues(new Uint8Array(60)));
        if (++n > 10) { clearInterval(t); code.textContent = final; }
      }, 55);
    }
    function afficherResultat(ok, texte) {
      const div = h(`<div class="${ok ? 'dsc-ok' : 'dsc-ko'}"><strong></strong><p></p></div>`);
      div.querySelector('strong').textContent = ok ? 'Intact : personne ne l’a modifié' : 'Refusé : le contenu a été modifié en chemin';
      div.querySelector('p').textContent = texte; // texte saisi : inséré en texte brut
      resultat.replaceChildren(div);
    }

    sceller.addEventListener('click', async () => {
      if (!outil) { afficherResultat(false, "Ce navigateur bloque le chiffrement sur cette page."); return; }
      // Clé AES-256 tirée par le navigateur, vecteur d'initialisation aléatoire de 12 octets
      cle = await outil.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
      iv = crypto.getRandomValues(new Uint8Array(12));
      chiffre = new Uint8Array(await outil.encrypt({ name: 'AES-GCM', iv }, cle, new TextEncoder().encode(message.value || ' ')));
      const brute = new Uint8Array(await outil.exportKey('raw', cle));
      attente.hidden = true;
      recu.hidden = false;
      code.classList.remove('altere', 'efface');
      brouiller(hex(chiffre));
      idEl.textContent = base64url(crypto.getRandomValues(new Uint8Array(4)));
      cleEl.textContent = base64url(brute);
      lien.hidden = false;
      ouvrir.hidden = false;
      alterer.disabled = false;
      attenteDest.textContent = 'Lien reçu. La clé voyage avec lui.';
      resultat.replaceChildren();
    });

    alterer.addEventListener('click', () => {
      chiffre[2] ^= 0x01; // un seul bit change : le sceau (tag GCM) ne correspond plus
      code.textContent = hex(chiffre);
      code.classList.add('altere');
      alterer.disabled = true;
    });

    ouvrir.addEventListener('click', async () => {
      try {
        const clair = await outil.decrypt({ name: 'AES-GCM', iv }, cle, chiffre);
        afficherResultat(true, new TextDecoder().decode(clair));
      } catch {
        afficherResultat(false, "Le navigateur refuse de l'ouvrir : le sceau ne correspond plus au contenu.");
      }
      ouvrir.hidden = true;
      alterer.disabled = true;
      code.textContent = 'Fichier supprimé du serveur après la première ouverture.';
      code.classList.add('efface');
      attenteDest.textContent = 'Lien utilisé.';
    });
  }
})();
