import { useEffect, useMemo, useRef, useState } from 'react';
import { calculateOutstandingValue } from '../services/receivableService.js';
import { CANCEL_REASONS, RECEIVABLE_STATUS_LABELS } from '../types/receivable.types.js';
import { repository } from '../../../repository/index.js';
import { todayLocalISO } from '../../../services/dateUtils.js';
import { addMoney, subtractMoney, fromCents, toCents } from '../../../services/money.js';

const formatCurrency = (value) => Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const initialValues = {
  contract_id: '',
  competence: '',
  expected_value: '',
  due_date: '',
  status: 'pendente',
  notes: '',
  payment_date: todayLocalISO(),
  payment_method: 'pix',
  destination_account: '',
  bank_account_id: '',
  paid_value: '',
  discount: 0,
  fine: 0,
  interest: 0,
  net_value: 0,
};

const createPaymentId = () => globalThis.crypto?.randomUUID?.()
  || `payment-${Date.now()}-${Math.random().toString(36).slice(2)}`;

// Dias entre o vencimento e hoje, para a oferta de multa dizer o tamanho do
// atraso em vez de só afirmar que existe um.
const daysBetweenDueAndToday = (dueDate) => {
  const due = Date.parse(`${dueDate}T00:00:00`);
  const today = Date.parse(`${todayLocalISO()}T00:00:00`);
  if (!Number.isFinite(due) || !Number.isFinite(today)) return 0;
  return Math.max(0, Math.round((today - due) / 86400000));
};

const calculateNetValue = (values) => {
  return addMoney(subtractMoney(values.paid_value, values.discount), values.fine, values.interest);
};

export function ReceivableForm({ receivable, contracts, kitnets, tenants, mode = 'payment', onSubmit, onCancel, onCancelMonth, onReopenMonth }) {
  const initializedForm = useRef(null);
  const [values, setValues] = useState(initialValues);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [bankAccountsError, setBankAccountsError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const [paymentId, setPaymentId] = useState(createPaymentId);
  // Multa que o contrato permitiria cobrar e quantos dias o pagamento
  // atrasou — só para OFERECER a cobrança; nada disso entra no total
  // enquanto a caixinha não for marcada.
  const [fineOffer, setFineOffer] = useState({ value: 0, daysLate: 0 });
  const isPaymentMode = mode === 'payment';

  useEffect(() => {
    repository.list('BankAccount')
      .then((rows) => {
        setBankAccounts(rows);
        setBankAccountsError('');
      })
      .catch(() => {
        setBankAccounts([]);
        setBankAccountsError('Nao foi possivel carregar as contas de destino.');
      });
  }, []);

  useEffect(() => {
    const key = `${mode}:${receivable?.id || 'new'}`;
    if (initializedForm.current === key) return;
    initializedForm.current = key;
    setPaymentId(createPaymentId());
    if (!receivable) {
      setValues(initialValues);
      return;
    }

    const outstandingValue = calculateOutstandingValue(receivable);
    const paidValue = outstandingValue || receivable.expected_value || '';
    // A multa de 10% do contrato fica OFERECIDA, nunca aplicada sozinha.
    // Antes ela era somada ao total automaticamente sempre que o recebível
    // estava vencido: quem confirmasse o pagamento sem reparar no campo
    // gravava um valor que o inquilino nunca pagou (um aluguel de R$ 1.100
    // entrava como R$ 1.210) e o caixa nunca fechava com o extrato do banco.
    // Agora ela só entra quando o botão de multa é marcado.
    const suggestedFine = mode === 'payment' && receivable.status === 'vencido'
      ? fromCents(Math.round(toCents(paidValue) * 0.10))
      : 0;
    setFineOffer({ value: suggestedFine, daysLate: daysBetweenDueAndToday(receivable.due_date) });

    const contract = contracts.find((item) => item.id === receivable.contract_id);

    setValues({
      ...initialValues,
      contract_id: receivable.contract_id || '',
      competence: receivable.competence || '',
      expected_value: receivable.expected_value || '',
      due_date: receivable.due_date || '',
      status: receivable.status || 'pendente',
      notes: receivable.notes || '',
      payment_date: todayLocalISO(),
      paid_value: paidValue,
      fine: 0,
      net_value: paidValue,
      destination_account: receivable.destination_account || initialValues.destination_account,
      bank_account_id: receivable.bank_account_id || contract?.bank_account_id || '',
    });
  }, [contracts, mode, receivable]);

  const selectedContract = useMemo(() => contracts.find((contract) => contract.id === values.contract_id) || null, [contracts, values.contract_id]);
  const selectedKitnet = useMemo(() => kitnets.find((kitnet) => kitnet.id === selectedContract?.kitnet_id) || null, [kitnets, selectedContract]);
  const selectedTenant = useMemo(() => tenants.find((tenant) => tenant.id === selectedContract?.tenant_id) || null, [tenants, selectedContract]);

  // A caixinha preenche o valor sozinha — o usuário não precisa digitar nada,
  // e desmarcar devolve o total ao valor do aluguel.
  const applyFine = (checked) => {
    setValues((current) => {
      const next = { ...current, fine: checked ? fineOffer.value : 0 };
      return { ...next, net_value: calculateNetValue(next) };
    });
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    const nextValues = { ...values, [name]: value };
    if (name === 'contract_id') {
      nextValues.bank_account_id = contracts.find((contract) => contract.id === value)?.bank_account_id || '';
    }
    if (name === 'paid_value' || name === 'discount' || name === 'fine' || name === 'interest') {
      nextValues.net_value = calculateNetValue(nextValues);
    }
    setValues(nextValues);
  };

  const selectedValue = Number(values.expected_value || 0);
  useEffect(() => {
    if (!values.paid_value) {
      setValues((current) => {
        const nextValues = { ...current, paid_value: selectedValue };
        return { ...nextValues, net_value: calculateNetValue(nextValues) };
      });
    }
  }, [selectedValue]);

  const [cancelReason, setCancelReason] = useState('vaga');
  const isCancelled = receivable?.status === 'cancelado';
  const hasPayment = toCents(receivable?.paid_value) > 0;

  // Ações de "mês vago / perdoado": gravam só o status, sem passar pelo
  // formulário de edição.
  const runMonthAction = async (action) => {
    if (saving || !action) return;
    setSaving(true);
    setSubmitError('');
    try {
      await action();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Nao foi possivel concluir a operacao.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    // O rótulo da conta NÃO é montado aqui: registerPayment resolve
    // destination_account a partir do bank_account_id, para o texto nunca
    // divergir do id (era o que gravava "Mercado Pago" em pagamento que caiu
    // no Itaú).
    setSaving(true);
    setSubmitError('');
    try {
      await onSubmit({
        ...values,
        ...(isPaymentMode ? { payment_id: paymentId } : {}),
        expected_value: fromCents(toCents(values.expected_value)),
        paid_value: fromCents(toCents(values.paid_value)),
        discount: fromCents(toCents(values.discount)),
        fine: fromCents(toCents(values.fine)),
        interest: fromCents(toCents(values.interest)),
        net_value: fromCents(toCents(values.net_value)),
      });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Nao foi possivel concluir a operacao.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="space-y-6">
        {submitError ? (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {submitError}
          </div>
        ) : null}
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Dados do aluguel</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="text-sm text-slate-600">
              Kitnet
              <select name="contract_id" value={values.contract_id} onChange={handleChange} className="ds-input mt-2 bg-slate-50">
                <option value="">Selecione</option>
                {contracts.map((contract) => <option key={contract.id} value={contract.id}>{kitnets.find((kitnet) => kitnet.id === contract.kitnet_id)?.name || contract.id}</option>)}
              </select>
            </label>
            <label className="text-sm text-slate-600">
              Locatário
              <input value={selectedTenant?.name || ''} readOnly className="ds-input mt-2 bg-slate-50" />
            </label>
            <label className="text-sm text-slate-600">
              Competência
              <input name="competence" value={values.competence} onChange={handleChange} className="ds-input mt-2 bg-slate-50" />
            </label>
            <label className="text-sm text-slate-600">
              Valor previsto
              <input name="expected_value" value={values.expected_value} onChange={handleChange} className="ds-input mt-2 bg-slate-50" />
            </label>
            <label className="text-sm text-slate-600">
              Vencimento
              <input type="date" name="due_date" value={values.due_date} onChange={handleChange} className="ds-input mt-2 bg-slate-50" />
            </label>
            <label className="text-sm text-slate-600">
              Status
              <input value={RECEIVABLE_STATUS_LABELS[values.status] || values.status} readOnly className="ds-input mt-2 bg-slate-50" />
            </label>
          </div>
        </div>

        {isPaymentMode ? <div>
          <h3 className="text-lg font-semibold text-slate-900">Pagamento</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <label className="text-sm text-slate-600">
              Valor pago
              <input name="paid_value" type="number" min="0" step="0.01" value={values.paid_value} onChange={handleChange} className="ds-input mt-2 bg-slate-50" />
            </label>
            <label className="text-sm text-slate-600">
              Desconto
              <input name="discount" type="number" min="0" step="0.01" value={values.discount} onChange={handleChange} className="ds-input mt-2 bg-slate-50" />
            </label>
            <label className="text-sm text-slate-600">
              Multa por atraso
              {fineOffer.value > 0 ? (
                <span className="mt-2 flex items-start gap-2 rounded-[var(--radius-lg)] border border-amber-200 bg-amber-50 p-3">
                  <input
                    type="checkbox"
                    checked={Number(values.fine) > 0}
                    onChange={(event) => applyFine(event.target.checked)}
                    className="mt-0.5 h-5 w-5 flex-shrink-0 accent-amber-600"
                  />
                  <span className="text-sm text-amber-900">
                    <span className="block font-medium">
                      Cobrar multa de 10% — {formatCurrency(fineOffer.value)}
                    </span>
                    <span className="block text-xs">
                      {fineOffer.daysLate > 0
                        ? `Pagamento com ${fineOffer.daysLate} dia(s) de atraso.`
                        : 'Recebível vencido.'}
                      {' '}Só entra no total se você marcar.
                    </span>
                  </span>
                </span>
              ) : (
                <input name="fine" type="number" min="0" step="0.01" value={values.fine} onChange={handleChange} className="ds-input mt-2 bg-slate-50" />
              )}
            </label>
            <label className="text-sm text-slate-600">
              Juros
              <input name="interest" type="number" min="0" step="0.01" value={values.interest} onChange={handleChange} className="ds-input mt-2 bg-slate-50" />
            </label>
            <label className="text-sm text-slate-600">
              Total líquido recebido
              <input value={values.net_value} readOnly className="ds-input mt-2 bg-slate-50" />
            </label>
            <label className="text-sm text-slate-600">
              Data do pagamento
              <input type="date" name="payment_date" value={values.payment_date} onChange={handleChange} className="ds-input mt-2 bg-slate-50" />
            </label>
            <label className="text-sm text-slate-600">
              Forma de pagamento
              <input name="payment_method" value={values.payment_method} onChange={handleChange} className="ds-input mt-2 bg-slate-50" />
            </label>
            <label className="text-sm text-slate-600">
              Conta que recebeu
              <select name="bank_account_id" value={values.bank_account_id} onChange={handleChange} required className="ds-input mt-2 bg-slate-50">
                <option value="">Selecione</option>
                {bankAccounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
              </select>
              {bankAccountsError ? <span className="mt-1 block text-xs text-red-600">{bankAccountsError}</span> : null}
            </label>
            <label className="text-sm text-slate-600">
              Comprovante
              <input name="receipt_url" value={values.receipt_url || ''} onChange={handleChange} className="ds-input mt-2 bg-slate-50" />
            </label>
            <label className="text-sm text-slate-600 md:col-span-2 xl:col-span-3">
              Observação
              <textarea name="notes" value={values.notes} onChange={handleChange} className="ds-input mt-2 bg-slate-50" rows={3} />
            </label>
          </div>
        </div> : (
          <>
            <label className="text-sm text-slate-600">
              Observação
              <textarea name="notes" value={values.notes} onChange={handleChange} className="ds-input mt-2 bg-slate-50" rows={3} />
            </label>
            {isCancelled ? (
              <div className="rounded-[var(--radius-lg)] border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-900">
                  Mês não cobrado — {CANCEL_REASONS[receivable.cancel_reason] || 'vago / perdoado'}
                </p>
                <p className="mt-1 text-xs text-slate-500">Fica fora do “em atraso”, da previsão e da receita esperada. Reabra se este mês voltar a ser cobrado.</p>
                <button type="button" disabled={saving} onClick={() => runMonthAction(() => onReopenMonth?.(receivable))} className="mt-3 rounded-[var(--radius-lg)] border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60">
                  Reabrir cobrança
                </button>
              </div>
            ) : (
              <div className="rounded-[var(--radius-lg)] border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-900">Não cobrar este mês</p>
                {hasPayment ? (
                  <p className="mt-1 text-xs text-amber-900">Este mês já tem pagamento registrado. Para não cobrá-lo, estorne o pagamento em Pagamentos primeiro.</p>
                ) : (
                  <>
                    <p className="mt-1 text-xs text-amber-900">Use quando a unidade ficou vaga ou o aluguel foi perdoado. O mês sai do “em atraso”, dos alertas e da previsão.</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <select value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} aria-label="Motivo" className="ds-input w-auto bg-white">
                        {Object.entries(CANCEL_REASONS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                      </select>
                      <button type="button" disabled={saving} onClick={() => runMonthAction(() => onCancelMonth?.(receivable, { reason: cancelReason, notes: values.notes }))} className="rounded-[var(--radius-lg)] bg-amber-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
                        Marcar como vago / perdoado
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <div className="mt-6 flex gap-3">
        <button type="submit" disabled={saving} className="rounded-[var(--radius-lg)] bg-emerald-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">
          {saving ? 'Salvando...' : (isPaymentMode ? 'Confirmar pagamento' : 'Salvar alterações')}
        </button>
        <button type="button" onClick={onCancel} className="rounded-[var(--radius-lg)] border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700">Cancelar</button>
      </div>
    </form>
  );
}
