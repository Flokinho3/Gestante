const API_BASE_URL = window.location.protocol === 'file:' ? 'http://127.0.0.1:8000' : '';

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

function abrirPerfilPaciente(id) {
  window.location.href = `../perfil/index.html?id=${id}`;
}

async function carregarDados() {
  const urlParams = new URLSearchParams(window.location.search);
  const clinicaId = urlParams.get('id');

  if (!clinicaId) {
    alert('ID da clínica não fornecido.');
    window.location.href = '../clinicas/index.html';
    return;
  }

  try {
    // Carregar dados da clínica
    const resClinica = await fetch(`${API_BASE_URL}/api/unidades-saude/${clinicaId}`);
    if (!resClinica.ok) throw new Error('Clínica não encontrada');
    const clinica = await resClinica.json();

    document.getElementById('clinica-nome').textContent = clinica.nome;
    document.getElementById('clinica-avatar').textContent = getInitials(clinica.nome);
    document.getElementById('clinica-avatar').style.background = avatarGradient(clinica.nome);
    document.getElementById('v-tipo').textContent = clinica.tipo || '-';
    document.getElementById('v-telefone').textContent = clinica.telefone || '-';
    document.getElementById('v-email').textContent = clinica.email || '-';
    document.getElementById('v-endereco').textContent = clinica.endereco || '-';
    document.getElementById('v-responsavel').textContent = clinica.responsavel || '-';

    // Carregar pacientes vinculadas (usando o nome da unidade como filtro)
    const resPacientes = await fetch(`${API_BASE_URL}/api/pacientes/?unidade=${encodeURIComponent(clinica.nome)}`);
    const pacientes = await resPacientes.json();
    renderPacientes(pacientes);

  } catch (error) {
    console.error(error);
    alert('Erro ao carregar dados da unidade.');
  }
}

function renderPacientes(pacientes) {
  const container = document.getElementById('pacientes-list');
  
  if (pacientes.length === 0) {
    container.innerHTML = '<div style="padding:20px; text-align:center; color:var(--neutral-400)">Nenhuma paciente vinculada a esta unidade.</div>';
    return;
  }

  container.innerHTML = pacientes.map(p => {
    const sub = [p.idade ? `${p.idade} anos` : '', p.risco ? `${p.risco} risco` : ''].filter(Boolean).join(' · ');
    return `
      <div class="patient-row" onclick="abrirPerfilPaciente(${p.id})">
        <div class="patient-avatar" style="background:${avatarGradient(p.nome)}">${getInitials(p.nome)}</div>
        <div class="patient-info">
          <div class="patient-name">${p.nome}</div>
          <div class="patient-sub">${sub}</div>
        </div>
        <i class="fa-solid fa-chevron-right" style="color: var(--neutral-300); font-size: 12px"></i>
      </div>
    `;
  }).join('');
}

carregarDados();
