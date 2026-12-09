import { Outlet } from 'react-router-dom';
import { useMirrorSync } from '@/hooks/useMirrorSync';
import EfeitosNatal, { useNatal } from '@/components/natal/EfeitosNatal';

/** Layout de painéis (TV/sala de espera): tela cheia, sem menu. Se a aba foi aberta por um usuário da equipe, mantém os espelhos em dia. */
export default function KioskLayout() {
  useMirrorSync();
  const natal = useNatal();
  return (
    <div className="min-h-screen bg-surface">
      <Outlet />
      {natal.ativo && <><EfeitosNatal camada="pisca-compacto" /><EfeitosNatal camada="painel" /></>}
    </div>
  );
}
