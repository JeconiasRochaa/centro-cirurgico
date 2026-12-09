// @ts-nocheck — motor de animação em canvas (sem dependências); a tipagem fica na camada React (EfeitosNatal.tsx)
/** Neve em 3 camadas de profundidade (parallax), com vento suave e rajadas. Sprites pré-renderizados = leve para TV box. */
const rand = (a, b) => a + Math.random() * (b - a);

function sprite(tam, suave, claro = false) {
  const c = document.createElement('canvas'); c.width = c.height = tam;
  const g = c.getContext('2d'); const r = tam / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  if (claro) { grad.addColorStop(0, 'rgba(120,165,230,1)'); grad.addColorStop(.4, 'rgba(120,165,230,.85)'); grad.addColorStop(1, 'rgba(120,165,230,0)'); }
  else if (suave) { grad.addColorStop(0, 'rgba(255,255,255,.55)'); grad.addColorStop(.55, 'rgba(235,245,255,.28)'); grad.addColorStop(1, 'rgba(235,245,255,0)'); }
  else { grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(.38, 'rgba(255,255,255,.85)'); grad.addColorStop(1, 'rgba(255,255,255,0)'); }
  g.fillStyle = grad; g.fillRect(0, 0, tam, tam);
  return c;
}

// peso = fatia do total de flocos · r = raio · v = queda px/s · a = opacidade · bal = balanço lateral px/s · prof = quanto o vento afeta
const CAMADAS = [
  { peso: .48, r: [.7, 1.4], v: [22, 42], a: [.35, .65], bal: [4, 10], prof: .35, suave: false, frente: false },
  { peso: .36, r: [1.4, 2.6], v: [48, 85], a: [.5, .85], bal: [8, 18], prof: .7, suave: false, frente: false },
  { peso: .16, r: [3.5, 7], v: [115, 175], a: [.25, .5], bal: [14, 30], prof: 1.1, suave: true, frente: true },
];

export class Neve {
  constructor(tom = 'escuro', opts = {}) { this.soFundo = !!opts.soFundo; this.baseOpt = opts.base; this.definirTom(tom); this.flocos = []; this.w = 0; this.h = 0; this.qual = 1; this.base = 150; this.vento = 0; }
  definirTom(tom) { const claro = tom === 'claro'; this.nitido = sprite(32, false, claro); this.suave = sprite(48, true, claro); }
  ajustar(w, h, reduzido = false) {
    this.w = w; this.h = h; this.base = reduzido ? Math.min(40, this.baseOpt ?? 40) : (this.baseOpt ?? (this.soFundo ? 75 : 150)); this._recriar();
  }
  definirQualidade(q) { this.qual = q; this._recriar(); }
  _recriar() {
    const total = Math.max(40, Math.min(420, (this.w * this.h) / 1e6 * this.base * this.qual));
    this.flocos = [];
    CAMADAS.forEach((c, ci) => {
      if (c.frente && this.soFundo) return; // sem flocos grandes desfocados sobre o conteúdo
      const n = Math.round(total * c.peso);
      for (let i = 0; i < n; i++) this.flocos.push({
        ci, x: rand(0, this.w), y: rand(0, this.h), r: rand(...c.r), v: rand(...c.v), a: rand(...c.a),
        bal: rand(...c.bal), f: rand(.5, 1.6), fase: rand(0, 6.28),
      });
    });
  }
  atualizar(dt, t) {
    // vento: ondulação lenta + rajada ocasional (sempre pequeno — neve calma)
    const raj = Math.max(0, Math.sin(t * .05)) ** 3;
    this.vento = 12 * Math.sin(t * .11) + 8 * Math.sin(t * .37 + 1.3) + 22 * raj;
    const { w, h } = this;
    for (const f of this.flocos) {
      const c = CAMADAS[f.ci];
      f.y += f.v * dt;
      f.x += (this.vento * c.prof + Math.cos(t * f.f + f.fase) * f.bal) * dt;
      if (f.y > h + 12) { f.y = -12; f.x = rand(0, w); }
      if (f.x > w + 20) f.x = -20; else if (f.x < -20) f.x = w + 20;
    }
  }
  /** camada 'fundo' = flocos distantes (atrás das renas) · 'frente' = flocos grandes e desfocados (na frente) */
  desenhar(ctx, camada, mult = 1) {
    const frente = camada === 'frente';
    for (const f of this.flocos) {
      if (CAMADAS[f.ci].frente !== frente) continue;
      const d = f.r * 3;
      ctx.globalAlpha = f.a * mult;
      ctx.drawImage(frente ? this.suave : this.nitido, f.x - d, f.y - d, d * 2, d * 2);
    }
    ctx.globalAlpha = 1;
  }
}
