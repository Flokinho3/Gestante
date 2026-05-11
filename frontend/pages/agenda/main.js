const API_BASE_URL = window.location.protocol === 'file:' ? 'http://127.0.0.1:8000' : '';

let dataAtual = new Date();
let agendamentosCache = [];
let pacientesCache = [];

const MESES = [
    'Janeiro', 'Fevereiro', 'Marco', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

function getInitials(name) {
    return String(name || '')
        .split(' ')
        .filter((_, i) => i < 2)
        .map((w) => w[0] || '')
        .join('')
        .toUpperCase();
}

function avatarGradient(name) {
    const grads = [
        'linear-gradient(135deg,#fda4af,#93c5fd)',
        'linear-gradient(135deg,#f9a8d4,#a5b4fc)',
        'linear-gradient(135deg,#6ee7b7,#93c5fd)',
        'linear-gradient(135deg,#fca5a5,#fde68a)',
        'linear-gradient(135deg,#c4b5fd,#93c5fd)',
    ];
    let hash = 0;
    for (let i = 0; i < String(name || '').length; i++) {
        hash = ((hash << 5) - hash) + String(name).charCodeAt(i);
    }
    return grads[Math.abs(hash) % grads.length];
}

function riscoClass(risco) {
    if (!risco) return 'low';
    const r = String(risco).toLowerCase();
    if (r === 'alto') return 'high';
    if (r === 'medio' || r === 'médio' || r === 'intermediario') return 'mid';
    return 'low';
}

function formatarData(dataStr) {
    const data = new Date(dataStr);
    return `${data.getDate().toString().padStart(2, '0')}/${(data.getMonth() + 1).toString().padStart(2, '0')}`;
}

function formatarHora(dataHoraStr) {
    const data = new Date(dataHoraStr);
    return data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function atualizarTitulo() {
    const titulo = document.getElementById('calendar-title');
    titulo.textContent = `${MESES[dataAtual.getMonth()]} ${dataAtual.getFullYear()}`;
}

function renderizarCalendario() {
    const grid = document.getElementById('calendar-grid');
    const ano = dataAtual.getFullYear();
    const mes = dataAtual.getMonth();

    const primeiroDia = new Date(ano, mes, 1);
    const ultimoDia = new Date(ano, mes + 1, 0);
    const diasNoMes = ultimoDia.getDate();
    const diaInicioSemana = primeiroDia.getDay();

    const ultimoDiaMesAnterior = new Date(ano, mes, 0).getDate();

    let html = '';

    for (let i = diaInicioSemana - 1; i >= 0; i--) {
        const dia = ultimoDiaMesAnterior - i;
        html += `<div class="calendar-day other-month"><span class="day-number">${dia}</span></div>`;
    }

    const hoje = new Date();
    const isMesAtual = hoje.getFullYear() === ano && hoje.getMonth() === mes;

    for (let dia = 1; dia <= diasNoMes; dia++) {
        const isHoje = isMesAtual && hoje.getDate() === dia;
        const dataStr = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
        const agendamentosDia = agendamentosCache.filter(a => a.data_hora.startsWith(dataStr));

        const maxDots = 4;
        const dotsCount = Math.min(agendamentosDia.length, maxDots);
        const extraCount = agendamentosDia.length > maxDots ? agendamentosDia.length - maxDots : 0;

        const appointmentsDots = agendamentosDia.slice(0, dotsCount).map(a =>
            `<div class="appointment-dot ${a.status === 'concluido' ? 'completed' : 'pending'}"></div>`
        ).join('');

        const extraBadge = extraCount > 0
            ? `<span class="appointment-count">+${extraCount}</span>`
            : '';

        html += `
            <div class="calendar-day ${isHoje ? 'today' : ''} ${agendamentosDia.length > 0 ? 'has-appointments' : ''}" onclick="abrirModalAgendamentos('${dataStr}')">
                <span class="day-number">${dia}</span>
                <div class="day-appointments">${appointmentsDots}${extraBadge}</div>
            </div>
        `;
    }

    const totalCelulas = Math.ceil((diasNoMes + diaInicioSemana) / 7) * 7;
    const celulasRestantes = totalCelulas - (diasNoMes + diaInicioSemana);

    for (let dia = 1; dia <= celulasRestantes; dia++) {
        html += `<div class="calendar-day other-month"><span class="day-number">${dia}</span></div>`;
    }

    grid.innerHTML = html;
}

function mudarMes(delta) {
    dataAtual.setMonth(dataAtual.getMonth() + delta);
    atualizarTitulo();
    carregarAgendamentos();
}

async function carregarAgendamentos() {
    try {
        const ano = dataAtual.getFullYear();
        const mes = dataAtual.getMonth() + 1;
        const response = await fetch(`${API_BASE_URL}/api/agendamentos?ano=${ano}&mes=${mes}`);
        agendamentosCache = await response.json();
        renderizarCalendario();
    } catch (e) {
        console.error('Erro ao carregar agendamentos:', e);
    }
}

async function carregarPacientes() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/pacientes`);
        pacientesCache = await response.json();
        atualizarSelectPacientes();
    } catch (e) {
        console.error('Erro ao carregar pacientes:', e);
    }
}

function atualizarSelectPacientes() {
    const select = document.getElementById('paciente-select');
    select.innerHTML = '<option value="">Selecione uma paciente</option>' +
        pacientesCache.map(p => `<option value="${p.id}">${p.nome}</option>`).join('');
}

function abrirModalAgendamentos(data) {
    const agendamentosDia = agendamentosCache.filter(a => a.data_hora.startsWith(data));
    const modal = document.getElementById('modal-agendamentos');
    const titulo = document.getElementById('modal-data-title');
    const lista = document.getElementById('modal-agendamentos-list');

    const [ano, mes, dia] = data.split('-');
    titulo.textContent = `Agendamentos - ${dia}/${mes}/${ano}`;

    if (agendamentosDia.length === 0) {
        lista.innerHTML = `
            <div class="no-appointments">
                <i class="fa-regular fa-calendar-xmark"></i>
                <p>Sem agendamentos para esta data.</p>
            </div>
        `;
    } else {
        lista.innerHTML = agendamentosDia.map(a => `
            <div class="appointment-item" onclick="abrirModalPaciente(${a.id})">
                <div class="appointment-time">${formatarHora(a.data_hora)}</div>
                <div class="appointment-info">
                    <div class="appointment-name">${a.paciente.nome}</div>
                    <div class="appointment-desc">${a.descricao || 'Sem descrição'}</div>
                </div>
                <span class="appointment-status ${a.status}">${a.status}</span>
            </div>
        `).join('');
    }

    document.getElementById('modal-overlay').classList.add('show');
    modal.style.display = 'block';
    document.getElementById('modal-paciente').style.display = 'none';
    document.getElementById('modal-novo').style.display = 'none';
}

function abrirModalPaciente(agendamentoId) {
    const agendamento = agendamentosCache.find(a => a.id === agendamentoId);
    if (!agendamento) return;

    const p = agendamento.paciente;
    const modal = document.getElementById('modal-paciente');
    const info = document.getElementById('modal-paciente-info');

    const tc = `t${p.trimestre || 1}`;

    info.innerHTML = `
        <div class="paciente-profile">
            <div class="paciente-avatar" style="background:${avatarGradient(p.nome)}">${getInitials(p.nome)}</div>
            <div class="paciente-header-info">
                <div class="paciente-header-name">${p.nome}</div>
                <div class="paciente-header-meta">
                    ${p.idade ? `${p.idade} anos` : ''}${p.idade && p.telefone ? ' • ' : ''}${p.telefone || ''}
                </div>
            </div>
        </div>

        <div class="info-section">
            <div class="info-section-title">Gestação</div>
            <div class="info-grid">
                <div class="info-item">
                    <div class="info-label">Idade Gestacional</div>
                    <div class="info-value">
                        <span class="ig-badge ${tc}">${p.ig_semanas || '?'}s ${p.ig_dias || '0'}d</span>
                    </div>
                </div>
                <div class="info-item">
                    <div class="info-label">Trimestre</div>
                    <div class="info-value">${p.trimestre || '?'}</div>
                </div>
            </div>
        </div>

        <div class="info-section">
            <div class="info-section-title">Risco</div>
            <div class="info-item">
                <div class="info-value">
                    <span class="risk-dot ${riscoClass(p.risco)}"></span>
                    ${p.risco === 'alto' ? 'Alto Risco' : p.risco === 'medio' || p.risco === 'médio' ? 'Risco Intermediário' : 'Risco Habitual'}
                </div>
            </div>
        </div>

        <div class="info-section">
            <div class="info-section-title">Agendamento</div>
            <div class="info-grid">
                <div class="info-item">
                    <div class="info-label">Data e Hora</div>
                    <div class="info-value">${formatarData(agendamento.data_hora)} às ${formatarHora(agendamento.data_hora)}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Status</div>
                    <div class="info-value">
                        <span class="appointment-status ${agendamento.status}">${agendamento.status}</span>
                    </div>
                </div>
            </div>
            ${agendamento.descricao ? `
            <div class="info-item" style="margin-top: 12px;">
                <div class="info-label">Descrição</div>
                <div class="info-value">${agendamento.descricao}</div>
            </div>
            ` : ''}
        </div>

        <div class="form-actions">
            <button class="btn" onclick="fecharModalPaciente()">Voltar</button>
            <button class="btn btn-primary" onclick="window.location.href='../perfil/index.html?id=${agendamento.paciente_id}'">
                <i class="fa-solid fa-user"></i> Ver Perfil
            </button>
        </div>
    `;

    document.getElementById('modal-agendamentos').style.display = 'none';
    modal.style.display = 'block';
}

function fecharModalPaciente() {
    document.getElementById('modal-paciente').style.display = 'none';
    document.getElementById('modal-agendamentos').style.display = 'block';
}

function abrirModalNovoAgendamento() {
    document.getElementById('modal-overlay').classList.add('show');
    document.getElementById('modal-novo').style.display = 'block';
    document.getElementById('modal-agendamentos').style.display = 'none';
    document.getElementById('modal-paciente').style.display = 'none';

    document.getElementById('data-agendamento').value = '';
    document.getElementById('hora-agendamento').value = '';
    document.getElementById('descricao-agendamento').value = '';
}

function fecharModais() {
    document.getElementById('modal-overlay').classList.remove('show');
    document.getElementById('modal-agendamentos').style.display = 'none';
    document.getElementById('modal-paciente').style.display = 'none';
    document.getElementById('modal-novo').style.display = 'none';
}

async function salvarAgendamento(e) {
    e.preventDefault();

    const pacienteId = document.getElementById('paciente-select').value;
    const data = document.getElementById('data-agendamento').value;
    const hora = document.getElementById('hora-agendamento').value;
    const descricao = document.getElementById('descricao-agendamento').value;

    if (!pacienteId || !data || !hora) return;

    const dataHora = `${data}T${hora}:00`;

    try {
        const response = await fetch(`${API_BASE_URL}/api/agendamentos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                paciente_id: parseInt(pacienteId),
                data_hora: dataHora,
                descricao: descricao || null,
                status: 'pendente'
            })
        });

        if (response.ok) {
            fecharModais();
            carregarAgendamentos();
        } else {
            const error = await response.json();
            alert('Erro: ' + (error.detail || 'Erro ao criar agendamento'));
        }
    } catch (e) {
        console.error('Erro ao salvar agendamento:', e);
        alert('Erro ao criar agendamento');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    atualizarTitulo();
    renderizarCalendario();
    carregarAgendamentos();
    carregarPacientes();

    document.getElementById('form-novo-agendamento').addEventListener('submit', salvarAgendamento);
});
