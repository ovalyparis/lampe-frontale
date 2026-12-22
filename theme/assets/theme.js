(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const euros = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tiroir = $('.tiroir'), voile = $('.voile');
  const ouvrir = o => { if (!tiroir) return; tiroir.classList.toggle('ouvert', o); tiroir.inert = !o; voile.hidden = !o; };

  async function dessiner() {
    const c = await (await fetch('/cart.js', { headers: { Accept: 'application/json' } })).json();
    const n = $('[data-compte]'); n.textContent = c.item_count; n.hidden = !c.item_count;
    $('[data-lignes]').innerHTML = c.items.length ? c.items.map((l, i) => `<div class="ligne">
      ${l.image ? `<img src="${esc(l.image)}" alt="">` : ''}
      <div><strong>${esc(l.product_title)}</strong><small>${esc(l.variant_title || '')}</small>
      <span class="qte"><button data-q="${i + 1}" data-v="${l.quantity - 1}" aria-label="Moins">−</button>${l.quantity}<button data-q="${i + 1}" data-v="${l.quantity + 1}" aria-label="Plus">+</button></span></div>
      <b>${euros(l.final_line_price)}</b></div>`).join('') : '<p class="vide">Votre panier est vide.</p>';
    $('[data-pied]').hidden = !c.items.length;
    $('[data-total]').textContent = euros(c.total_price);
  }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-ouvrir]')) { e.preventDefault(); dessiner().then(() => ouvrir(true)); }
    if (e.target.closest('[data-fermer]')) ouvrir(false);
    const q = e.target.closest('[data-q]');
    if (q) fetch('/cart/change.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ line: +q.dataset.q, quantity: +q.dataset.v }) }).then(dessiner);
    const v = e.target.closest('[data-vue]');
    if (v) { const sl = v.closest('.galerie').querySelector('.slides'); sl.scrollTo({ left: sl.children[+v.dataset.vue].offsetLeft - sl.offsetLeft, behavior: 'smooth' }); }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') ouvrir(false); });

  $$('form[data-ajout]').forEach(f => {
    f.addEventListener('change', e => {
      if (e.target.name !== 'id') return;
      const r = f.closest('.achat');
      $('[data-prix]', r).textContent = e.target.dataset.prix;
      $('[data-barre]', r).textContent = e.target.dataset.barre || '';
    });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const rep = await fetch('/cart/add.js', { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(f) });
      if (!rep.ok) { f.submit(); return; }
      await dessiner(); ouvrir(true);
    });
  });
  if (tiroir) dessiner();

  // Chiffres qui montent à chaque passage
  if ('IntersectionObserver' in window) {
    const o = new IntersectionObserver(vus => vus.forEach(v => {
      const el = v.target, u = el.dataset.unite || '';
      if (!v.isIntersecting) { cancelAnimationFrame(el.anim); el.lance = false; el.textContent = '0' + u; return; }
      if (el.lance) return; el.lance = true;
      let t0; const fin = +el.dataset.monte;
      const pas = t => { t0 = t0 || t; const k = Math.min(1, (t - t0) / 2500); el.textContent = Math.round(fin * k) + u; if (k < 1) el.anim = requestAnimationFrame(pas); };
      el.anim = requestAnimationFrame(pas);
    }));
    $$('[data-monte]').forEach(el => o.observe(el));
  }

  // Jeu : toutes les cartes sont gagnantes, et c'est écrit
  const jeu = $('dialog.jeu');
  if (jeu && !sessionStorage.getItem('jeu-vu')) {
    let n = 0;
    $$('.carte', jeu).forEach(c => c.addEventListener('click', () => {
      if (n >= 2 || c.classList.contains('vue')) return;
      c.classList.add('vue'); n++;
      const r = $('.resultat', jeu);
      if (n === 1) { r.textContent = 'Une lampe ! Encore une.'; return; }
      r.textContent = 'Gagné ! Code ' + jeu.dataset.code + ' appliqué à votre commande.';
      $('[data-profiter]', jeu).hidden = false;
      fetch('/discount/' + encodeURIComponent(jeu.dataset.code));
    }));
    $('.jeu-x', jeu).addEventListener('click', () => jeu.close());
    $('[data-profiter]', jeu).addEventListener('click', () => jeu.close());
    setTimeout(() => { if (!$('.tiroir.ouvert')) { sessionStorage.setItem('jeu-vu', '1'); jeu.showModal(); } }, (+jeu.dataset.delai || 7) * 1000);
  }
})();
