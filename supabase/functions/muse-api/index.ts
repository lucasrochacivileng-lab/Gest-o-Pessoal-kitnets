// API somente leitura para assistentes externos (ex.: Muse no WhatsApp).
// Rotas (GET): /resumo, /lancamentos, /contas, /categorias.
// Autenticação: Authorization: Bearer <token>. Só o hash SHA-256 do token
// fica no código; o token em si fica com o usuário. Não há rotas de escrita.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import {
  buildAccounts, buildCategories, buildMovements, buildSummary,
  currentMonth, isValidMonth, monthRange, parseMovementFilters,
} from '../../../src/services/museApiCore.js';

const TOKEN_SHA256 = '901d4a38fbdbf57acef0f918747a5900f390c9d3af7aec9e1d8697a5fa8eb2f6';
const PAGE = 1000;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

const sha256 = async (value: string) => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
};

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});

type Filter = { from?: string; to?: string; field?: string };

// Lê registros ativos de uma entidade, paginando (o PostgREST devolve no máx. 1000 por vez).
async function load(entity: string, filter: Filter = {}) {
  const rows: Record<string, unknown>[] = [];
  for (let offset = 0; ; offset += PAGE) {
    let query = db.from('records').select('data').eq('entity', entity).eq('active', true);
    if (filter.field && filter.from) query = query.gte(`data->>${filter.field}`, filter.from);
    if (filter.field && filter.to) query = query.lte(`data->>${filter.field}`, filter.to);
    const { data, error } = await query.order('id').range(offset, offset + PAGE - 1);
    if (error) throw error;
    rows.push(...(data || []).map((row) => ({ ...(row.data as Record<string, unknown>), active: true })));
    if (!data || data.length < PAGE) return rows;
  }
}

// Lançamentos pessoais de um período. Busca pela data do lançamento com folga
// de 45 dias antes (movimentos com paid_date posterior à data) e o núcleo
// aplica o corte exato.
const shift = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 864e5).toISOString().slice(0, 10);
const loadPersonal = (from: string, to: string) => load('PersonalIncome', { field: 'date', from: shift(from, -45), to });

async function monthData(month: string) {
  const { from, to } = monthRange(month);
  const [personal, payments, expenses, projects, expertReports, accounts] = await Promise.all([
    loadPersonal(from, to), load('Payment'), load('Expense'), load('ComplementaryProject'), load('ExpertReport'), load('BankAccount'),
  ]);
  return { month, personal, payments, expenses, projects, expertReports, accounts };
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'GET') return json({ erro: 'metodo_nao_permitido', detalhe: 'API somente leitura (GET).' }, 405);

  const authorization = request.headers.get('Authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!token || await sha256(token) !== TOKEN_SHA256) return json({ erro: 'nao_autorizado' }, 401);

  const url = new URL(request.url);
  const route = url.pathname.split('/').filter(Boolean).pop() || '';
  const params = url.searchParams;

  try {
    if (route === 'resumo' || route === 'categorias') {
      const month = params.get('mes') || currentMonth();
      if (!isValidMonth(month)) return json({ erro: 'mes_invalido', detalhe: 'Use mes=AAAA-MM.' }, 400);
      const data = await monthData(month);
      return json(route === 'resumo' ? buildSummary(data) : buildCategories(data));
    }
    if (route === 'lancamentos') {
      const filters = parseMovementFilters(params);
      if ('error' in filters) return json({ erro: filters.error }, 400);
      const [personal, accounts, cards] = await Promise.all([
        loadPersonal(filters.from, filters.to), load('BankAccount'), load('CreditCard'),
      ]);
      return json(buildMovements({ personal, accounts, cards, filters }));
    }
    if (route === 'contas') return json(buildAccounts({ accounts: await load('BankAccount') }));
    return json({
      erro: 'rota_nao_encontrada',
      rotas: {
        '/resumo?mes=AAAA-MM': 'Entradas, saídas, resultado, gastos no cartão, áreas e maiores categorias do mês.',
        '/lancamentos?mes=AAAA-MM | de=AAAA-MM-DD&ate=AAAA-MM-DD [&tipo=&categoria=&busca=&limite=]': 'Lançamentos pessoais (máx. 500).',
        '/contas': 'Contas e cofrinhos com o saldo da última conferência.',
        '/categorias?mes=AAAA-MM': 'Totais por categoria de gasto e de receita.',
      },
    }, 404);
  } catch (error) {
    console.error('muse-api', error);
    return json({ erro: 'falha_interna' }, 500);
  }
});
