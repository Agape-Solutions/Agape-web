/** TL05: listagem de hospitais (Supervisor). */
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn } from '../components/ui/DataTable';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { useApp } from '../contexts/AppContext';
import type { HospitalRecord } from '../types/domain';
import { TL06CadastroHospitalModal } from './TL06CadastroHospitalModal';
import './pages.css';

const situacao = (ativo: boolean) => <Badge tone={ativo ? 'success' : 'neutral'}>{ativo ? 'Ativo' : 'Inativo'}</Badge>;

const COLUMNS: DataTableColumn<HospitalRecord>[] = [
  { key: 'nome', header: 'Nome do Hospital', sortValue: (r) => r.nome, render: (r) => r.nome },
  { key: 'cnpj', header: 'CNPJ', sortValue: (r) => r.cnpj, render: (r) => r.cnpj },
  { key: 'cidade', header: 'Cidade', sortValue: (r) => r.cidade, render: (r) => r.cidade },
  { key: 'telefone', header: 'Telefone', sortValue: (r) => r.telefone, render: (r) => r.telefone },
  { key: 'email', header: 'E-mail', sortValue: (r) => r.email, render: (r) => r.email },
  { key: 'ativo', header: 'Ativo', sortValue: (r) => Number(r.ativo), render: (r) => situacao(r.ativo) },
];

export function TL05HospitaisPage() {
  const { hospitais } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('ALL');
  const [extra, setExtra] = useState('ALL');
  const [editId, setEditId] = useState<string | null>(null);
  const creating = pathname === '/hospitais/cadastro';

  const termo = busca.trim().toLowerCase();
  const rows = hospitais.filter(
    (r) =>
      (!termo || `${r.nome} ${r.cnpj} ${r.cidade} ${r.email}`.toLowerCase().includes(termo)) &&
      (status === 'ALL' || r.ativo === (status === 'SIM')) &&
      (extra === 'ALL' || r.cidade === extra)
  );

  const close = () => {
    setEditId(null);
    if (creating) navigate('/hospitais', { replace: true });
  };

  return (
    <AppShell>
      <div className="pg">
        <div className="pg-head">
          <h1>Hospitais</h1>
          <Button onClick={() => navigate('/hospitais/cadastro')}>NOVO REGISTRO +</Button>
        </div>
        <fieldset className="pg-grid" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend><strong>Filtros</strong></legend>
          <Input label="Buscar" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <Select label="Situação" value={status} onChange={(e) => setStatus(e.target.value)} options={[{ value: 'ALL', label: 'Todas' }, { value: 'SIM', label: 'Ativos' }, { value: 'NAO', label: 'Inativos' }]} />
          <Select label="Cidade" value={extra} onChange={(e) => setExtra(e.target.value)} options={[{ value: 'ALL', label: 'Todos' }, ...[...new Set(hospitais.map((h) => h.cidade))].map((c) => ({ value: c, label: c }))]} />
        </fieldset>
        <DataTable
          caption="Hospitais"
          columns={COLUMNS}
          data={rows}
          getRowKey={(r) => r.id}
          onRowClick={(r) => setEditId(r.id)}
          emptyTitle="Nenhum hospital encontrado"
          emptyDescription="Ajuste os filtros ou crie um novo registro."
          renderMobileCard={(r) => (
            <dl className="pg-dl">
              {COLUMNS.map((c) => (
                <div key={c.key} style={{ display: 'contents' }}>
                  <dt>{c.header}</dt>
                  <dd>{c.render(r)}</dd>
                </div>
              ))}
            </dl>
          )}
        />
        {(creating || editId) && <TL06CadastroHospitalModal initialId={editId ?? undefined} onClose={close} />}
      </div>
    </AppShell>
  );
}
