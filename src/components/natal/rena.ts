// @ts-nocheck — motor de animação em canvas (sem dependências); a tipagem fica na camada React (EfeitosNatal.tsx)
/**
 * Renas em galope, desenhadas proceduralmente (sem imagens):
 *  - tronco/cabeça/galhada pré-renderizados em um sprite (pelagem, manchas claras, luz de contorno lunar)
 *  - pernas animadas por cinemática inversa de 2 ossos (apoio no chão + balanço no ar)
 *  - poeira de neve nos cascos, vapor da respiração, sombra e perspectiva (mais baixo na tela = maior e mais rápido)
 */
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const GY = 49;               // altura do chão em coordenadas do corpo
const K = 3;                 // super-amostragem do sprite
const OX = 66, OY = 104, SW = 180, SH = 124; // origem/tamanho do sprite (unidades do corpo)

/* ---------- desenho do sprite ---------- */
function contorno(g) {
  g.beginPath(); g.moveTo(-44, -2);
  g.bezierCurveTo(-40, -14, -22, -17, -4, -15);
  g.bezierCurveTo(14, -14, 30, -17, 42, -19);
  g.bezierCurveTo(50, -25, 56, -34, 62, -40);
  g.bezierCurveTo(66, -45, 73, -43, 78, -39);
  g.bezierCurveTo(85, -35, 91, -31, 94, -27);
  g.bezierCurveTo(95, -23, 91, -21, 87, -21);
  g.bezierCurveTo(80, -21, 73, -25, 67, -28);
  g.bezierCurveTo(75, -20, 69, -3, 57, 5);
  g.bezierCurveTo(53, 11, 47, 16, 38, 17);
  g.bezierCurveTo(20, 19, -10, 17, -28, 12);
  g.bezierCurveTo(-40, 10, -46, 4, -44, -2);
  g.closePath();
}

function curva(g, pts, w0, w1) {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
    g.lineWidth = w0 + (w1 - w0) * (i / n);
    g.beginPath(); g.moveTo(p1[0], p1[1]);
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    g.stroke();
  }
}

function galhada(g, ox, oy, esc, cor) {
  g.save(); g.translate(ox, oy); g.scale(esc, esc); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = cor;
  curva(g, [[0, 0], [-5, -12], [-3, -26], [5, -38], [16, -46], [26, -48]], 5.6, 2.2); // haste principal
  curva(g, [[-5, -12], [3, -17], [11, -17], [15, -12]], 3.4, 1.4);                     // ponta frontal (brow)
  curva(g, [[-3, -26], [6, -30], [14, -29]], 3.2, 1.3);
  curva(g, [[-3, -26], [-11, -30], [-15, -38]], 3.2, 1.3);                             // pontas traseiras
  curva(g, [[5, -38], [-2, -44], [-5, -52]], 3.1, 1.3);
  curva(g, [[16, -46], [22, -54], [24, -58]], 2.5, 1.2);
  curva(g, [[26, -48], [33, -52], [37, -50]], 2.3, 1.1);
  g.restore();
}

const PALETAS = [
  { topo: '#3b3a43', meio: '#55504f', baixo: '#6f6a64', barriga: '#aeb4be', galhada: '#8d7e6b', galhadaLonge: '#615648' },
  { topo: '#4a4a52', meio: '#69645f', baixo: '#857f77', barriga: '#c2c8d1', galhada: '#9b8c78', galhadaLonge: '#6c6153' },
];

function criarSprite(pal) {
  const c = document.createElement('canvas'); c.width = SW * K; c.height = SH * K;
  const g = c.getContext('2d'); g.scale(K, K); g.translate(OX, OY);

  galhada(g, 60, -42, .74, pal.galhadaLonge); // galhada do lado distante
  const grad = g.createLinearGradient(0, -46, 0, 14);
  grad.addColorStop(0, pal.topo); grad.addColorStop(.45, pal.meio); grad.addColorStop(.78, pal.baixo); grad.addColorStop(1, pal.barriga);
  contorno(g); g.fillStyle = grad; g.fill();

  g.save(); contorno(g); g.clip();
  const mancha = (x, y, r, cor) => { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, cor); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); };
  mancha(58, -6, 26, 'rgba(222,229,240,.9)');   // juba do pescoço
  mancha(46, 8, 24, 'rgba(214,222,235,.55)');   // peito
  mancha(-44, -4, 12, 'rgba(236,241,248,.75)'); // garupa
  mancha(91, -25, 9, 'rgba(226,231,238,.55)');  // focinho
  g.lineCap = 'round';
  for (let i = 0; i < 260; i++) {                // textura de pelo
    const x = rand(-44, 90), y = rand(-44, 14), l = rand(2, 5), a = rand(-.5, .5) + (x > 40 ? -.9 : .15);
    g.strokeStyle = Math.random() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.10)'; g.lineWidth = .7;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.restore();

  mancha(-46, -7, 5, 'rgba(240,244,250,.95)'); // rabinho
  // orelha
  g.fillStyle = '#2d2c33'; g.beginPath(); g.moveTo(60, -41); g.quadraticCurveTo(53, -53, 63, -50); g.quadraticCurveTo(67, -47, 66, -42); g.closePath(); g.fill();
  g.fillStyle = 'rgba(214,170,160,.45)'; g.beginPath(); g.moveTo(60.5, -43); g.quadraticCurveTo(57, -49, 62, -48.5); g.closePath(); g.fill();
  galhada(g, 64, -43, .82, pal.galhada);          // galhada do lado próximo
  // olho com brilho + narina
  g.fillStyle = '#0c0c10'; g.beginPath(); g.ellipse(76, -35, 2.3, 1.7, .2, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(76.7, -35.7, .7, 0, TAU); g.fill();
  g.fillStyle = '#15151a'; g.beginPath(); g.ellipse(92, -25.5, 1.3, .9, .5, 0, TAU); g.fill();

  g.globalCompositeOperation = 'source-atop';    // tom de noite
  g.fillStyle = 'rgba(28,52,118,.30)'; g.fillRect(-OX, -OY, SW, SH);
  g.globalCompositeOperation = 'source-over';

  g.save(); contorno(g); g.clip();               // luz de contorno (lua) só no dorso
  const rim = g.createLinearGradient(0, -46, 0, 2);
  rim.addColorStop(0, 'rgba(175,212,255,.85)'); rim.addColorStop(1, 'rgba(175,212,255,0)');
  contorno(g); g.strokeStyle = rim; g.lineWidth = 2.4; g.stroke();
  g.restore();
  return c;
}

/* ---------- pernas ---------- */
function ik(hx, hy, fx, fy, U, L, lado) {
  const dx = fx - hx, dy = fy - hy; let d = Math.hypot(dx, dy);
  d = Math.min(U + L - .5, Math.max(Math.abs(U - L) + .5, d));
  const th = Math.atan2(dy, dx), al = Math.acos((U * U + d * d - L * L) / (2 * U * d)), ang = th - lado * al;
  return [hx + U * Math.cos(ang), hy + U * Math.sin(ang), hx + Math.cos(th) * d, hy + Math.sin(th) * d];
}
function osso(g, ax, ay, bx, by, wa, wb) {
  const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  g.beginPath();
  g.moveTo(ax + nx * wa / 2, ay + ny * wa / 2); g.lineTo(bx + nx * wb / 2, by + ny * wb / 2);
  g.lineTo(bx - nx * wb / 2, by - ny * wb / 2); g.lineTo(ax - nx * wa / 2, ay - ny * wa / 2); g.closePath(); g.fill();
  g.beginPath(); g.arc(bx, by, wb / 2, 0, TAU); g.fill();
}
const PERNAS = [ // u0 = defasagem da passada · lado: +1 joelho p/ frente (dianteira) · -1 jarrete p/ trás (traseira)
  { id: 'dl', longe: true, hx: 28, hy: 7, U: 22, L: 26, lado: 1, u0: .12, alc: 19, vies: 6, lev: 17, wa: 8 },
  { id: 'tl', longe: true, hx: -26, hy: 5, U: 24, L: 26, lado: -1, u0: .58, alc: 21, vies: -5, lev: 16, wa: 10 },
  { id: 'dp', longe: false, hx: 35, hy: 7, U: 22, L: 26, lado: 1, u0: 0, alc: 20, vies: 7, lev: 18, wa: 9 },
  { id: 'tp', longe: false, hx: -34, hy: 5, U: 24, L: 26, lado: -1, u0: .5, alc: 22, vies: -5, lev: 17, wa: 11.5 },
];
const COR = {
  perto: { sup: '#5a5b6b', inf: '#6c6f80', casco: '#14141a' },
  longe: { sup: '#3b3c4b', inf: '#4f5262', casco: '#0e0e13' },
};
const ST = .42; // fração do ciclo com o casco no chão
function posPe(u, p, gy) {
  if (u < ST) return [p.hx + p.vies + p.alc * (1 - 2 * (u / ST)), gy];
  const s = (u - ST) / (1 - ST), e = s * s * (3 - 2 * s);
  return [p.hx + p.vies + p.alc * (-1 + 2 * e), gy - p.lev * Math.sin(Math.PI * s)];
}

/* ---------- manada ---------- */
export class Renas {
  constructor(opts = {}) {
    this.o = { escMax: Infinity, alfaMax: 1, intervalo: [8, 20], faixa: [.4, .95], primeira: 2.5, ...opts };
    this.sprites = PALETAS.map(criarSprite); this.animais = []; this.part = []; this.w = 0; this.h = 0; this.prox = this.o.primeira;
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
    const rg = g.createRadialGradient(16, 16, 0, 16, 16, 16); rg.addColorStop(0, 'rgba(255,255,255,.9)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 32, 32);
    this.pufe = c; this.sombra = .45;
  }
  ajustar(w, h) { this.w = w; this.h = h; }
  _gerar() {
    const { w, h } = this, dir = Math.random() < .5 ? 1 : -1;
    const yb = h * rand(...this.o.faixa), prof = Math.min(1, Math.max(0, (yb / h - .3) / .65));
    const esc = Math.min((h / 900) * (.55 + .8 * prof), (h / 900) * this.o.escMax), vel = (170 + 190 * prof) * Math.min(1.4, Math.max(.6, w / 1920)) * rand(.92, 1.08);
    const r = Math.random(), n = r < .45 ? 1 : r < .75 ? 2 : 3, pal = Math.random() < .5 ? 0 : 1;
    for (let i = 0; i < n; i++) {
      const s = esc * (i ? rand(.92, 1.05) : 1), gap = i * rand(125, 175) * esc;
      this.animais.push({
        dir, s, vel, x: dir > 0 ? -170 * s - gap : w + 170 * s + gap, y: yb + (i ? rand(-.012, .012) * h : 0), alfa: (.74 + .26 * prof) * this.o.alfaMax,
        fase: rand(0, 1), pal, respira: rand(0, .3), up: PERNAS.map(() => 0),
      });
    }
  }
  atualizar(dt, t, intens = 1) {
    this.prox -= dt;
    if (this.prox <= 0) { if (intens >= .6 && this.animais.length < 5) this._gerar(); this.prox = rand(...this.o.intervalo) / Math.max(.6, intens); }
    for (const a of this.animais) {
      a.x += a.dir * a.vel * dt;
      a.fase = (a.fase + (a.vel / (95 * a.s)) * dt) % 1;       // ciclo de passada ligado à velocidade
      a.bob = -2.6 * (.5 + .5 * Math.sin(a.fase * TAU + .8));
      const gy = GY - a.bob;
      a.pes = PERNAS.map((p, i) => {
        const u = (a.fase + p.u0) % 1;
        if (u < a.up[i]) this._poeira(a, p, posPe(0, p, gy));    // casco tocou o chão
        a.up[i] = u; return u;
      });
      a.respira -= dt;
      if (a.respira <= 0) { a.respira = rand(.22, .34); this._vapor(a); }
    }
    this.animais = this.animais.filter((a) => (a.dir > 0 ? a.x < this.w + 200 * a.s : a.x > -200 * a.s));
    for (const p of this.part) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= (1 - 1.2 * dt); p.r += p.vr * dt; }
    this.part = this.part.filter((p) => p.t < p.vida);
  }
  _mundo(a, x, y) { return [a.x + a.dir * a.s * x, a.y + a.s * (y - GY + (a.bob || 0))]; }
  _vapor(a) {
    const [x, y] = this._mundo(a, 95, -24);
    this.part.push({ x, y, vx: a.dir * 14 * a.s, vy: -9 * a.s, g: 0, t: 0, vida: rand(.8, 1.1), r: 2 * a.s, vr: 9 * a.s, a: .34 * a.alfa });
  }
  _poeira(a, p, pe) {
    const [x, y] = this._mundo(a, pe[0], pe[1] + (a.bob || 0));
    for (let i = 0; i < 3; i++) this.part.push({ x, y, vx: -a.dir * rand(25, 85) * a.s, vy: -rand(35, 95) * a.s, g: 170 * a.s, t: 0, vida: rand(.4, .75), r: rand(1.4, 2.4) * a.s, vr: 2 * a.s, a: .55 * a.alfa });
  }
  _perna(g, a, p, i, cor) {
    const gy = GY - a.bob, [fx, fy] = posPe(a.pes[i], p, gy);
    const [kx, ky, px, py] = ik(p.hx, p.hy + a.bob * 0, fx, fy, p.U, p.L, p.lado);
    g.fillStyle = cor.sup; g.beginPath(); g.arc(p.hx, p.hy, p.wa * .62, 0, TAU); g.fill(); osso(g, p.hx, p.hy, kx, ky, p.wa, 5);
    g.fillStyle = cor.inf; osso(g, kx, ky, px, py, 5, 3.4);
    const dx = px - kx, dy = py - ky, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, ny = ux;
    g.fillStyle = cor.casco; g.beginPath();
    g.moveTo(px + nx * 2, py + ny * 2); g.lineTo(px + ux * 4.2 + nx * 1.4, py + uy * 4.2 + ny * 1.4);
    g.lineTo(px + ux * 4.2 - nx * 1.4, py + uy * 4.2 - ny * 1.4); g.lineTo(px - nx * 2, py - ny * 2); g.closePath(); g.fill();
  }
  desenhar(ctx) {
    const ordenados = [...this.animais].sort((a, b) => a.y - b.y);
    for (const a of ordenados) {
      ctx.save(); ctx.globalAlpha = a.alfa;
      ctx.translate(a.x, a.y - GY * a.s); ctx.scale(a.dir * a.s, a.s);
      ctx.save(); ctx.translate(0, GY + 1); ctx.scale(1, .1);          // sombra suave no chão
      const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, 70); sg.addColorStop(0, `rgba(0,0,12,${this.sombra})`); sg.addColorStop(1, 'rgba(0,0,12,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, 70, 0, TAU); ctx.fill(); ctx.restore();
      PERNAS.forEach((p, i) => p.longe && this._perna(ctx, a, p, i, COR.longe));
      ctx.drawImage(this.sprites[a.pal], -OX, a.bob - OY, SW, SH);
      PERNAS.forEach((p, i) => !p.longe && this._perna(ctx, a, p, i, COR.perto));
      ctx.restore();
    }
    for (const p of this.part) {
      const k = p.t / p.vida; ctx.globalAlpha = p.a * (1 - k) * (1 - k);
      ctx.drawImage(this.pufe, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    ctx.globalAlpha = 1;
  }
}
