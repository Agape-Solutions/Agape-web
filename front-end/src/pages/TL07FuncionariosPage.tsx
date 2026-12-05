/** TL07: listagem de funcionários (Supervisor). */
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
import type { FuncionarioRecord } from '../types/domain';
import { TL08CadastroFuncionarioModal } from './TL08CadastroFuncionarioModal';
import './pages.css';

const situacao = (ativo: boolean) => <Badge tone={ativo ? 'success' : 'neutral'}>{ativo ? 'Ativo' : 'Inativo'}</Badge>;
const cargo = (v: string) => (v === 'SUPERVISOR' ? 'Supervisor' : 'Fisioterapeuta');

const COLUMNS: DataTableColumn<FuncionarioRecord>[] = [
  { key: 'nome', header: 'Nome', sortValue: (r) => r.nome, render: (r) => r.nome },
  { key: 'email', header: 'E-mail', sortValue: (r) => r.email, render: (r) => r.email },
  { key: 'cargo', header: 'Cargo', sortValue: (r) => r.cargo, render: (r) => cargo(r.cargo) },
  { key: 'telefone', header: 'Telefone', sortValue: (r) => r.telefone, render: (r) => r.telefone },
  { key: 'ativo', header: 'Ativo', sortValue: (r) => Number(r.ativo), render: (r) => situacao(r.ativo) },
];

export function TL07FuncionariosPage() {
  const { funcionarios } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('ALL');
  const [extra, setExtra] = useState('ALL');
  const [editId, setEditId] = useState<string | null>(null);
  const creating = pathname === '/funcionarios/cadastro';

  const termo = busca.trim().toLowerCase();
  const rows = funcionarios.filter(
    (r) =>
      (!termo || `${r.nome} ${r.email} ${r.crefito}`.toLowerCase().includes(termo)) &&
      (status === 'ALL' || r.ativo === (status === 'SIM')) &&
      (extra === 'ALL' || r.cargo === extra)
  );

  const close = () => {
    setEditId(null);
    if (creating) navigate('/funcionarios', { replace: true });
  };

  return (
    <AppShell>
      <div className="pg">
        <div className="pg-head">
          <h1>Funcionários</h1>
          <Button onClick={() => navigate('/funcionarios/cadastro')}>NOVO REGISTRO +</Button>
        </div>
        <fieldset className="pg-grid" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend><strong>Filtros</strong></legend>
          <Input label="Buscar" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <Select label="Situação" value={status} onChange={(e) => setStatus(e.target.value)} options={[{ value: 'ALL', label: 'Todas' }, { value: 'SIM', label: 'Ativos' }, { value: 'NAO', label: 'Inativos' }]} />
          <Select label="Cargo" value={extra} onChange={(e) => setExtra(e.target.value)} options={[{ value: 'ALL', label: 'Todos' }, ...[{ value: 'FISIOTERAPEUTA', label: 'Fisioterapeuta' }, { value: 'SUPERVISOR', label: 'Supervisor' }]]} />
        </fieldset>
        <DataTable
          caption="Funcionários"
          columns={COLUMNS}
          data={rows}
          getRowKey={(r) => r.id}
          onRowClick={(r) => setEditId(r.id)}
          emptyTitle="Nenhum funcionário encontrado"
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
        {(creating || editId) && <TL08CadastroFuncionarioModal initialId={editId ?? undefined} onClose={close} />}
      </div>
    </AppShell>
  );
}
