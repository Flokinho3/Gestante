const totalSteps = 5;
let currentStep = 1;
let formData = {};
let clinicasCache = [];
const API_BASE_URL = window.location.protocol === 'file:' ? 'http://127.0.0.1:8000' : '';

// --- List View Logic ---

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

async function carregarClinicas() {
  const container = document.getElementById('clinicas-list');
  try {
    const response = await fetch(`${API_BASE_URL}/api/unidades-saude/`);
    const clinicas = await response.json();
    clinicasCache = clinicas;
    renderClinicas(clinicas);
  } catch (error) {
    container.innerHTML = '<div style="padding:40px; text-align:center; color:var(--rose-400)">Erro ao carregar unidades de saúde.</div>';
  }
}

function abrirPerfilClinica(id) {
  window.location.href = `../clinica-perfil/index.html?id=${id}`;
}

function renderClinicas(clinicas) {
  const container = document.getElementById('clinicas-list');
  document.getElementById('clinicas-count').textContent = clinicas.length;

  if (clinicas.length === 0) {
    container.innerHTML = '<div style="padding:40px; text-align:center; color:var(--neutral-400)">Nenhuma unidade de saúde encontrada.</div>';
    return;
  }

  container.innerHTML = clinicas.map((c) => {
    const sub = [c.tipo, c.endereco].filter(Boolean).join(' · ');
    return `
      <div class="patient-row" onclick="abrirPerfilClinica(${c.id})">
        <div class="patient-avatar" style="background:${avatarGradient(c.nome)}">${getInitials(c.nome)}</div>
        <div class="patient-info">
          <div class="patient-name">${c.nome}</div>
          <div class="patient-sub">${sub || 'Sem informações'}</div>
        </div>
        <div class="patient-sub" style="font-size: 11px; color: var(--neutral-400)">${c.telefone || ''}</div>
      </div>
    `;
  }).join('');
}

function filtrarClinicas(query) {
  const termo = (query || '').trim().toLowerCase();
  if (!termo) return clinicasCache;
  return clinicasCache.filter((c) => 
    (c.nome || '').toLowerCase().includes(termo) || 
    (c.tipo || '').toLowerCase().includes(termo) ||
    (c.endereco || '').toLowerCase().includes(termo)
  );
}

// --- Wizard Logic ---

function showWizard() {
  document.getElementById('clinicas-list-view').style.display = 'none';
  document.getElementById('clinicas-wizard-view').style.display = 'block';
  currentStep = 1;
  formData = {};
  // Reset fields
  document.querySelectorAll('.step input, .step select').forEach(i => i.value = '');
  updateProgress();
}

function hideWizard(refresh = false) {
  document.getElementById('clinicas-wizard-view').style.display = 'none';
  document.getElementById('clinicas-list-view').style.display = 'block';
  if (refresh) carregarClinicas();
}

function updateProgress() {
  const pct = Math.min((currentStep / totalSteps) * 100, 100);
  document.getElementById('progressFill').style.width = pct + '%';
  document.getElementById('stepNum').textContent = currentStep;
  const wizardNav = document.querySelector('.wizard-nav');
  
  document.querySelectorAll('.step').forEach(s => s.style.display = 'none');
  const currentEl = document.querySelector(`.step[data-step="${currentStep}"]`);
  if (currentEl) currentEl.style.display = 'block';

  if (currentStep === 6) {
    wizardNav.style.display = 'none';
    return;
  }
  wizardNav.style.display = 'flex';
  
  document.getElementById('btnBack').style.display = currentStep > 1 ? 'flex' : 'none';
  
  const btnNext = document.getElementById('btnNext');
  if (currentStep === totalSteps) {
    btnNext.innerHTML = 'Cadastrar <i class="fa-solid fa-check"></i>';
    btnNext.onclick = submitForm;
  } else {
    btnNext.innerHTML = 'Próximo <i class="fa-solid fa-arrow-right"></i>';
    btnNext.onclick = nextStep;
  }

  if (currentStep === 5) {
    updateSummary();
  }
}

function nextStep() {
  if (validateStep()) {
    saveStepData();
    if (currentStep < totalSteps) {
      currentStep++;
      updateProgress();
    }
  }
}

function prevStep() {
  if (currentStep > 1) {
    currentStep--;
    updateProgress();
  }
}

function saveStepData() {
  const step = document.querySelector(`.step[data-step="${currentStep}"]`);
  if (step) {
    step.querySelectorAll('input, select').forEach(input => {
      formData[input.id] = input.value;
    });
  }
}

function validateStep() {
  const step = document.querySelector(`.step[data-step="${currentStep}"]`);
  if (!step) return true;
  const required = step.querySelectorAll('[required]');
  for (let input of required) {
    if (!input.value) {
      input.focus();
      return false;
    }
  }
  return true;
}

function updateSummary() {
  const grid = document.getElementById('summaryGrid');
  const fields = [
    ['nome', 'Nome da Unidade'],
    ['tipo', 'Tipo'],
    ['endereco', 'Endereço'],
    ['telefone', 'Telefone'],
    ['email', 'E-mail'],
    ['responsavel', 'Responsável'],
  ];
  
  grid.innerHTML = fields.map(([id, label]) => `
    <div class="summary-item">
      <div class="label">${label}</div>
      <div class="value">${formData[id] || '-'}</div>
    </div>
  `).join('');
}

async function submitForm() {
  saveStepData();
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/unidades-saude/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      const detail = errorBody.detail || 'Falha ao cadastrar unidade de saúde.';
      throw new Error(detail);
    }

    currentStep = 6;
    updateProgress();
  } catch (error) {
    alert(`Erro ao salvar no banco: ${error.message}`);
  }
}

// --- Initialization ---

document.getElementById('clinica-search')?.addEventListener('input', (e) => {
  renderClinicas(filtrarClinicas(e.target.value));
});

// Start by loading the list
carregarClinicas();
