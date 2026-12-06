/**
 * TL06: cadastro de hospital (integrado com a API).
 * Com API, o cadastro também pede endereço e unidade, exigidos pelo back-end (só na criação).
 */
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
import type { CrudOperationType, HospitalRecord } from '../types/domain';
import { USE_API } from '../config/api';
import type { HospitalCadastroExtras } from '../services/registryApi';
import { formatCep, formatCnpj, formatPhoneBr, isValidCnpjFormat, isValidEmail } from '../utils/clinicalCalculations';
import './pages.css';

const EMPTY = { nome: '', email: '', cnpj: '', telefone: '', cidade: '', ativo: true };
const EMPTY_EXTRAS: HospitalCadastroExtras = {
  cep: '',
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  estado: '',
  nomeUnidade: '',
};
const pick = (h?: HospitalRecord) =>
  h ? { nome: h.nome, email: h.email, cnpj: h.cnpj, telefone: h.telefone, cidade: h.cidade, ativo: h.ativo } : EMPTY;

/** Montar somente quando aberto: o estado inicial vem de initialId. */
export function TL06CadastroHospitalModal({ initialId, onClose }: { initialId?: string; onClose: () => void }) {
  const { hospitais, funcionarios, pacientesAll, saveHospital, removeHospital } = useApp();
  const { notify } = useToast();
  const [op, setOp] = useState<CrudOperationType>(initialId ? 'Atualizar' : 'Cadastrar');
  const [id, setId] = useState(initialId ?? '');
  const [form, setForm] = useState(() => pick(hospitais.find((h) => h.id === initialId)));
  const [extras, setExtras] = useState<HospitalCadastroExtras>(EMPTY_EXTRAS);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const reset = (nextOp: CrudOperationType, nextId: string) => {
    setOp(nextOp);
    setId(nextId);
    setForm(pick(hospitais.find((h) => h.id === nextId)));
    setExtras(EMPTY_EXTRAS);
    setErrors({});
    setFormError('');
  };

  const needsExtras = USE_API && op === 'Cadastrar';

  const validate = () => {
    const next: Record<string, string> = {};
    if (op !== 'Cadastrar' && !id) next.id = 'Selecione o hospital.';
    if (op !== 'Excluir') {
      if (!form.nome.trim()) next.nome = 'Informe o nome do hospital.';
      if (!isValidEmail(form.email)) next.email = 'Informe um e-mail válido.';
      if (!isValidCnpjFormat(form.cnpj)) next.cnpj = 'CNPJ inválido. Confira os 14 dígitos.';
      else if (hospitais.some((h) => h.id !== (op === 'Atualizar' ? id : '') && h.cnpj === form.cnpj))
        next.cnpj = 'Já existe um hospital com este CNPJ.';
      if (![10, 11].includes(form.telefone.replace(/\D/g, '').length)) next.telefone = 'Informe DDD e número.';
      if (!form.cidade.trim()) next.cidade = 'Informe a cidade.';
      if (needsExtras) {
        // Limites e obrigatoriedade iguais aos do back-end (EnderecoRequest / UnidadeCadastroRequest).
        if (extras.cep.replace(/\D/g, '').length !== 8) next.cep = 'Informe o CEP com 8 dígitos.';
        if (!extras.logradouro.trim()) next.logradouro = 'Informe o logradouro.';
        if (!extras.numero.trim()) next.numero = 'Informe o número.';
        if (!extras.bairro.trim()) next.bairro = 'Informe o bairro.';
        if (!/^[A-Za-z]{2}$/.test(extras.estado)) next.estado = 'Use a sigla do estado (ex.: SP).';
        if (!extras.nomeUnidade.trim()) next.nomeUnidade = 'Informe o nome da unidade.';
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;
    if (
      op === 'Excluir' &&
      (funcionarios.some((f) => f.hospitalId === id) || pacientesAll.some((p) => p.hospitalId === id))
    ) {
      setFormError('Este hospital tem funcionários ou pacientes vinculados. Marque-o como inativo em vez de excluir.');
      return;
    }
    setLoading(true);
    await new Promise((resolve) => window.setTimeout(resolve, 400));
    try {
      if (op === 'Excluir') await removeHospital(id);
      else await saveHospital(form, op === 'Atualizar' ? id : undefined, needsExtras ? extras : undefined);
      notify({ tone: 'success', title: `${op}: hospital salvo com sucesso` });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Não foi possível salvar. Tente novamente.');
      setLoading(false);
    }
  };

  const field = (key: 'nome' | 'email' | 'cnpj' | 'telefone' | 'cidade', label: string, mask?: (v: string) => string) => (
    <Input
      label={label}
      required
      type={key === 'email' ? 'email' : 'text'}
      value={form[key]}
      error={errors[key]}
      disabled={op === 'Excluir'}
      onChange={(e) => setForm((f) => ({ ...f, [key]: mask ? mask(e.target.value) : e.target.value }))}
    />
  );

  const extraField = (
    key: keyof HospitalCadastroExtras,
    label: string,
    required: boolean,
    mask?: (v: string) => string
  ) => (
    <Input
      label={label}
      required={required}
      value={extras[key]}
      error={errors[key]}
      onChange={(e) => setExtras((x) => ({ ...x, [key]: mask ? mask(e.target.value) : e.target.value }))}
    />
  );

  return (
    <Modal open onClose={onClose} title="CADASTRAR" subtitle="Cadastro de Hospital" size="lg">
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
              options={hospitais.map((h) => ({ value: h.id, label: h.nome }))}
            />
          )}
        </div>
        <div className="pg-grid">
          {field('nome', 'Nome do Hospital')}
          {field('email', 'E-mail')}
          {field('cnpj', 'CNPJ', formatCnpj)}
          {field('telefone', 'Telefone', formatPhoneBr)}
          {field('cidade', 'Cidade')}
        </div>
        {needsExtras && (
          <fieldset className="pg-grid" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend><strong>Endereço e unidade</strong></legend>
            {extraField('nomeUnidade', 'Nome da unidade', true)}
            {extraField('cep', 'CEP', true, formatCep)}
            {extraField('logradouro', 'Logradouro', true)}
            {extraField('numero', 'Número', true)}
            {extraField('complemento', 'Complemento', false)}
            {extraField('bairro', 'Bairro', true)}
            {extraField('estado', 'Estado (UF)', true, (v) => v.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase())}
          </fieldset>
        )}
        <Checkbox label="Ativo" checked={form.ativo} disabled={op === 'Excluir'} onChange={(e) => setForm((f) => ({ ...f, ativo: e.target.checked }))} />
        <div className="pg-actions">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant={op === 'Excluir' ? 'danger' : 'primary'} loading={loading}>{op}</Button>
        </div>
      </form>
    </Modal>
  );
}
