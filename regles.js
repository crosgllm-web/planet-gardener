// Règles du jeu, sans affichage : une planète est un anneau de terrains, écrit comme une chaîne de lettres.
// R roche, E mer, P prairie, F forêt, G glace, V volcan
const TERRAINS = {
  R: ['roche', 'roches'], E: ['mer', 'mers'], P: ['prairie', 'prairies'],
  F: ['forêt', 'forêts'], G: ['glace', 'glaces'], V: ['volcan', 'volcans'],
};
const GESTES = {
  comete:  { nom: 'Comète',  des: 6, texte: 'Le terrain touché devient une mer.' },
  graines: { nom: 'Graines', texte: 'Sur trois terrains, la roche au bord d’une mer devient prairie.' },
  pluie:   { nom: 'Pluie',   des: 1, texte: 'Sur trois terrains, les prairies deviennent forêts.' },
  soleil:  { nom: 'Soleil',  des: 2, texte: 'Sur trois terrains : glace en mer, mer en roche, forêt en prairie.' },
  givre:   { nom: 'Givre',   des: 3, texte: 'Sur trois terrains, les mers gèlent.' },
  volcan:  { nom: 'Volcan',  des: 4, texte: 'Un volcan surgit. Autour : roche en prairie, glace en mer, forêt en roche.' },
  vent:    { nom: 'Vent',    des: 5, texte: 'Copie le terrain touché sur le suivant, dans le sens horaire.' },
};
const ORDRE = ['comete', 'graines', 'pluie', 'soleil', 'givre', 'volcan', 'vent'];
const VIE = {
  baleine: { nom: 'une baleine', regle: 'trois mers d’affilée' },
  oiseaux: { nom: 'des oiseaux', regle: 'trois forêts d’affilée' },
  cerf:    { nom: 'un cerf',     regle: 'une prairie entre deux forêts' },
  manchot: { nom: 'un manchot',  regle: 'une glace au bord d’une mer' },
};

function hasard(graine) { // mulberry32
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function appliquer(monde, geste, i) {
  const n = monde.length, m = [...monde], s = [...monde];
  const g = (i + n - 1) % n, d = (i + 1) % n, trois = [g, i, d];
  const change = (cases, table) => cases.forEach(k => { if (table[m[k]]) s[k] = table[m[k]]; });
  if (geste === 'comete') s[i] = 'E';
  if (geste === 'graines') trois.forEach(k => {
    if (m[k] === 'R' && (m[(k + 1) % n] === 'E' || m[(k + n - 1) % n] === 'E')) s[k] = 'P';
  });
  if (geste === 'pluie') change(trois, { P: 'F' });
  if (geste === 'soleil') change(trois, { G: 'E', E: 'R', F: 'P' });
  if (geste === 'givre') change(trois, { E: 'G' });
  if (geste === 'volcan') { s[i] = 'V'; change([g, d], { R: 'P', G: 'E', F: 'R' }); }
  if (geste === 'vent') s[d] = m[i];
  return s.join('');
}

// Où vit chaque animal : renvoie l'indice du terrain, ou -1
function habitat(monde, vie) {
  const n = monde.length;
  for (let i = 0; i < n; i++) {
    const a = monde[(i + n - 1) % n], b = monde[i], c = monde[(i + 1) % n], t = a + b + c;
    if (vie === 'baleine' && t === 'EEE') return i;
    if (vie === 'oiseaux' && t === 'FFF') return i;
    if (vie === 'cerf' && t === 'FPF') return i;
    if (vie === 'manchot' && b === 'G' && (a === 'E' || c === 'E')) return i;
  }
  return -1;
}
function compte(monde, but) {
  if (VIE[but.quoi]) return habitat(monde, but.quoi) >= 0 ? 1 : 0;
  return [...monde].filter(x => x === but.quoi).length;
}
const reussi = (monde, buts) => buts.every(b => compte(monde, b) >= b.n);

function coups(monde, main) {
  const r = [];
  main.forEach((g, k) => {
    if (main.indexOf(g) !== k) return;
    for (let i = 0; i < monde.length; i++) {
      const s = appliquer(monde, g, i);
      if (s !== monde) r.push([k, i, s]);
    }
  });
  return r;
}

function reglage(niveau, rang) {
  const d = (niveau - 1) * 3 + rang; // 0, 1, 2, ...
  return {
    n: Math.min(12, 8 + Math.floor(d / 4)),
    k: Math.min(8, 3 + Math.floor((d + 1) / 3)),
    chance: Math.max(0.004, 0.16 * Math.pow(0.8, d)),
    outils: ORDRE.slice(0, Math.min(7, 2 + niveau)),
    nouveau: rang === 0 && niveau > 1 && niveau <= 5 ? ORDRE[niveau + 1] : null,
  };
}

// Fabrique une planète forcément réalisable : les buts sont tirés d'une vraie partie jouée au hasard,
// et leur difficulté est la part des parties au hasard qui les atteignent.
function planete(niveau, rang, graine) {
  const r = hasard(graine), c = reglage(niveau, rang), pris = a => a[Math.floor(r() * a.length)];
  let mieux = null;
  for (let essai = 0; essai < 8; essai++) {
    let depart = 'R'.repeat(c.n).split('');
    if (niveau > 1) for (let j = 0; j < 1 + Math.min(2, Math.floor(niveau / 3)); j++)
      depart[Math.floor(r() * c.n)] = pris(niveau > 3 ? ['E', 'G', 'V', 'P'] : ['E', 'P']);
    depart = depart.join('');
    let main = ['comete', 'graines'];
    if (c.nouveau) main.push(c.nouveau);
    else if (niveau === 1) main.push('pluie');
    while (main.length < c.k) main.push(pris(c.outils));
    main = main.slice(0, c.k).sort((a, b) => ORDRE.indexOf(a) - ORDRE.indexOf(b));
    const parties = [];
    for (let p = 0; p < 500; p++) {
      let m = depart, reste = main.slice(); const suite = [];
      while (reste.length) {
        const k = Math.floor(r() * reste.length), g = reste.splice(k, 1)[0], ou = [];
        for (let i = 0; i < c.n; i++) { const s = appliquer(m, g, i); if (s !== m) ou.push(s); }
        if (!ou.length) break;
        m = pris(ou); suite.push(m);
      }
      if (suite.length) parties.push({ suite, entiere: !reste.length });
    }
    const pleines = parties.filter(p => p.entiere);
    for (let t = 0; t < 50 && pleines.length; t++) {
      const { suite } = pris(pleines), fin = suite[suite.length - 1], choix = [];
      for (const q of ['F', 'P', 'E', 'G', 'V']) {
        const nb = compte(fin, { quoi: q });
        if (nb && nb > compte(depart, { quoi: q })) choix.push({ quoi: q, n: nb });
      }
      if (niveau > 1) for (const q in VIE)
        if (habitat(fin, q) >= 0 && habitat(depart, q) < 0) choix.push({ quoi: q, n: 1 }, { quoi: q, n: 1 });
      const buts = [], nb = Math.min(3, 1 + Math.floor(r() * (niveau > 2 ? 3 : 2)));
      while (choix.length && buts.length < nb) {
        const b = choix.splice(Math.floor(r() * choix.length), 1)[0];
        if (!buts.some(x => x.quoi === b.quoi)) buts.push(b);
      }
      if (!buts.length || reussi(depart, buts)) continue;
      if (parties.some(p => reussi(p.suite[0], buts))) continue; // trop court
      const taux = parties.filter(p => p.suite.some(m => reussi(m, buts))).length / parties.length;
      const ecart = Math.abs(Math.log(taux / c.chance)) - (c.nouveau ? 0 : 0.1 * buts.length);
      if (!mieux || ecart < mieux.ecart) mieux = { ecart, taux, depart, main, buts };
    }
  }
  return { depart: mieux.depart, main: mieux.main, buts: mieux.buts, taux: mieux.taux, nouveau: c.nouveau };
}

if (typeof module !== 'undefined') module.exports = { appliquer, reussi, coups, planete, reglage, compte, habitat, hasard };
