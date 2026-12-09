import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Snowflake } from 'lucide-react';
import { Neve } from './neve';
import { Renas } from './rena';
import { Ceu } from './estrelas';
import './natal.css';

/* ===================== liga/desliga ===================== */
const KEY = 'hrpi_natal';
type Pref = 'on' | 'off' | null;
const listeners = new Set<() => void>();
const lerPref = (): Pref => { try { const v = localStorage.getItem(KEY); return v === 'on' || v === 'off' ? v : null; } catch { return null; } };
let pref: Pref = lerPref();

/** Temporada automática: 1º de dezembro a 6 de janeiro. */
export const emTemporada = (d = new Date()): boolean => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);

function forcaUrl(): boolean | null {
  try { const v = new URLSearchParams(window.location.search).get('fx'); return v === 'on' ? true : v === 'off' ? false : null; } catch { return null; }
}
const assinar = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
// Outras abas do mesmo navegador (ex.: painel da TV aberto em nova aba) recebem a mudança na hora.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== null && e.key !== KEY) return;
    pref = lerPref(); listeners.forEach((l) => l());
  });
}

/** Prioridade: ?fx=on|off na URL → botão (salvo no aparelho) → temporada automática. Compartilhado entre todas as telas. */
export function useNatal(): { ativo: boolean; alternar: () => void } {
  const p = useSyncExternalStore(assinar, () => pref, () => null as Pref);
  const forca = forcaUrl();
  const ativo = forca ?? (p === 'on' ? true : p === 'off' ? false : emTemporada());
  const alternar = () => {
    pref = ativo ? 'off' : 'on';
    try { localStorage.setItem(KEY, pref); } catch { /* segue só em memória */ }
    listeners.forEach((l) => l());
  };
  return { ativo, alternar };
}

export function NatalToggle({ className = 'btn-secondary btn-sm' }: { className?: string }) {
  const { ativo, alternar } = useNatal();
  return (
    <button type="button" onClick={alternar} className={className} aria-pressed={ativo} aria-label="Efeitos de Natal" title={ativo ? 'Desligar efeitos de Natal' : 'Ligar efeitos de Natal'}>
      <Snowflake size={16} className={ativo ? 'text-sky-500' : ''} />
    </button>
  );
}

/* ===================== laço de animação ===================== */
interface Cena { ajustar(w: number, h: number): void; quadro(dt: number, t: number): void; degradar?(): boolean }
type Montar = (ctx: CanvasRenderingContext2D) => Cena;

/** DPR limitado; mede a janela (ou o elemento pai); pausa em aba oculta; reduz qualidade se a TV engasgar. */
function useCanvas(montar: Montar, pai = false) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return undefined;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5), w = 0, h = 0, raf = 0, ultimo = performance.now(), t = 0, acum = 0, quadros = 0, rt = 0;
    const cena = montar(ctx);
    const ajustar = () => {
      if (pai && cv.parentElement) { const r = cv.parentElement.getBoundingClientRect(); w = Math.max(1, Math.round(r.width)); h = Math.max(1, Math.round(r.height)); }
      else { w = window.innerWidth; h = window.innerHeight; }
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); cena.ajustar(w, h);
    };
    const quadro = (agora: number) => {
      raf = requestAnimationFrame(quadro);
      const dt = Math.min(0.05, (agora - ultimo) / 1000); ultimo = agora; t += dt;
      acum += dt; quadros++;
      if (acum >= 3) { // aparelho fraco? reduz densidade e resolução em vez de travar
        if (quadros / acum < 26 && cena.degradar?.() && dpr > 1) { dpr = 1; ajustar(); }
        acum = 0; quadros = 0;
      }
      cena.quadro(dt, t);
    };
    const redim = () => { window.clearTimeout(rt); rt = window.setTimeout(ajustar, 150); };
    ajustar(); raf = requestAnimationFrame(quadro); window.addEventListener('resize', redim);
    const ro = pai && 'ResizeObserver' in window && cv.parentElement ? new ResizeObserver(redim) : null; if (ro && cv.parentElement) ro.observe(cv.parentElement);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(rt); ro?.disconnect(); window.removeEventListener('resize', redim); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return ref;
}

const media = (q: string) => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches;
const semMovimento = () => media('(prefers-reduced-motion: reduce)');
const celular = () => media('(max-width: 760px)');
const tomDe = (tema: 'light' | 'dark') => (tema === 'dark' ? 'escuro' : 'claro');

/* ===================== camadas ===================== */
/** Painéis clínicos (TV e sala de espera): neve fina e renas raras e translúcidas. Sem flocos grandes desfocados sobre os dados. */
function Painel({ intensidade }: { intensidade: number }) {
  const alvo = useRef(intensidade); alvo.current = intensidade;
  const ref = useCanvas((ctx) => {
    const reduzido = semMovimento();
    const neve = new Neve('escuro', { soFundo: true, base: 55 });
    const renas = new Renas({ escMax: .8, alfaMax: .55, intervalo: [28, 55], primeira: 12 });
    let suave = 1, qual = 1, dim = [0, 0];
    return {
      ajustar: (w, h) => { dim = [w, h]; neve.ajustar(w, h, reduzido); renas.ajustar(w, h); },
      degradar: () => { if (qual <= .4) return false; qual *= .72; neve.definirQualidade(qual); return true; },
      quadro: (dt, t) => {
        ctx.clearRect(0, 0, dim[0], dim[1]);
        suave += (alvo.current - suave) * Math.min(1, dt * .8);
        neve.atualizar(dt, t); neve.desenhar(ctx, 'fundo', .35 + .5 * suave);
        if (!reduzido) { renas.atualizar(dt, t, suave); renas.desenhar(ctx); }
      },
    };
  });
  return <canvas ref={ref} className="natal-fx natal-painel" aria-hidden="true" />;
}

/** Login: cena completa dentro do elemento pai — estrelas + neve em 3 profundidades + renas entre elas. */
function CenaHero() {
  const ref = useCanvas((ctx) => {
    const reduzido = semMovimento();
    const ceu = new Ceu(), neve = new Neve('escuro'), renas = new Renas({ faixa: [.52, .68], intervalo: [9, 22], primeira: 3 });
    let qual = 1, dim = [0, 0];
    return {
      ajustar: (w, h) => { dim = [w, h]; ceu.ajustar(w, h); neve.ajustar(w, h, reduzido); renas.ajustar(w, h); },
      degradar: () => { if (qual <= .4) return false; qual *= .72; neve.definirQualidade(qual); return true; },
      quadro: (dt, t) => {
        ctx.clearRect(0, 0, dim[0], dim[1]);
        ceu.atualizar(dt); ceu.desenhar(ctx, t);
        neve.atualizar(dt, t); neve.desenhar(ctx, 'fundo');
        if (!reduzido) { renas.atualizar(dt, t, 1); renas.desenhar(ctx); }
        neve.desenhar(ctx, 'frente');
      },
    };
  }, true);
  return <canvas ref={ref} className="natal-fx natal-hero-cv" aria-hidden="true" />;
}

/** Telas de trabalho: só neve bem fina e rala por cima (cor acompanha o tema). */
function NeveApp({ tema }: { tema: 'light' | 'dark' }) {
  const temaAtual = useRef(tema); temaAtual.current = tema;
  const ref = useCanvas((ctx) => {
    const neve = new Neve(tomDe(temaAtual.current), { soFundo: true, base: 28 });
    let tom = temaAtual.current, qual = 1, dim = [0, 0];
    return {
      ajustar: (w, h) => { dim = [w, h]; neve.ajustar(w, h, semMovimento() || celular()); },
      degradar: () => { if (qual <= .4) return false; qual *= .72; neve.definirQualidade(qual); return true; },
      quadro: (dt, t) => {
        if (temaAtual.current !== tom) { tom = temaAtual.current; neve.definirTom(tomDe(tom)); }
        ctx.clearRect(0, 0, dim[0], dim[1]); neve.atualizar(dt, t); neve.desenhar(ctx, 'fundo', .8);
      },
    };
  });
  return <canvas ref={ref} className="natal-fx natal-neve-app" aria-hidden="true" />;
}

const CORES = ['#ff5a5f', '#ffd166', '#4fd1c5', '#7ee081', '#b794f6', '#6ea8ff'];
/** Fio de pisca-pisca (SVG). `compacto` = fio fino para cabeçalhos de painel; `absoluto` = dentro de um elemento pai. */
function Pisca({ compacto = false, absoluto = false }: { compacto?: boolean; absoluto?: boolean }) {
  const [larg, setLarg] = useState(() => window.innerWidth);
  useEffect(() => {
    let t = 0; const f = () => { window.clearTimeout(t); t = window.setTimeout(() => setLarg(window.innerWidth), 150); };
    window.addEventListener('resize', f); return () => { window.clearTimeout(t); window.removeEventListener('resize', f); };
  }, []);
  const k = compacto ? .55 : 1;
  const { fios, lampadas } = useMemo(() => {
    const L = larg / k, seg = Math.max(4, Math.round(L / 170)), sw = L / seg;
    const fios: string[] = [], lampadas: { x: number; y: number; cor: string; g: number }[] = []; let n = 0;
    for (let i = 0; i < seg; i++) {
      const x0 = i * sw, x1 = x0 + sw, xm = (x0 + x1) / 2;
      fios.push(`M${x0},3 Q${xm},21 ${x1},3`);
      for (let j = 1; j <= 5; j++) {
        const u = j / 6, a = (1 - u) ** 2, b = 2 * (1 - u) * u, c = u * u;
        lampadas.push({ x: a * x0 + b * xm + c * x1, y: a * 3 + b * 21 + c * 3, cor: CORES[n % CORES.length], g: n % 6 }); n++;
      }
    }
    return { fios, lampadas };
  }, [larg, k]);
  return (
    <svg className={`natal-fx natal-pisca${absoluto ? ' natal-abs' : ''}`} width={larg} height={34 * k} viewBox={`0 0 ${larg} ${34 * k}`} aria-hidden="true">
      <defs>{CORES.map((c, i) => (
        <radialGradient id={`nc-h${i}`} key={c}><stop offset="0" stopColor={c} stopOpacity=".75" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>))}
      </defs>
      <g transform={`scale(${k})`}>
        {fios.map((d, i) => <path key={i} d={d} fill="none" stroke="#0b1b33" strokeWidth="1.6" />)}
        {[0, 1, 2, 3, 4, 5].map((g) => (
          <g key={g} className={`nc-l p${g % 3}`} style={{ animationDelay: `${(g >> 1) * 0.8}s` }}>
            {lampadas.filter((l) => l.g === g).map((l, i) => (
              <g key={i}>
                <circle cx={l.x} cy={l.y + 7} r="11" fill={`url(#nc-h${CORES.indexOf(l.cor)})`} />
                <rect x={l.x - 1.2} y={l.y} width="2.4" height="3" fill="#0b1b33" />
                <ellipse cx={l.x} cy={l.y + 7} rx="2.8" ry="4.2" fill={l.cor} />
                <ellipse cx={l.x - 0.8} cy={l.y + 5.6} rx="0.8" ry="1.3" fill="#fff" opacity=".7" />
              </g>))}
          </g>))}
      </g>
    </svg>
  );
}

function Aurora() { return <div className="natal-fx natal-aurora" aria-hidden="true"><i /><i /></div>; }

export type CamadaNatal = 'painel' | 'pisca' | 'pisca-compacto' | 'hero' | 'neve-app';
interface Props { camada: CamadaNatal; intensidade?: number; tema?: 'light' | 'dark' }

/**
 * Painéis TV/espera (KioskLayout):  'pisca-compacto' + 'painel'
 * Login (AuthShell, dentro do lado da imagem): 'hero' (aurora + pisca + canvas)
 * Telas de trabalho (AppLayout): 'pisca-compacto' + 'neve-app'
 */
export default function EfeitosNatal({ camada, intensidade = 1, tema = 'light' }: Props) {
  switch (camada) {
    case 'painel': return <Painel intensidade={intensidade} />;
    case 'pisca': return <Pisca />;
    case 'pisca-compacto': return <Pisca compacto />;
    case 'hero': return <><Aurora /><CenaHero /><Pisca absoluto /></>;
    case 'neve-app': return <NeveApp tema={tema} />;
    default: return null;
  }
}
