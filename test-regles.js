// node test-regles.js : vérifie que chaque planète générée a une solution, et mesure sa difficulté.
const { planete, coups, reussi } = require('./regles.js');
function solution(p) { // plus court chemin
  let f = new Map([[p.depart + '|' + p.main.join(), [p.depart, p.main]]]);
  for (let t = 1; t <= p.main.length; t++) {
    const s = new Map();
    for (const [m, main] of f.values()) for (const [k, , n] of coups(m, main)) {
      if (reussi(n, p.buts)) return t;
      const r = main.filter((_, j) => j !== k); s.set(n + '|' + r.join(), [n, r]);
    }
    if (s.size > 400000) return '>' + t;
    f = s;
  }
  return null;
}
let rate = 0, lent = 0;
for (let niv = 1; niv <= 8; niv++) for (let rang = 0; rang < 3; rang++) for (let e = 0; e < 4; e++) {
  const t0 = performance.now(), p = planete(niv, rang, niv * 1000 + rang * 100 + e);
  lent = Math.max(lent, performance.now() - t0);
  const s = solution(p); if (s === null) rate++;
  if (e < 2) console.log(niv, rang, p.depart, p.main.join(','), p.buts.map(b => b.n + b.quoi).join(' + '), 'hasard', (p.taux * 100).toFixed(1) + '%', 'min', s, '/', p.main.length);
}
console.log('impossibles :', rate, '| génération max', Math.round(lent), 'ms');
process.exit(rate ? 1 : 0);
