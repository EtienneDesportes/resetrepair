// Scène 3D : modèles procéduraux, pilotés par le défilement.
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const B = x => Math.max(0, Math.min(1, x)), k = (t, a, b) => { const x = B((t - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;

/* ---------- Matériaux, avec vision thermique ---------- */
const TH = { uTh: { value: 0 }, uY: { value: 99 }, uP: { value: new T.Vector3() }, uR: { value: 1 }, uH: { value: 1 } };
const patch = m => {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, TH);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq;
      #endif
      vW=(modelMatrix*wq).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW;uniform float uTh,uY,uR,uH;uniform vec3 uP;
      vec3 rampe(float t){t=clamp(t,0.,1.);vec3 a=vec3(.05,.02,.16),b=vec3(.36,.05,.48),c=vec3(.86,.16,.32),d=vec3(1.,.5,.05),e=vec3(1.,.97,.72);
      return t<.25?mix(a,b,t*4.):t<.5?mix(b,c,t*4.-1.):t<.75?mix(c,d,t*4.-2.):mix(d,e,t*4.-3.);}`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float lum=dot(gl_FragColor.rgb,vec3(.3,.6,.1));float dd=distance(vW,uP)/uR;
      float ch=.06+lum*.26+uH*(.62*exp(-dd*dd*7.)+.3*exp(-dd*1.9));
      float zz=step(uY,vW.y)*uTh;gl_FragColor.rgb=mix(gl_FragColor.rgb,rampe(ch),zz);
      gl_FragColor.rgb+=vec3(1.,.55,.2)*uTh*smoothstep(.035,.0,abs(vW.y-uY));`);
  };
  return m;
};
const mat = (c, r = .5, m = 0, x = {}) => patch(new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...x }));
let N;
const mats = () => N = {
  blanc: mat('#e6e8eb', .42, 0, { side: T.DoubleSide }), noir: mat('#0b0c0f', .18, .2), mat: mat('#16181d', .62), gris: mat('#3a3d45', .5, .3), alu: mat('#c9ccd3', .32, .9), acier: mat('#e4e6ea', .22, 1),
  cuivre: mat('#d07a45', .3, 1), or: mat('#e2b45c', .3, 1), puce: mat('#0d0e12', .42, .1), ceram: mat('#b08d5f', .55), vert: mat('#12382f', .5, .1), orange: mat('#1787fc', .45), jaune: mat('#e5b53a', .5), bleu: mat('#20356e', .4, .3),
};
const boite = (w, h, d, m, r = .03, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m); o.position.set(x, y, z); return o; };
const cyl = (r1, r2, h, m, x = 0, y = 0, z = 0, n = 40) => { const o = new T.Mesh(new T.CylinderGeometry(r1, r2, h, n), m); o.position.set(x, y, z); return o; };
const grp = (...o) => { const g = new T.Group(); g.add(...o); return g; };
const inst = (geo, m, L) => { const o = new T.InstancedMesh(geo, m, L.length), M = new T.Matrix4(); L.forEach(([x, y, z, s = 1], i) => o.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x, y, z))); return o; };
const lueur = (c) => { const m = new T.MeshBasicMaterial({ color: c, toneMapped: false }); return m; };

/* ---------- Carte mère : plan XY, face vers +Z ---------- */
function texCarte(w, h) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(2048 * h / w); const g = c.getContext('2d'), W = c.width, H = c.height;
  g.fillStyle = '#0f3029'; g.fillRect(0, 0, W, H);
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.lineJoin = 'round';
  for (let i = 0; i < 90; i++) {
    let x = R() * W, y = R() * H; const n = 2 + Math.floor(R() * 7), a = [60 + R() * 380, 50 + R() * 160, 60 + R() * 420], v = R() > .5, dx = R() > .5 ? 1 : -1, dy = R() > .5 ? 1 : -1;
    g.strokeStyle = R() > .8 ? '#2d7462' : '#1c5145'; g.lineWidth = 4;
    for (let j = 0; j < n; j++) { const q = j * 11; g.beginPath(); if (v) { g.moveTo(x + q, y); g.lineTo(x + q, y + dy * a[0]); g.lineTo(x + q + dx * a[1], y + dy * (a[0] + a[1])); g.lineTo(x + q + dx * a[1], y + dy * (a[0] + a[1] + a[2])); } else { g.moveTo(x, y + q); g.lineTo(x + dx * a[0], y + q); g.lineTo(x + dx * (a[0] + a[1]), y + q + dy * a[1]); g.lineTo(x + dx * (a[0] + a[1] + a[2]), y + q + dy * a[1]); } g.stroke(); }
  }
  for (let i = 0; i < 700; i++) { g.fillStyle = '#c79c55'; g.beginPath(); g.arc(R() * W, R() * H, 4 + R() * 3, 0, 7); g.fill(); g.fillStyle = '#0a1d19'; g.beginPath(); g.arc(R() * W, R() * H, 3, 0, 7); g.fill(); }
  g.fillStyle = '#c8d8d2'; g.font = '24px monospace'; for (let i = 0; i < 90; i++) g.fillText('CRUL'[i % 4] + Math.floor(R() * 900 + 100), R() * W, R() * H);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
function carte(w = 2.2, h = 3.3) {
  const g = new T.Group(), z = .03;
  const dessus = patch(new T.MeshStandardMaterial({ map: texCarte(w, h), roughness: .45, metalness: .15 }));
  const pcb = new T.Mesh(new T.BoxGeometry(w, h, .06), [N.vert, N.vert, N.vert, N.vert, dessus, dessus]); g.add(pcb);
  const u = w / 2.2, v = h / 3.3, P = (x, y) => [x * u, y * v];
  const ajoute = (o, x, y) => { const [a, b] = P(x, y); o.position.x = a; o.position.y = b; g.add(o); return o; };
  ajoute(boite(.92, .92, .05, N.gris, .02, 0, 0, z + .025), -.12, .35); ajoute(boite(.56, .56, .05, N.acier, .02, 0, 0, z + .065), -.12, .35);
  [[-.85, .75], [-.85, .35], [-.85, -.05], [.62, .75], [.62, .35], [.62, -.05]].forEach(([x, y]) => ajoute(boite(.24, .3, .05, N.puce, .012, 0, 0, z + .025), x, y));
  [[-.42, 1.08], [.02, 1.08], [.4, 1.08]].forEach(([x, y]) => ajoute(boite(.3, .22, .05, N.puce, .012, 0, 0, z + .025), x, y));
  for (let i = 0; i < 6; i++) ajoute(boite(.13, .13, .12, N.gris, .025, 0, 0, z + .06), -.6 + i * .19, -.36);
  for (let i = 0; i < 5; i++) { const o = cyl(.055, .055, .14, N.alu, 0, 0, z + .07, 24); o.rotation.x = Math.PI / 2; ajoute(o, -.75 + i * .15, -1.32); }
  ajoute(boite(.4, .3, .05, N.puce, .012, 0, 0, z + .025), -.6, -.85);
  // Connecteurs, sur le bord
  [[-1.02, 1.35, .26, .3], [-1.02, -.5, .22, .2], [-1.02, -.78, .22, .2], [.55, 1.5, .44, .22], [.0, 1.5, .4, .22]].forEach(([x, y, a, b]) => ajoute(boite(a, b, .14, N.acier, .02, 0, 0, z + .07), x, y));
  ajoute(boite(.7, .08, .08, N.blanc, .01, 0, 0, z + .04), .3, -1.5);
  // Petits composants
  let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, L = [];
  while (L.length < 230) { const x = -1 + 2 * R(), y = -1.55 + 3.1 * R(); if ((x > -.65 && x < .4 && y > -.18 && y < .88) || (x > .28 && x < 1.05 && y < -.52 && y > -1.32)) continue; L.push([...P(x, y), z + .013]); }
  // Zone de la panne
  const [fx, fy] = P(.66, -.86);
  const Z = [[-.2, .12], [-.2, 0], [-.2, -.12], [.2, -.1], [.2, -.22], [.08, -.26], [-.05, -.26], [.22, .12], [.1, .2], [-.04, .2]].map(([x, y]) => [fx + x, fy + y, z + .013]); L.push(...Z);
  g.add(inst(new T.BoxGeometry(.044, .03, .026), N.ceram, L)); [-1, 1].forEach(e => g.add(inst(new RoundedBoxGeometry(.016, .034, .03, 2, .004), N.acier, L.map(([x, y, zz]) => [x + e * .027, y, zz]))));
  const ci = boite(.17, .17, .045, N.puce, .008, fx - .03, fy - .11, z + .024); g.add(ci);
  const br = []; for (let i = 0; i < 7; i++) br.push([fx - .1 + i * .0235, fy - .015, z + .006], [fx - .1 + i * .0235, fy - .205, z + .006]); g.add(inst(new T.BoxGeometry(.011, .03, .01), N.acier, br));
  g.add(boite(.012, .34, .004, N.or, .001, fx + .03, fy + .2, z + .001), boite(.09, .05, .004, N.or, .001, fx + .03, fy + .06, z + .001));
  const cond = m => { const c = grp(boite(.042, .034, .032, m, .003), boite(.018, .037, .035, N.acier, .005, -.027), boite(.018, .037, .035, N.acier, .005, .027)); c.position.set(fx + .03, fy + .06, z + .018); return c; };
  const vieux = cond(mat('#3b2417', .8)), neuf = cond(N.ceram); neuf.visible = false; g.add(vieux, neuf);
  // Brucelles : elles viennent de la droite de l'écran
  const pince = new T.Group(); [-1, 1].forEach(e => { const p = cyl(.004, .03, .9, N.acier, 0, .45, 0, 12); p.scale.z = .45; const q = grp(p); q.rotation.z = e * .035; q.position.x = e * .016; pince.add(q); }); pince.visible = false; g.add(pince);
  g.userData = { vieux, neuf, pince, base: vieux.position.clone() }; return g;
}

/* ---------- Modèles ---------- */
function plaque(cote) {
  const nr = 30, nt = 128, p = [], ix = [];
  for (let f = 0; f < 2; f++) for (let i = 0; i <= nr; i++) for (let j = 0; j <= nt; j++) {
    const r = Math.sin(i / nr * Math.PI / 2), a = j / nt * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), m = (Math.abs(c) ** 6 + Math.abs(s) ** 6) ** (-1 / 6);
    const zz = r * m * c, yy = r * m * s, ev = Math.max(0, yy + .15) ** 3 * .26 + Math.max(0, zz) ** 3 * .1 + Math.max(0, -yy) ** 4 * .05;
    p.push(cote * (.5 + ev + (f ? 0 : .06 * (1 - r ** 14))), yy * 1.98, zz * 1.32 + yy * .03);
  }
  const L = nt + 1, O = (nr + 1) * L; for (let f = 0; f < 2; f++) for (let i = 0; i < nr; i++) for (let j = 0; j < nt; j++) { const a = f * O + i * L + j; ix.push(a, a + L, a + 1, a + 1, a + L, a + L + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return new T.Mesh(g, N.blanc);
}
const modele = (g, parts, plus = {}) => { parts.forEach(q => { g.add(q.o); q.b = q.o.position.clone(); }); return { g, parts, ...plus, eclate(e, loin = 0, garde) { parts.forEach((q, i) => { const w = q.n === garde ? 1 : 1 + 2.6 * loin; q.o.position.copy(q.b).addScaledVector(q.d, e * w); q.o.visible = q.n === garde || (loin < .97 && (!q.int || e > .03)); }); } }; };
const V = (x, y, z) => new T.Vector3(x, y, z);
function fond() {
  const c2 = document.createElement('canvas'); c2.width = 1024; c2.height = 660; const x = c2.getContext('2d'), gr = x.createLinearGradient(0, 0, 1024, 660); [['#071233', 0], ['#11295c', .35], ['#1787fc', .7], ['#bfe0ff', 1]].forEach(([c, p]) => gr.addColorStop(p, c)); x.fillStyle = gr; x.fillRect(0, 0, 1024, 660); x.globalAlpha = .22; for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#fff' : '#061029'; x.beginPath(); x.ellipse(200 + i * 130, 700 - i * 30, 420, 260, -.5, 0, 7); x.fill(); }
  const tx = new T.CanvasTexture(c2); tx.colorSpace = T.SRGBColorSpace; return new T.MeshBasicMaterial({ map: tx, toneMapped: false });
}
const F = {
  ps5() {
    const led = lueur('#ffffff'), g = new T.Group();
    const coque = e => { const q = grp(boite(.1, 3.7, 2.42, N.noir, .05, e * .4)); [-1, 1].forEach(z => q.add(boite(.38, 3.7, .05, N.noir, .02, e * .2, 0, z * 1.19))); const l = new T.Mesh(new T.BoxGeometry(.02, 3.5, .015), led); l.position.set(e * .47, .05, 1.215); q.add(l, boite(.38, .05, 2.4, N.noir, .02, e * .2, 1.84)); if (e > 0) { q.add(boite(.035, .26, .02, N.gris, .01, .15, -.5, 1.22), boite(.05, .13, .02, N.gris, .01, .15, -.95, 1.22), boite(.05, .13, .02, N.gris, .01, .15, -1.2, 1.22)); } return q; };
    const vent = new T.Group(); const hel = new T.Group(); for (let i = 0; i < 17; i++) { const p = boite(.13, .52, .02, N.gris, .008); p.position.y = .55; const q = grp(p); p.rotation.y = .7; q.rotation.x = i / 17 * 2 * Math.PI; hel.add(q); } const moy = cyl(.3, .3, .16, N.noir); moy.rotation.z = Math.PI / 2; hel.add(moy);
    const an = new T.Mesh(new T.TorusGeometry(.9, .06, 16, 64), N.mat); an.rotation.y = Math.PI / 2; vent.add(hel, an, boite(.03, 2, 2, N.mat, .01, -.1)); vent.position.set(-.2, .6, 0);
    const rad = new T.Group(); rad.add(inst(new T.BoxGeometry(.2, 2.3, .018), N.alu, Array.from({ length: 38 }, (_, i) => [0, 0, -1 + i * .054])), boite(.05, 1.0, 1.0, N.cuivre, .02, .13)); [-.7, -.25, .25, .7].forEach(y => { const c = cyl(.045, .045, 2.1, N.cuivre, -.02, y); c.rotation.x = Math.PI / 2; rad.add(c); }); rad.position.set(-.05, .4, 0);
    const c = carte(), cg = grp(c); c.rotation.y = Math.PI / 2; cg.position.x = .12;
    const alim = grp(boite(.2, .8, 2.1, N.mat, .03), boite(.24, .5, .5, N.jaune, .02, .03, 0, -.6), ...[.0, .3, .6].map(z => { const q = cyl(.12, .12, .3, N.bleu, .05, .1, z); q.rotation.z = Math.PI / 2; return q; })); alim.position.set(.25, -1.3, 0);
    const m = modele(g, [{ n: 'plg', o: grp(plaque(-1)), d: V(-3.1, 0, 0) }, { n: 'cg', o: coque(-1), d: V(-2.3, 0, 0) }, { n: 'vent', o: vent, d: V(-1.45, 0, 0) }, { n: 'rad', o: rad, d: V(-.6, 0, 0) }, { n: 'carte', o: cg, d: V(.25, 0, 0) }, { n: 'alim', o: alim, d: V(1.15, 0, 0) }, { n: 'cd', o: coque(1), d: V(2.05, 0, 0) }, { n: 'pld', o: grp(plaque(1)), d: V(3, 0, 0) }], { carte: c, led, tourne: hel });
    return m;
  },
  xbox() {
    const g = new T.Group(), led = lueur('#ffffff'), haut = new T.Group(), L = [], G = [];
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { L.push([i * .145, 0, j * .145]); G.push([i * .145, -.02, j * .145]); }
    haut.add(boite(1.84, .12, 1.84, N.mat, .05), inst(new T.CylinderGeometry(.052, .052, .01, 20), mat('#050607', .9), L.map(([x, , z]) => [x, .061, z])), inst(new T.TorusGeometry(.05, .008, 6, 20).rotateX(Math.PI / 2), mat('#0c3d1c', .5, 0, { emissive: '#0a5a22', emissiveIntensity: .35 }), G.map(([x, , z]) => [x, .064, z]))); haut.position.y = 1.86;
    const corps = grp(boite(1.84, 3.7, .06, N.mat, .02, 0, 0, .89), boite(.9, .03, .02, N.noir, .005, -.35, -1.1, .925), boite(.12, .06, .02, N.noir, .01, .6, -1.5, .925)); const lp = new T.Mesh(new T.CircleGeometry(.065, 32), led); lp.position.set(-.66, 1.55, .922); corps.add(lp);
    const c = carte(1.6, 3.2); c.position.set(0, 0, .15);
    const rad = grp(inst(new T.BoxGeometry(.02, 2.2, .5), N.alu, Array.from({ length: 28 }, (_, i) => [-.75 + i * .055, 0, 0]))); rad.position.set(0, -.1, -.3);
    const vent = grp(cyl(.7, .7, .2, N.gris, 0, 1.5)); const dos = grp(boite(1.84, 3.7, .06, N.mat, .02, 0, 0, -.89), boite(.06, 3.7, 1.8, N.mat, .02, -.89), boite(.06, 3.7, 1.8, N.mat, .02, .89), boite(1.84, .06, 1.84, N.mat, .02, 0, -1.84));
    return modele(g, [{ o: haut, d: V(0, 1.1, 0) }, { o: corps, d: V(0, 0, 2.2) }, { o: c, d: V(0, 0, 1.2) }, { o: rad, d: V(0, 0, .3) }, { o: vent, d: V(0, .5, 0) }, { o: dos, d: V(0, 0, -.9) }], { led });
  },
  portable() {
    const g = new T.Group(), led = fond();
    const ecran = new T.Group(); const e = new T.Mesh(new T.PlaneGeometry(4, 2.58), led); e.position.set(0, 1.42, .041); ecran.add(boite(4.2, 2.82, .07, N.alu, .035, 0, 1.41), boite(4.1, 2.72, .012, N.noir, .006, 0, 1.41, .034), e); ecran.position.set(0, .1, -1.38); ecran.rotation.x = -.3;
    const T2 = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 14; i++) T2.push([-1.72 + i * .265, .052, -.95 + j * .25]);
    const clav = grp(boite(4.2, .05, 2.8, N.alu, .025), boite(3.8, .01, 1.36, N.noir, .005, 0, .024, -.45), inst(new RoundedBoxGeometry(.225, .03, .21, 2, .012), N.mat, T2), boite(1.5, .008, .85, N.acier, .003, 0, .026, .82)); clav.position.y = .06;
    const c = carte(1.3, 3.8); c.rotation.set(-Math.PI / 2, 0, Math.PI / 2, 'YXZ'); c.rotation.set(-Math.PI / 2, 0, Math.PI / 2); c.position.set(0, 0, -.55);
    const bat = grp(...[-1.3, 0, 1.3].map(q => boite(1.2, .05, 1, N.noir, .03, q, 0, .75))), bas = grp(boite(4.2, .06, 2.8, N.alu, .03)); bas.position.y = -.06;
    g.position.y = -.9; return modele(grp(g), [{ o: ecran, d: V(0, 1.5, -.5) }, { o: clav, d: V(0, .95, 0) }, { o: c, int: 1, d: V(0, .2, 0) }, { o: bat, d: V(0, -.35, 0) }, { o: bas, d: V(0, -.95, 0) }], { led, y: -.9 });
  },
  ampli() {
    const g = new T.Group(), led = lueur('#ffb35c');
    const face = grp(boite(4.4, 1.35, .12, N.alu, .03, 0, 0, 1.5)); const bouton = (r, x, y) => { const b = grp(cyl(r, r * 1.04, .26, N.acier), boite(.03, .02, r * .7, N.noir, .004, 0, .135, -r * .55)); b.rotation.x = Math.PI / 2; b.rotation.y = 0; b.position.set(x, y, 1.68); face.add(b); return b; }; const vol = bouton(.36, 1.55, 0); bouton(.13, .75, -.3); bouton(.13, .3, -.3); bouton(.13, -.15, -.3);
    [-1.55, -.75].forEach(x => { const v = new T.Mesh(new T.PlaneGeometry(.68, .5), led); v.position.set(x, .22, 1.566); const a = boite(.012, .36, .01, N.noir, .002, 0, .14); const q = grp(a); q.position.set(x, .02, 1.58); q.rotation.z = .5; q.name = 'aig'; face.add(boite(.76, .58, .03, N.noir, .02, x, .22, 1.55), v, q); });
    const F2 = []; for (let i = 0; i < 26; i++) F2.push([-1.9 + i * .152, .025, 0]); const capot = grp(boite(4.3, .05, 2.9, N.mat, .02), inst(new T.BoxGeometry(.06, .012, 2), mat('#040506', .9), F2)); capot.position.y = .68;
    const c = carte(1.9, 2.5); c.rotation.x = -Math.PI / 2; c.position.set(.95, -.45, 0); const tore = new T.Mesh(new T.TorusGeometry(.5, .3, 24, 64), N.cuivre); tore.rotation.x = Math.PI / 2; tore.position.set(-1.2, -.25, .2);
    const caps = grp(...[0, 1, 2, 3].map(i => cyl(.17, .17, .6, N.bleu, -.35, -.2, -1 + i * .5))); const bas = grp(boite(4.3, .08, 2.9, N.mat, .02, 0, -.66), boite(4.3, 1.3, .06, N.mat, .02, 0, 0, -1.42), boite(.06, 1.3, 2.9, N.mat, .02, -2.12), boite(.06, 1.3, 2.9, N.mat, .02, 2.12));
    return modele(g, [{ o: capot, d: V(0, 1.7, 0) }, { o: face, d: V(0, 0, 1.3) }, { o: grp(c), d: V(0, 1, 0) }, { o: grp(tore), d: V(0, .85, 0) }, { o: caps, d: V(0, 1.15, 0) }, { o: bas, d: V(0, -.5, 0) }], { led, vol });
  },
  switch() {
    const g = new T.Group(), led = fond(), pad = (s, m) => { const q = grp(boite(.72, 2, .22, m, .1, s * 2.02)); const st = grp(cyl(.17, .19, .16, N.noir)); st.rotation.x = Math.PI / 2; st.position.set(s * 2.02, s < 0 ? .5 : -.12, .17); q.add(st); [[0, .15], [.15, 0], [0, -.15], [-.15, 0]].forEach(([x, y]) => { const b = cyl(.065, .065, .05, N.noir, s * 2.02 + x, y + (s < 0 ? -.2 : .5), .12); b.rotation.x = Math.PI / 2; q.add(b); }); return q; };
    const e = new T.Mesh(new T.PlaneGeometry(2.9, 1.62), led); e.position.z = .122; const c = carte(1.7, 3); c.rotation.z = Math.PI / 2;
    return modele(g, [{ o: pad(-1, mat('#1787fc', .5)), d: V(-1, 0, 0) }, { o: pad(1, mat('#d8dade', .5)), d: V(1, 0, 0) }, { o: grp(boite(3.3, 1.98, .06, N.noir, .02, 0, 0, .085), e), d: V(0, 0, 1.4) }, { o: grp(c), int: 1, d: V(0, 0, .5) }, { o: grp(boite(3.3, 1.98, .1, N.mat, .04, 0, 0, -.06)), d: V(0, 0, -.8) }], { led });
  },
  // Unité extérieure de pompe à chaleur
  pac() {
    const g = new T.Group(), x0 = -.55, pal = new T.Group();
    for (let i = 0; i < 5; i++) { const q = new T.Group(), p = boite(.5, .95, .035, N.gris, .015, 0, .62); p.rotation.y = .5; q.add(p); q.rotation.z = i / 5 * Math.PI * 2; pal.add(q); }
    const moyeu = cyl(.24, .24, .22, N.mat); moyeu.rotation.x = Math.PI / 2; pal.add(moyeu); pal.position.set(x0, 0, .42);
    const an = (r, t, m, z) => { const o = new T.Mesh(new T.TorusGeometry(r, t, 10, 72), m); o.position.set(x0, 0, z); return o; };
    const sh = new T.Shape(); sh.moveTo(-2.1, -1.55); sh.lineTo(2.1, -1.55); sh.lineTo(2.1, 1.55); sh.lineTo(-2.1, 1.55); sh.closePath(); const tr = new T.Path(); tr.absarc(x0, 0, 1.24, 0, Math.PI * 2, true); sh.holes.push(tr);
    const tole = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: false, curveSegments: 48 }), N.blanc); tole.position.z = .72;
    const fentes = grp(...Array.from({ length: 9 }, (_, i) => boite(.72, .03, .02, N.gris, .008, 1.5, -.95 + i * .13, .775))), ecran = boite(.62, .3, .03, N.noir, .02, 1.5, 1.02, .775), trait = boite(.34, .035, .012, N.orange, .005, 1.5, 1.02, .797);
    const face = grp(tole, fentes, ecran, trait, an(1.24, .045, N.gris, .78)), grille = grp(...[.35, .55, .75, .95, 1.12].map(r => an(r, .012, N.mat, .82)), ...[0, 1, 2, 3].map(i => { const b = boite(2.46, .022, .022, N.mat, .005, x0, 0, .81); b.rotation.z = i * Math.PI / 4; return b; }));
    const ailettes = grp(inst(new T.BoxGeometry(.012, 2.7, .28), N.alu, Array.from({ length: 58 }, (_, i) => [-1.9 + i * .047, 0, -.5]))), tubes = grp(...[-1, -.5, 0, .5, 1].map(y => { const t = cyl(.05, .05, 2.8, N.cuivre, -.55, y, -.32, 16); t.rotation.z = Math.PI / 2; return t; }));
    const c = carte(1, 2.1); c.position.set(1.5, .15, .25); const comp = grp(cyl(.36, .36, 1, N.mat, 1.5, -.95, -.25));
    const caisse = grp(boite(4.2, .06, 1.5, N.blanc, .02, 0, 1.55), boite(4.2, .06, 1.5, N.blanc, .02, 0, -1.55), boite(.06, 3.1, 1.5, N.blanc, .02, -2.08), boite(.06, 3.1, 1.5, N.blanc, .02, 2.08), boite(.9, .14, 1.6, N.mat, .02, -1.4, -1.65), boite(.9, .14, 1.6, N.mat, .02, 1.4, -1.65));
    return modele(g, [{ o: grille, d: V(0, 0, 3) }, { o: face, d: V(0, 0, 2.2) }, { o: pal, d: V(0, 0, 1.5) }, { o: grp(c), d: V(.5, 0, 1.3) }, { o: grp(ailettes, tubes), d: V(0, 0, -.5) }, { o: comp, d: V(0, 0, 0) }, { o: caisse, d: V(0, 0, -1.4) }], {});
  },
  robot() {
    const g = new T.Group(), led = lueur('#ffffff'), verre = mat('#bcd4ee', .05, .05, { transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false });
    const socle = grp(boite(2.7, .1, 2.3, N.mat, .04, 0, -2.0), boite(.12, 1.42, 2.2, N.blanc, .06, -1.29, -1.25), boite(.12, 1.42, 2.2, N.blanc, .06, 1.29, -1.25), boite(2.7, 1.42, .1, N.blanc, .05, 0, -1.25, -1.1), ...[-1, 1].map(x => cyl(.16, .18, .1, N.noir, x, -2.08, .85, 24)));
    const bouton = cyl(.34, .37, .2, N.acier, .72, -1.25, 1.26, 48), repere = boite(.05, .2, .03, N.orange, .01, .72, -1.12, 1.37); bouton.rotation.x = Math.PI / 2; const ec = new T.Mesh(new T.PlaneGeometry(.62, .2), led); ec.position.set(-.55, -1.05, 1.226);
    const facade = grp(boite(2.7, 1.42, .1, N.blanc, .05, 0, -1.25, 1.13), boite(.95, .42, .04, N.noir, .04, -.55, -1.05, 1.19), ec, bouton, repere, ...[0, 1, 2].map(k => boite(.24, .16, .05, k ? N.gris : N.orange, .04, -.88 + k * .33, -1.55, 1.2)));
    const c = carte(1.15, 1.9); c.rotation.z = Math.PI / 2; c.position.set(0, -1.27, .75);
    const moteur = grp(cyl(.62, .62, .95, N.gris, 0, -1.35, -.2, 48), ...[0, 1, 2].map(k => cyl(.66, .66, .12, N.cuivre, 0, -1.62 + k * .27, -.2, 48)), cyl(.12, .12, .5, N.acier, 0, -.75, -.2, 24));
    const dessus = grp(boite(2.7, .16, 2.3, N.blanc, .07, 0, -.5), cyl(1.08, 1.16, .12, N.gris, 0, -.37, 0, 64), cyl(.17, .17, .3, N.acier, 0, -.22, 0, 24));
    const anse = grp(boite(.5, .16, .3, N.mat, .07, 1.3, .92), boite(.5, .16, .3, N.mat, .07, 1.3, -.02), boite(.18, 1.1, .3, N.mat, .08, 1.55, .45)), ann = (y, r, m) => { const o = new T.Mesh(new T.TorusGeometry(r, .035, 14, 72), m); o.rotation.x = Math.PI / 2; o.position.y = y; return o; };
    const bol = grp(new T.Mesh(new T.CylinderGeometry(1.2, 1.02, 1.5, 72, 1, true), verre), ann(1.2, 1.2, N.acier), ann(-.28, 1.02, N.acier), ...[0, 1, 2, 3].map(k => boite(.22, .025, .01, N.blanc, .004, -.35, .1 + k * .25, 1.09 + k * .03)), anse); bol.children[0].position.y = .45;
    const pale = (y, a) => { const o = boite(1.45, .035, .24, N.acier, .015, 0, y); o.rotation.set(.16, a, .1); return o; }, lame = grp(cyl(.13, .2, .95, N.mat, 0, .2, 0, 32), pale(-.08, .35), pale(.22, 1.9));
    const couvercle = grp(cyl(1.23, 1.25, .14, N.mat, 0, 1.3, 0, 72), cyl(1.0, 1.2, .1, N.gris, 0, 1.41, 0, 72), cyl(.36, .4, .55, N.mat, .35, 1.7, -.1, 48), cyl(.3, .33, .34, N.orange, .35, 2.05, -.1, 48));
    return modele(g, [{ o: couvercle, d: V(0, 1.5, 0) }, { o: lame, d: V(0, .95, 0) }, { o: bol, d: V(0, .5, 0) }, { o: dessus, d: V(0, .05, 0) }, { o: facade, d: V(0, -.25, 3) }, { o: grp(c), int: 1, d: V(0, -.12, 1.7) }, { o: moteur, int: 1, d: V(0, -.25, .3) }, { o: socle, d: V(0, -.35, -.9) }], { led, mixe: lame });
  },
  cle() {
    const g = new T.Group(), f = (z, m) => boite(1.7, 2.7, .2, m, .3, 0, 0, z), touche = (y, m) => boite(.95, .5, .1, m, .12, 0, y, .24), trait = y => boite(.3, .06, .02, N.blanc, .01, 0, y, .295);
    const c = carte(1.3, 2.1); const pile = cyl(.48, .48, .1, N.acier); pile.rotation.x = Math.PI / 2; pile.position.set(0, -.5, -.02); const an = new T.Mesh(new T.TorusGeometry(.3, .05, 16, 48), N.acier); an.position.set(0, -1.55, 0);
    const lame = grp(boite(.34, 1.5, .1, N.acier, .03, 0, 2, 0), boite(.07, 1.3, .12, N.gris, .01, 0, 1.95, 0), boite(.7, .3, .24, N.gris, .06, 0, 1.38, 0)); g.scale.setScalar(.86); g.position.y = -.25;
    return modele(grp(g), [{ o: grp(touche(.7, N.gris), trait(.7), touche(.08, N.gris), trait(.08), touche(-.54, N.orange), trait(-.54)), d: V(0, 0, 2.4) }, { o: f(.12, N.mat), d: V(0, 0, 1.6) }, { o: grp(c), int: 1, d: V(0, 0, .8) }, { o: pile, int: 1, d: V(0, 0, 0) }, { o: grp(f(-.1, N.noir), an, lame), d: V(0, 0, -.9) }].map(q => { g.add(q.o); return q; }), { sousGroupe: g });
  },
  meuleuse() {
    const g = new T.Group(), h = (r1, r2, l, m, x) => { const o = cyl(r1, r2, l, m, x); o.rotation.z = Math.PI / 2; return o; };
    const corps = grp(h(.4, .46, 1.7, N.orange, .1), h(.34, .4, 1.5, N.mat, 1.65), h(.47, .47, .12, N.mat, -.76), ...[0, 1, 2, 3].map(i => h(.475 - i * .008, .475 - i * .008, .035, N.mat, .1 + i * .13)), boite(.5, .1, .18, N.noir, .04, .55, .45));
    const tete = grp(h(.36, .44, .75, N.alu, -1.15), cyl(.42, .42, .6, N.alu, -1.6, -.12)), disque = cyl(1.05, 1.05, .05, mat('#5b4a42', .9), -1.6, -.58, 0, 64), garde = new T.Mesh(new T.CylinderGeometry(1.14, 1.14, .3, 48, 1, true, -.2, Math.PI), mat('#3a3d45', .4, .6, { side: T.DoubleSide })); garde.position.set(-1.6, -.45, 0);
    const poignee = cyl(.16, .2, 1.25, N.mat, -1.35, .05, .95); poignee.rotation.x = Math.PI / 2;
    return modele(g, [{ o: corps, d: V(.8, 0, 0) }, { o: grp(tete, garde, poignee), d: V(-.4, 0, 0) }, { o: grp(disque, cyl(.2, .2, .08, N.acier, -1.6, -.63)), d: V(0, -1, 0) }], {});
  },
  mixage() {
    const g = new T.Group(), pan = grp(boite(5, .16, 3.2, N.mat, .06)), haut = grp(boite(5, .14, 1.1, N.mat, .05)); haut.position.set(0, .36, -1.98); haut.rotation.x = .75;
    const cotes = grp(boite(.16, .62, 3.5, N.gris, .06, -2.56, -.12, 0), boite(.16, .62, 3.5, N.gris, .06, 2.56, -.12, 0), boite(4.95, .5, 3.2, N.noir, .05, 0, -.28, 0));
    const teintes = [N.orange, N.bleu, N.acier, N.acier];
    for (let i = 0; i < 12; i++) { const x = -2.2 + i * .36, y = Math.sin(i * 1.9) * .28; pan.add(boite(.05, .02, 1.15, N.noir, .008, x, .085, .8), boite(.2, .13, .3, i > 9 ? N.orange : N.acier, .03, x, .15, .8 + y), boite(.17, .05, .12, i % 3 ? N.gris : N.bleu, .02, x, .095, .05)); for (let k = 0; k < 4; k++) pan.add(cyl(.085, .1, .14, teintes[k], x, .15, -.28 - k * .33, 20)); }
    haut.add(boite(1.7, .03, .72, N.noir, .02, 1.3, .08, 0)); for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) haut.add(cyl(.11, .11, .05, N.acier, -2.2 + i * .3, .08, -.2 + k * .4, 20));
    const led = lueur('#59d98a'); for (let i = 0; i < 10; i++) { const m = new T.Mesh(new T.PlaneGeometry(.09, .1 + .42 * Math.abs(Math.sin(i * 1.3))), led); m.rotation.x = -Math.PI / 2; m.position.set(.65 + i * .145, .1, .1); haut.add(m); }
    g.scale.setScalar(.8); g.rotation.x = .1; return modele(grp(g), [pan, haut, cotes].map(o => { g.add(o); return { o, d: V(0, 0, 0) }; }), { led });
  },
  lumieres() {
    const g = new T.Group(), pan = grp(boite(4.6, .2, 2.5, N.mat, .08), boite(4.62, .5, 2.4, N.noir, .08, 0, -.25, 0)), ecrans = grp();
    [-1.15, 1.15].forEach((x, q) => { const e = grp(boite(2.2, 1.5, .14, N.mat, .06), boite(2.02, 1.32, .02, N.noir, .02, 0, 0, .075)); const T4 = ['#1787fc', '#ff8a3d', '#8a5cff', '#22c39a', '#ff4d6d', '#ffd24a']; for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) { const m = new T.Mesh(new T.PlaneGeometry(.32, .32), new T.MeshBasicMaterial({ color: T4[(i * 2 + k * 3 + q) % 6] })); m.position.set(-.76 + i * .38, .4 - k * .4, .09); e.add(m); } e.position.set(x, 1, -1.25); e.rotation.x = -.38; ecrans.add(e); });
    for (let i = 0; i < 8; i++) { const x = -2 + i * .34; pan.add(boite(.05, .02, .95, N.gris, .008, x, .105, .55), boite(.2, .13, .26, N.acier, .03, x, .17, .55 + Math.cos(i * 1.7) * .26), boite(.2, .05, .14, i % 2 ? N.bleu : N.orange, .02, x, .115, -.15), boite(.2, .05, .14, N.gris, .02, x, .115, -.38)); }
    for (let i = 0; i < 4; i++) pan.add(cyl(.13, .15, .2, N.acier, .95 + i * .38, .2, -.3, 24)); for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) pan.add(boite(.24, .06, .2, k === 2 && i === 3 ? N.orange : N.gris, .03, .95 + i * .38, .12, .2 + k * .3));
    g.position.y = -.35; g.scale.setScalar(.86); return modele(grp(g), [pan, ecrans].map(o => { g.add(o); return { o, d: V(0, 0, 0) }; }), {});
  },
  camera() {
    const g = new T.Group(), z = (r1, r2, l, m, p) => { const o = cyl(r1, r2, l, m, 0, 0, p); o.rotation.x = Math.PI / 2; return o; };
    const corps = grp(boite(1.5, 1.6, 2.7, N.mat, .12), boite(.05, .9, 1.7, N.gris, .02, .76, .1, -.1), boite(.03, .5, .7, N.noir, .02, .795, .22, .2), ...[0, 1, 2].map(i => boite(.05, .12, .22, N.acier, .02, .8, -.32, -.65 + i * .36)), boite(.03, .07, .9, N.orange, .01, .77, -.6, -.1));
    const optique = grp(z(.62, .62, .5, N.noir, 1.55), z(.68, .68, .2, N.gris, 1.75), z(.7, .64, .7, N.mat, 2.2), z(.645, .645, .05, N.orange, 1.92)); const verre = new T.Mesh(new T.SphereGeometry(.56, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), mat('#16346f', .05, .3)); verre.rotation.x = Math.PI / 2; verre.scale.y = .3; verre.position.z = 2.42; optique.add(verre);
    const poignee = grp(boite(.26, .2, 2.1, N.mat, .08, 0, 1.4, .1), boite(.24, .6, .22, N.mat, .06, 0, 1.08, .95), boite(.24, .6, .22, N.mat, .06, 0, 1.08, -.75)), micro = grp(z(.13, .13, 1.7, N.gris, 1.1)); micro.position.set(.42, 1.15, .1);
    const viseur = grp(z(.26, .3, .9, N.noir, -1.2)); viseur.position.set(-.5, .75, 0); g.position.z = -.6; g.scale.setScalar(.95);
    return modele(grp(g), [corps, optique, poignee, micro, viseur].map(o => { g.add(o); return { o, d: V(0, 0, 0) }; }), {});
  },
  carte() { const c = carte(2.6, 3.7); return modele(new T.Group(), [{ o: grp(c), d: V(0, 0, 0) }], {}); },
};
const POSE = { ps5: [-.62, .1, 1], xbox: [-.6, .3, 1], portable: [-.5, .28, .76], ampli: [-.5, .36, .74], switch: [-.45, .2, 1], carte: [-.55, .25, 1], pac: [-.55, .22, .95], robot: [-.5, .2, .8], cle: [-.5, .15, 1], meuleuse: [-.5, .5, 1.05], camera: [.72, .2, .95], mixage: [-.45, .62, .9], lumieres: [-.45, .38, .9] };
const SOL = { portable: -1.35, ampli: -1.3, pac: -1.85, robot: -1.75 , cle: -2.05, meuleuse: -1.2, camera: -1.1, mixage: -1, lumieres: -1.1 };

/* ---------- Moteur ---------- */
export function creer(canvas, fixe) {
  let r; try { r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  const petit = innerWidth < 800; let pr = Math.min(devicePixelRatio || 1, petit ? 2 : 1.75), lent = 0; r.setPixelRatio(pr); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  mats(); const S = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .05, 100), pm = new T.PMREMGenerator(r); S.environment = pm.fromScene(new RoomEnvironment(), .03).texture; S.environmentIntensity = .75;
  const cle = new T.DirectionalLight('#fff', 1.7); cle.position.set(4, 6, 6); const contre = new T.DirectionalLight('#8fbcff', 1.6); contre.position.set(-6, 2, -4); S.add(cle, contre);
  const so = document.createElement('canvas'); so.width = so.height = 256; { const c = so.getContext('2d'), g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(17,41,92,.2)'); g.addColorStop(.5, 'rgba(17,41,92,.06)'); g.addColorStop(1, 'rgba(17,41,92,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
  const ombre = new T.Mesh(new T.PlaneGeometry(7, 5), new T.MeshBasicMaterial({ map: new T.CanvasTexture(so), transparent: true, depthWrite: false })); ombre.rotation.x = -Math.PI / 2; ombre.position.y = -2.25; S.add(ombre);
  const M = {}, piv = new T.Group(); S.add(piv);
  const get = n => { if (!M[n]) { M[n] = F[n](); piv.add(M[n].g); M[n].g.visible = false; } return M[n]; };
  let nom = 'ps5', voulu = 'ps5', sw = 1, w = 0, h = 0, t0 = performance.now(), dern = t0, mx = 0, my = 0, sx = 0, sy = 0, px = 0;
  const cible = new T.Vector3(), P = new T.Vector3();
  const taille = () => { const b = canvas.getBoundingClientRect(); if (b.width !== w || b.height !== h) { w = b.width; h = b.height; r.setSize(w, h, false); cam.aspect = w / h; } };
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  const api = {
    choisir(n) { if (F[n]) voulu = n; }, forcer(n) { nom = voulu = n; sw = 1; t0 = performance.now(); }, get nom() { return nom; },
    projette(n, out) { const q = M.ps5?.parts.find(x => x.n === n); if (!q) return; q.o.getWorldPosition(P).project(cam); out.x = (P.x * .5 + .5) * w; out.y = (-P.y * .5 + .5) * h; },
    // e : { s: avancement du récit (ou null), h: défilement du premier écran 0..1, dx, dy: décalage }
    rendre(e) {
      taille(); if (!w || !h) return; const now = performance.now(), dt = Math.min(.05, (now - dern) / 1000), T0 = (now - t0) / 1000; dern = now; if (dt > .04) { if (++lent > 45 && pr > .7) { pr *= .75; r.setPixelRatio(pr); w = 0; lent = 0; } } else if (lent) lent--;
      const recit = e.s != null; if (recit) { if (nom !== 'ps5') { nom = voulu = 'ps5'; sw = 1; } } else if (voulu !== nom && sw >= 1) sw = 0;
      if (sw < 1) { sw = Math.min(1, sw + dt * 1.9); if (sw > .5 && nom !== voulu) nom = voulu; }
      const m = get(nom); for (const n in M) M[n].g.visible = n === nom;
      const po = POSE[nom], ech = sw < 1 ? Math.abs(Math.cos(sw * Math.PI)) ** .6 : 1; let ry, rx, dist, ex, loin = 0, th = 0, uy = 99, zoom = 0, led = 1, ombreO = 1;
      sx += (mx - sx) * Math.min(1, dt * 4); sy += (my - sy) * Math.min(1, dt * 4);
      const cd = nom === 'ps5' ? M.ps5.carte.userData : null;
      if (!recit) {
        const ent = fixe ? 1 : k(T0, .1, 1.9); ex = (1 - ent) * 1.15 + (e.h || 0) * .62;
        ry = po[0] + sx * .7 + (1 - ent) * -1.6 + (fixe ? 0 : Math.sin(now / 2600) * .1) + (sw < 1 ? (1 - k(sw, 0, 1)) * -3.1 : 0) - (e.h || 0) * .5; rx = po[1] + sy * .3; dist = 11.6 + ex * 5; piv.position.y = (m.y || 0) + (fixe ? 0 : Math.sin(now / 1500) * .05); ombreO = 1 - B(ex);
        if (cd) { cd.vieux.visible = true; cd.neuf.visible = cd.pince.visible = false; cd.vieux.position.copy(cd.base); }
      } else {
        const s = e.s, ouv = k(s, .05, .24), fer = k(s, .8, .92); ex = ouv * (1 - fer); loin = k(s, .3, .4) * (1 - k(s, .76, .84)); zoom = k(s, .47, .57) * (1 - k(s, .72, .8));
        const face = k(s, .3, .42) * (1 - k(s, .74, .86)); ry = mix(mix(-.62, -.42, ouv), -Math.PI / 2 + .12, face) + sx * .22 * (1 - zoom * .7) + fer * .15; rx = mix(.12, mix(.02, -.0, face), ouv) + sy * .12;
        th = k(s, .37, .39) * (1 - k(s, .6, .64)); uy = mix(2.1, -2.1, k(s, .38, .49)); if (s > .56) uy = -9; dist = mix(mix(11.6, 18, ex), 11, loin * (1 - fer)); piv.position.y = 0; ombreO = 1 - B(ex * 2); led = s > .9 ? k(s, .92, .95) : 0;
        const o = k(s, .615, .66), v = k(s, .665, .71); cd.vieux.visible = o < 1; cd.neuf.visible = v > 0; const haut = V(.32, .3, .42);
        cd.vieux.position.copy(cd.base).addScaledVector(haut, o); cd.neuf.position.copy(cd.base).addScaledVector(haut, 1 - v);
        const pi = k(s, .585, .615), sor = k(s, .71, .74); cd.pince.visible = pi > 0 && sor < 1; cd.pince.position.copy(cd.base).addScaledVector(haut, o < 1 ? Math.max(1 - pi, o) : Math.max(1 - v, sor)); cd.pince.rotation.set(.95, 0, -.75);
      }
      piv.rotation.set(rx, ry, 0); const z = e.z || 1; piv.scale.setScalar(Math.max(.001, ech * po[2] * z)); m.eclate(ex, loin, 'carte');
      if (m.tourne) m.tourne.rotation.x += dt * 4; if (m.mixe && !fixe) m.mixe.rotation.y += dt * 5; if (m.vol) { m.vol.rotation.y = Math.sin(now / 1400) * 1.1; m.g.traverse(q => { if (q.name === 'aig') q.rotation.z = .15 + Math.sin(now / 170 + q.position.x) * .22 + Math.sin(now / 430) * .3; }); }
      if (m.led) m.led.map ? m.led.color.setScalar(mix(.05, 1, led)) : m.led.color.set(nom === 'ps5' ? '#bcd6ff' : nom === 'ampli' ? '#ffb35c' : '#ffffff').multiplyScalar(mix(.03, 1.3, led));
      S.updateMatrixWorld(); if (cd) cd.vieux.parent.localToWorld(TH.uP.value.copy(cd.base));
      TH.uTh.value = th; TH.uY.value = uy; TH.uR.value = mix(1.25, .42, zoom); TH.uH.value = th;
      const large = w / h, fac = Math.max(1, (recit ? mix(1, 1.35, ex) : 1.05) / large * (recit ? mix(1, .72, loin) : 1));
      cible.set(0, 0, 0).lerp(TH.uP.value, zoom); cam.position.set(cible.x, cible.y, cible.z + mix(dist * fac, 1.75 * Math.max(1, .8 / large), zoom)); cam.lookAt(cible);
      const dx = e.dx || 0, dy = e.dy || 0; cam.setViewOffset(w, h, -dx * w, -dy * h, w, h);
      ombre.material.opacity = e.sansOmbre ? 0 : ombreO * ech; ombre.scale.setScalar(z); ombre.position.y = z * (SOL[nom] || -2.25); r.render(S, cam);
    },
  };
  return api;
}
window.Scene3D = creer; dispatchEvent(new Event('scene3d'));
