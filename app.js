const API = 'http://localhost:8080/api';

// ─── Utilitários ───────────────────────────────────────────────
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.querySelector(`[data-page="${page}"]`).classList.add('active');
  loadPage(page);
}

function loadPage(page) {
  const loaders = {
    dashboard: loadDashboard,
    veiculos: loadVeiculos,
    motoristas: loadMotoristas,
    viagens: loadViagens,
    abastecimentos: loadAbastecimentos,
    manutencoes: loadManutencoes,
  };
  if (loaders[page]) loaders[page]();
}

function toast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast show ${type}`;
  setTimeout(() => t.classList.remove('show'), 3000);
}

function openModal(id) {
  document.getElementById(id).classList.add('open');
  if (id === 'modal-viagem') populateVeiculoMotoristaSelects('viagem');
  if (id === 'modal-abastecimento') populateVeiculoMotoristaSelects('abast');
  if (id === 'modal-manutencao') populateVeiculoSelect('sel-veiculo-manut');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  const form = document.querySelector(`#${id} form`);
  if (form) form.reset();
}

function closeOnOverlay(e, id) {
  if (e.target.classList.contains('modal-overlay')) closeModal(id);
}

async function api(path, opts = {}) {
  try {
    const res = await fetch(API + path, {
      headers: { 'Content-Type': 'application/json' },
      ...opts
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Erro na requisição');
    }
    if (res.status === 204) return null;
    return res.json();
  } catch (e) {
    throw e;
  }
}

function statusBadge(s, map) {
  const cfg = map[s] || { label: s, cls: 'badge-gray' };
  return `<span class="badge ${cfg.cls}">${cfg.label}</span>`;
}

const STATUS_VEICULO = {
  DISPONIVEL: { label: 'Disponível', cls: 'badge-green' },
  EM_USO: { label: 'Em Uso', cls: 'badge-yellow' },
  EM_MANUTENCAO: { label: 'Manutenção', cls: 'badge-red' },
  INATIVO: { label: 'Inativo', cls: 'badge-gray' },
};
const STATUS_MOTORISTA = {
  ATIVO: { label: 'Ativo', cls: 'badge-green' },
  INATIVO: { label: 'Inativo', cls: 'badge-gray' },
  AFASTADO: { label: 'Afastado', cls: 'badge-yellow' },
};
const STATUS_VIAGEM = {
  AGENDADA: { label: 'Agendada', cls: 'badge-blue' },
  EM_ANDAMENTO: { label: 'Em Andamento', cls: 'badge-yellow' },
  CONCLUIDA: { label: 'Concluída', cls: 'badge-green' },
  CANCELADA: { label: 'Cancelada', cls: 'badge-red' },
};
const STATUS_MANUT = {
  AGENDADA: { label: 'Agendada', cls: 'badge-blue' },
  EM_ANDAMENTO: { label: 'Em Andamento', cls: 'badge-yellow' },
  CONCLUIDA: { label: 'Concluída', cls: 'badge-green' },
  CANCELADA: { label: 'Cancelada', cls: 'badge-red' },
};

function fmt(v) { return v !== null && v !== undefined ? v : '—'; }
function fmtMoney(v) { return v != null ? 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '—'; }
function fmtDate(s) { if (!s) return '—'; return new Date(s).toLocaleDateString('pt-BR'); }
function fmtDatetime(s) { if (!s) return '—'; return new Date(s).toLocaleString('pt-BR'); }
function fmtKm(v) { return v != null ? Number(v).toLocaleString('pt-BR') + ' km' : '—'; }

// ─── Check API ──────────────────────────────────────────────────
async function checkApi() {
  const el = document.getElementById('apiStatus');
  try {
    await fetch(API + '/dashboard');
    el.classList.add('online');
    el.innerHTML = '<span class="status-dot"></span> API Online';
  } catch {
    el.classList.remove('online');
    el.innerHTML = '<span class="status-dot"></span> API Offline';
  }
}

// ─── DASHBOARD ─────────────────────────────────────────────────
async function loadDashboard() {
  try {
    const d = await api('/dashboard');
    document.getElementById('d-total-veiculos').textContent = fmt(d.totalVeiculos);
    document.getElementById('d-disponiveis').textContent = fmt(d.veiculosDisponiveis);
    document.getElementById('d-em-uso').textContent = fmt(d.veiculosEmUso);
    document.getElementById('d-manutencao').textContent = fmt(d.veiculosManutencao);
    document.getElementById('d-motoristas').textContent = fmt(d.motoristasAtivos);
    document.getElementById('d-km').textContent = fmtKm(d.totalKmPercorridos);
    document.getElementById('d-custo-manut').textContent = fmtMoney(d.totalCustoManutencao);
    document.getElementById('d-viagens-ativas').textContent = fmt(d.viagensEmAndamento);
  } catch (e) {
    console.error('Dashboard:', e);
  }
}

// ─── VEÍCULOS ──────────────────────────────────────────────────
async function loadVeiculos() {
  const tb = document.getElementById('tb-veiculos');
  try {
    const data = await api('/veiculos');
    if (!data.length) { tb.innerHTML = '<tr><td colspan="8" class="empty">Nenhum veículo cadastrado.</td></tr>'; return; }
    tb.innerHTML = data.map(v => `
      <tr>
        <td><strong>${fmt(v.placa)}</strong></td>
        <td>${fmt(v.modelo)}</td>
        <td>${fmt(v.marca)}</td>
        <td>${fmt(v.ano)}</td>
        <td>${fmt(v.tipo)}</td>
        <td>${statusBadge(v.status, STATUS_VEICULO)}</td>
        <td>${fmtKm(v.quilometragemAtual)}</td>
        <td>
          <button class="btn btn--sm btn--danger" onclick="deletar('/veiculos/${v.id}', loadVeiculos)">Excluir</button>
        </td>
      </tr>
    `).join('');
  } catch (e) {
    tb.innerHTML = `<tr><td colspan="8" class="empty">Erro ao carregar. API offline?</td></tr>`;
  }
}

async function submitVeiculo(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const body = Object.fromEntries(fd.entries());
  body.ano = Number(body.ano);
  if (body.quilometragemAtual) body.quilometragemAtual = Number(body.quilometragemAtual);
  try {
    await api('/veiculos', { method: 'POST', body: JSON.stringify(body) });
    toast('Veículo cadastrado!');
    closeModal('modal-veiculo');
    loadVeiculos();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ─── MOTORISTAS ────────────────────────────────────────────────
async function loadMotoristas() {
  const tb = document.getElementById('tb-motoristas');
  try {
    const data = await api('/motoristas');
    if (!data.length) { tb.innerHTML = '<tr><td colspan="7" class="empty">Nenhum motorista cadastrado.</td></tr>'; return; }
    tb.innerHTML = data.map(m => `
      <tr>
        <td><strong>${fmt(m.nome)}</strong></td>
        <td>${fmt(m.cpf)}</td>
        <td>${fmt(m.numeroCnh)}</td>
        <td>${fmt(m.categoriaCnh)}</td>
        <td>${fmtDate(m.validadeCnh)}</td>
        <td>${statusBadge(m.status, STATUS_MOTORISTA)}</td>
        <td>
          <button class="btn btn--sm btn--danger" onclick="deletar('/motoristas/${m.id}', loadMotoristas)">Excluir</button>
        </td>
      </tr>
    `).join('');
  } catch (e) {
    tb.innerHTML = `<tr><td colspan="7" class="empty">Erro ao carregar. API offline?</td></tr>`;
  }
}

async function submitMotorista(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const body = Object.fromEntries(fd.entries());
  try {
    await api('/motoristas', { method: 'POST', body: JSON.stringify(body) });
    toast('Motorista cadastrado!');
    closeModal('modal-motorista');
    loadMotoristas();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ─── VIAGENS ───────────────────────────────────────────────────
async function loadViagens() {
  const tb = document.getElementById('tb-viagens');
  try {
    const data = await api('/viagens');
    if (!data.length) { tb.innerHTML = '<tr><td colspan="8" class="empty">Nenhuma viagem registrada.</td></tr>'; return; }
    tb.innerHTML = data.map(v => `
      <tr>
        <td>${fmt(v.origem)}</td>
        <td>${fmt(v.destino)}</td>
        <td>${v.veiculo ? v.veiculo.placa + ' ' + v.veiculo.modelo : '—'}</td>
        <td>${v.motorista ? v.motorista.nome : '—'}</td>
        <td>${fmtDatetime(v.dataPartida)}</td>
        <td>${statusBadge(v.status, STATUS_VIAGEM)}</td>
        <td>${fmtKm(v.distanciaPercorrida)}</td>
        <td>
          <button class="btn btn--sm btn--danger" onclick="deletar('/viagens/${v.id}', loadViagens)">Excluir</button>
        </td>
      </tr>
    `).join('');
  } catch (e) {
    tb.innerHTML = `<tr><td colspan="8" class="empty">Erro ao carregar. API offline?</td></tr>`;
  }
}

async function submitViagem(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const veiculoId = fd.get('veiculoId');
  const motoristaId = fd.get('motoristaId');
  fd.delete('veiculoId'); fd.delete('motoristaId');
  const body = Object.fromEntries(fd.entries());
  if (body.kmInicial) body.kmInicial = Number(body.kmInicial);
  try {
    await api(`/viagens?veiculoId=${veiculoId}&motoristaId=${motoristaId}`, { method: 'POST', body: JSON.stringify(body) });
    toast('Viagem registrada!');
    closeModal('modal-viagem');
    loadViagens();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ─── ABASTECIMENTOS ────────────────────────────────────────────
async function loadAbastecimentos() {
  const tb = document.getElementById('tb-abastecimentos');
  try {
    const data = await api('/abastecimentos');
    if (!data.length) { tb.innerHTML = '<tr><td colspan="8" class="empty">Nenhum abastecimento registrado.</td></tr>'; return; }
    tb.innerHTML = data.map(a => `
      <tr>
        <td>${fmtDatetime(a.dataHora)}</td>
        <td>${a.veiculo ? a.veiculo.placa + ' ' + a.veiculo.modelo : '—'}</td>
        <td>${fmt(a.tipoCombustivel)}</td>
        <td>${a.litros != null ? a.litros.toFixed(2) + ' L' : '—'}</td>
        <td>${a.valorLitro != null ? 'R$ ' + a.valorLitro.toFixed(3) : '—'}</td>
        <td><strong>${fmtMoney(a.valorTotal)}</strong></td>
        <td>${fmt(a.posto)}</td>
        <td>
          <button class="btn btn--sm btn--danger" onclick="deletar('/abastecimentos/${a.id}', loadAbastecimentos)">Excluir</button>
        </td>
      </tr>
    `).join('');
  } catch (e) {
    tb.innerHTML = `<tr><td colspan="8" class="empty">Erro ao carregar. API offline?</td></tr>`;
  }
}

async function submitAbastecimento(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const veiculoId = fd.get('veiculoId');
  const motoristaId = fd.get('motoristaId') || null;
  fd.delete('veiculoId'); fd.delete('motoristaId');
  const body = Object.fromEntries(fd.entries());
  body.litros = Number(body.litros);
  body.valorLitro = Number(body.valorLitro);
  if (body.quilometragem) body.quilometragem = Number(body.quilometragem);
  let url = `/abastecimentos?veiculoId=${veiculoId}`;
  if (motoristaId) url += `&motoristaId=${motoristaId}`;
  try {
    await api(url, { method: 'POST', body: JSON.stringify(body) });
    toast('Abastecimento registrado!');
    closeModal('modal-abastecimento');
    loadAbastecimentos();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ─── MANUTENÇÕES ───────────────────────────────────────────────
async function loadManutencoes() {
  const tb = document.getElementById('tb-manutencoes');
  try {
    const data = await api('/manutencoes');
    if (!data.length) { tb.innerHTML = '<tr><td colspan="8" class="empty">Nenhuma manutenção registrada.</td></tr>'; return; }
    tb.innerHTML = data.map(m => `
      <tr>
        <td>${m.veiculo ? m.veiculo.placa + ' ' + m.veiculo.modelo : '—'}</td>
        <td>${fmt(m.tipo)}</td>
        <td>${fmt(m.descricao)}</td>
        <td>${fmtDate(m.dataEntrada)}</td>
        <td>${fmtDate(m.dataSaida)}</td>
        <td>${statusBadge(m.status, STATUS_MANUT)}</td>
        <td>${fmtMoney(m.custo)}</td>
        <td>
          <button class="btn btn--sm btn--danger" onclick="deletar('/manutencoes/${m.id}', loadManutencoes)">Excluir</button>
        </td>
      </tr>
    `).join('');
  } catch (e) {
    tb.innerHTML = `<tr><td colspan="8" class="empty">Erro ao carregar. API offline?</td></tr>`;
  }
}

async function submitManutencao(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const veiculoId = fd.get('veiculoId');
  fd.delete('veiculoId');
  const body = Object.fromEntries(fd.entries());
  if (body.custo) body.custo = Number(body.custo);
  try {
    await api(`/manutencoes?veiculoId=${veiculoId}`, { method: 'POST', body: JSON.stringify(body) });
    toast('Manutenção registrada!');
    closeModal('modal-manutencao');
    loadManutencoes();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ─── Helpers de select dinâmico ────────────────────────────────
async function populateVeiculoSelect(selId) {
  const sel = document.getElementById(selId);
  if (!sel) return;
  try {
    const veiculos = await api('/veiculos');
    sel.innerHTML = veiculos.map(v => `<option value="${v.id}">${v.placa} — ${v.modelo}</option>`).join('');
  } catch { sel.innerHTML = '<option>Erro ao carregar</option>'; }
}

async function populateVeiculoMotoristaSelects(ctx) {
  const selV = document.getElementById(`sel-veiculo-${ctx}`);
  const selM = document.getElementById(`sel-motorista-${ctx}`);
  try {
    const [veiculos, motoristas] = await Promise.all([api('/veiculos'), api('/motoristas')]);
    if (selV) selV.innerHTML = veiculos.map(v => `<option value="${v.id}">${v.placa} — ${v.modelo}</option>`).join('');
    if (selM) {
      const prefix = ctx === 'abast' ? '<option value="">Nenhum</option>' : '';
      selM.innerHTML = prefix + motoristas.map(m => `<option value="${m.id}">${m.nome}</option>`).join('');
    }
  } catch { console.error('Erro ao carregar selects'); }
}

// ─── DELETE genérico ───────────────────────────────────────────
async function deletar(path, reload) {
  if (!confirm('Confirmar exclusão?')) return;
  try {
    await api(path, { method: 'DELETE' });
    toast('Excluído com sucesso!');
    reload();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ─── Init ──────────────────────────────────────────────────────
checkApi();
setInterval(checkApi, 30000);
loadDashboard();
