/** TL08: cadastro de funcionário (integrado com a API). */
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Checkbox } from '../components/ui/Checkbox';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Select } from '../components/ui/Select';
import { useApp } from '../contexts/AppContext';
import { useToast } from '../contexts/ToastContext';
import type { CrudOperationType, FuncionarioRecord, UserRole } from '../types/domain';
import { formatPhoneBr, isValidEmail } from '../utils/clinicalCalculations';
import './pages.css';

const pick = (f?: FuncionarioRecord) => ({
  nome: f?.nome ?? '',
  email: f?.email ?? '',
  crefito: f?.crefito ?? '',
  telefone: f?.telefone ?? '',
  cargo: (f?.cargo ?? 'FISIOTERAPEUTA') as UserRole,
  hospitalId: f?.hospitalId ?? '',
  ativo: f?.ativo ?? true,
  senha: '',
});

/** Montar somente quando aberto: o estado inicial vem de initialId. */
export function TL08CadastroFuncionarioModal({ initialId, onClose }: { initialId?: string; onClose: () => void }) {
  const { user, hospitais, funcionarios, saveFuncionario, removeFuncionario } = useApp();
  const { notify } = useToast();
  const [op, setOp] = useState<CrudOperationType>(initialId ? 'Atualizar' : 'Cadastrar');
  const [id, setId] = useState(initialId ?? '');
  const [form, setForm] = useState(() => pick(funcionarios.find((f) => f.id === initialId)));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const locked = op === 'Excluir';

  const reset = (nextOp: CrudOperationType, nextId: string) => {
    setOp(nextOp);
    setId(nextId);
    setForm(pick(funcionarios.find((f) => f.id === nextId)));
    setErrors({});
    setFormError('');
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (op !== 'Cadastrar' && !id) next.id = 'Selecione o funcionário.';
    if (!locked) {
      const email = form.email.trim().toLowerCase();
      if (!form.nome.trim()) next.nome = 'Informe o nome.';
      if (!isValidEmail(form.email)) next.email = 'Informe um e-mail válido.';
      else if (funcionarios.some((f) => f.id !== (op === 'Atualizar' ? id : '') && f.email.toLowerCase() === email))
        next.email = 'Já existe um funcionário com este e-mail.';
      if (!form.crefito.trim()) next.crefito = 'Informe o CREFITO.';
      if (![10, 11].includes(form.telefone.replace(/\D/g, '').length)) next.telefone = 'Informe DDD e número.';
      if (!form.hospitalId) next.hospitalId = 'Selecione o hospital.';
      if ((op === 'Cadastrar' || form.senha) && form.senha.length < 8) next.senha = 'Use pelo menos 8 caracteres.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;
    if (id === user?.id && (locked || !form.ativo || form.cargo !== 'SUPERVISOR')) {
      setFormError('Você não pode excluir, inativar ou rebaixar o próprio acesso.');
      return;
    }
    setLoading(true);
    await new Promise((resolve) => window.setTimeout(resolve, 400));
    try {
      if (locked) await removeFuncionario(id);
      else {
        const { senha, ...data } = form;
        await saveFuncionario(senha ? { ...data, senha } : data, op === 'Atualizar' ? id : undefined);
      }
      notify({ tone: 'success', title: `${op}: funcionário salvo com sucesso` });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Não foi possível salvar. Tente novamente.');
      setLoading(false);
    }
  };

  const field = (key: 'nome' | 'email' | 'crefito' | 'telefone' | 'senha', label: string, type = 'text', mask?: (v: string) => string) => (
    <Input
      label={label}
      type={type}
      required={key !== 'senha' || op === 'Cadastrar'}
      autoComplete={key === 'senha' ? 'new-password' : 'off'}
      hint={key === 'senha' && op === 'Atualizar' ? 'Deixe em branco para manter a atual.' : undefined}
      value={form[key]}
      error={errors[key]}
      disabled={locked}
      onChange={(e) => setForm((f) => ({ ...f, [key]: mask ? mask(e.target.value) : e.target.value }))}
    />
  );

  return (
    <Modal open onClose={onClose} title="CADASTRAR" subtitle="Cadastro de Funcionário" size="lg">
      <form className="pg-form" onSubmit={submit} noValidate>
        {formError && <Alert variant="error">{formError}</Alert>}
        <div className="pg-grid">
          <Select
            label="Tipo"
            value={op}
            onChange={(e) => reset(e.target.value as CrudOperationType, e.target.value === 'Cadastrar' ? '' : id)}
            options={['Cadastrar', 'Atualizar', 'Excluir'].map((v) => ({ value: v, label: v }))}
          />
          {op !== 'Cadastrar' && (
            <Select
              label="Registro"
              required
              placeholder="Selecione"
              value={id}
              error={errors.id}
              onChange={(e) => reset(op, e.target.value)}
              options={funcionarios.map((f) => ({ value: f.id, label: f.nome }))}
            />
          )}
        </div>
        <div className="pg-grid">
          {field('nome', 'Nome')}
          {field('email', 'E-mail', 'email')}
          {field('crefito', 'CREFITO')}
          {field('telefone', 'Telefone', 'text', formatPhoneBr)}
          <Select
            label="Cargo"
            value={form.cargo}
            disabled={locked}
            onChange={(e) => setForm((f) => ({ ...f, cargo: e.target.value as UserRole }))}
            options={[{ value: 'FISIOTERAPEUTA', label: 'Fisioterapeuta' }, { value: 'SUPERVISOR', label: 'Supervisor' }]}
          />
          {field('senha', 'Senha', 'password')}
          <Select
            label="Hospital vinculado"
            required
            placeholder="Selecione"
            value={form.hospitalId}
            error={errors.hospitalId}
            disabled={locked}
            onChange={(e) => setForm((f) => ({ ...f, hospitalId: e.target.value }))}
            options={hospitais.map((h) => ({ value: h.id, label: h.nome }))}
          />
        </div>
        <Checkbox label="Ativo" checked={form.ativo} disabled={locked} onChange={(e) => setForm((f) => ({ ...f, ativo: e.target.checked }))} />
        <div className="pg-actions">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant={locked ? 'danger' : 'primary'} loading={loading}>{op}</Button>
        </div>
      </form>
    </Modal>
  );
}
