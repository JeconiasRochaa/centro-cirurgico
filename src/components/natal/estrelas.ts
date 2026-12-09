// @ts-nocheck — motor de animação em canvas (sem dependências); a tipagem fica na camada React (EfeitosNatal.tsx)
/** Céu: estrelas que cintilam + estrela cadente ocasional (canvas de fundo, atrás dos cartões). */
const rand = (a, b) => a + Math.random() * (b - a);

export class Ceu {
  constructor() { this.estrelas = []; this.cadente = null; this.prox = rand(8, 16); this.w = 0; this.h = 0; }
  ajustar(w, h) {
    this.w = w; this.h = h;
    const n = Math.round((w * h) / 1e6 * 38);
    this.estrelas = Array.from({ length: n }, () => ({ x: rand(0, w), y: rand(0, h * .6) ** 1 * 1, r: rand(.4, 1.3), a: rand(.25, .8), f: rand(.6, 2.2), p: rand(0, 6.28) }));
  }
  atualizar(dt) {
    this.prox -= dt;
    if (this.prox <= 0 && !this.cadente) {
      const dir = Math.random() < .5 ? 1 : -1;
      this.cadente = { x: dir > 0 ? rand(0, this.w * .5) : rand(this.w * .5, this.w), y: rand(0, this.h * .25), vx: dir * rand(520, 760), vy: rand(150, 260), vida: 0, max: rand(.9, 1.4) };
      this.prox = rand(18, 40);
    }
    const s = this.cadente;
    if (s) { s.x += s.vx * dt; s.y += s.vy * dt; s.vida += dt; if (s.vida > s.max) this.cadente = null; }
  }
  desenhar(ctx, t) {
    ctx.fillStyle = '#dbe8ff';
    for (const e of this.estrelas) {
      ctx.globalAlpha = e.a * (.55 + .45 * Math.sin(t * e.f + e.p));
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 6.2832); ctx.fill();
    }
    const s = this.cadente;
    if (s) {
      const k = s.vida / s.max, alfa = Math.sin(Math.PI * k);
      const len = 140, n = Math.hypot(s.vx, s.vy), tx = s.x - (s.vx / n) * len, ty = s.y - (s.vy / n) * len;
      const g = ctx.createLinearGradient(s.x, s.y, tx, ty);
      g.addColorStop(0, `rgba(255,255,255,${.9 * alfa})`); g.addColorStop(1, 'rgba(180,210,255,0)');
      ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(tx, ty); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
