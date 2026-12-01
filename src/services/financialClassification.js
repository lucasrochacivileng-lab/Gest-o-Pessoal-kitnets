export const SEGMENTS = [
  { key: 'kitnets', label: 'Kitnets' }, { key: 'projetos', label: 'Projetos' },
  { key: 'pericias', label: 'Perícias' }, { key: 'trabalho', label: 'Trabalho / Servidor' },
  { key: 'pessoal', label: 'Pessoal' },
];
const keys = new Set(SEGMENTS.map((row) => row.key));
export const resolveExpenseSegment = (row = {}, fallback = 'pessoal') => {
  if (keys.has(row.segment)) return row.segment;
  if (row.context === 'obra') return 'kitnets';
  return keys.has(row.context) ? row.context : fallback;
};
// Compras de cartão importadas (fatura) ou capturadas pela Caixa de Entrada
// contam no resultado na hora: a fatura é a fonte oficial e é sempre
// importada. Não existe mais etapa de "revisar" antes de entrar nos totais.
// Status legados de revisão ('revisar', 'sugerido') e o 'revisado' gravado
// pela RPC da Caixa de Entrada são tratados como confirmados.
const CARD_COUNTED_STATUSES = ['pago', 'recebido', 'revisado', 'revisar', 'sugerido'];

export const isConfirmed = (row = {}) => row.active !== false && (
  ['pago', 'recebido'].includes(row.status)
  || (row.type === 'card_transaction' && CARD_COUNTED_STATUSES.includes(row.status))
);
export const movementDate = (row) => String(row.paid_date || row.date || '').slice(0, 10);
