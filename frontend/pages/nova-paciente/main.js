const totalSteps = 12;
let currentStep = 1;
const formData = {};
const API_BASE_URL = window.location.protocol === 'file:' ? 'http://127.0.0.1:8000' : '';
const isEmbedded = new URLSearchParams(window.location.search).get('embed') === '1';

if (isEmbedded) {
  document.documentElement.classList.add('embed-mode');
}

function updateProgress() {
  const pct = Math.min((currentStep / totalSteps) * 100, 100);
  document.getElementById('progressFill').style.width = pct + '%';
  document.getElementById('stepNum').textContent = currentStep;
  const wizardNav = document.querySelector('.wizard-nav');
  
  document.querySelectorAll('.step').forEach(s => s.style.display = 'none');
  const currentEl = document.querySelector(`.step[data-step="${currentStep}"]`);
  currentEl.style.display = 'block';

  if (currentStep === 13) {
    wizardNav.style.display = 'none';
    return;
  }
  wizardNav.style.display = 'flex';
  
  currentEl.querySelectorAll('.checkbox-option').forEach(opt => {
    const cb = opt.querySelector('input[type="checkbox"]');
    if (cb && cb.checked) opt.classList.add('selected');
    else opt.classList.remove('selected');
  });
  
  document.getElementById('btnBack').style.display = currentStep > 1 ? 'flex' : 'none';
  
  const btnNext = document.getElementById('btnNext');
  if (currentStep === totalSteps) {
    btnNext.innerHTML = 'Cadastrar <i class="fa-solid fa-check"></i>';
    btnNext.onclick = submitForm;
  } else if (currentStep === 12) {
    btnNext.innerHTML = 'Revisar <i class="fa-solid fa-arrow-right"></i>';
    updateSummary();
  } else {
    btnNext.innerHTML = 'Próximo <i class="fa-solid fa-arrow-right"></i>';
    btnNext.onclick = nextStep;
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

function selectRadio(el, field, value) {
  const radio = el.querySelector('input[type="radio"]');
  if (radio) radio.checked = true;
  el.closest('.radio-group').querySelectorAll('.radio-option').forEach(o => o.classList.remove('selected'));
  el.classList.add('selected');
  formData[field] = value;
  
  if (field === 'inicio_pre_natal_antes_12s') {
    document.getElementById('cond_inicio_pre_natal').classList.toggle('show', value === true);
  }
  if (field === 'estratificacao') {
    document.getElementById('cond_estratificacao').classList.toggle('show', value === true);
  }
  if (field === 'ja_ganhou_crianca') {
    document.getElementById('cond_ja_ganhou').classList.toggle('show', value === true);
  }
  if (field === 'ganhou_kit') {
    document.getElementById('cond_kit').classList.toggle('show', value === true);
  }
  if (field === 'agendar_avaliacao') {
    document.getElementById('cond_agendamento').classList.toggle('show', value === true);
  }
}

function toggleCheck(el) {
  const cb = el.querySelector('input[type="checkbox"]');
  if (cb) {
    cb.checked = !cb.checked;
  }
  el.classList.toggle('selected');
}

function saveStepData() {
  document.querySelector(`.step[data-step="${currentStep}"]`).querySelectorAll('input, select').forEach(input => {
    if (input.type === 'radio') return;
    if (input.type === 'checkbox') {
      formData[input.id] = input.checked;
      return;
    }
    formData[input.id] = input.value;
  });
}

function validateStep() {
  const step = document.querySelector(`.step[data-step="${currentStep}"]`);
  const required = step.querySelectorAll('[required]');
  for (let input of required) {
    if (input.closest('.conditional-field') && !input.closest('.conditional-field').classList.contains('show')) continue;
    if (input.type === 'radio' && !input.checked) continue;
    if (!input.value && !input.checked) {
      input.focus();
      return false;
    }
  }
  const radioGroups = step.querySelectorAll('.radio-group');
  for (let group of radioGroups) {
    if (!group.querySelector('.radio-option.selected')) {
      return false;
    }
  }
  return true;
}

function updateSummary() {
  const grid = document.getElementById('summaryGrid');
  const fields = [
    ['nome_gestante', 'Nome'],
    ['unidade_saude', 'Unidade'],
    ['consultas_pre_natal', 'Consultas Pré-natal'],
    ['dum', 'DUM'],
    ['dpp', 'DPP'],
  ];
  
  grid.innerHTML = fields.map(([id, label]) => `
    <div class="summary-item">
      <div class="label">${label}</div>
      <div class="value">${formData[id] || '-'}</div>
    </div>
  `).join('');
}

function calcularSemanasIG(dum) {
  if (!dum) return null;
  const dumDate = new Date(dum + 'T00:00:00');
  if (Number.isNaN(dumDate.getTime())) return null;
  const now = new Date();
  const diffMs = now.getTime() - dumDate.getTime();
  if (diffMs < 0) return null;
  return Math.floor(diffMs / (1000 * 60 * 60 * 24 * 7));
}

function montarPayloadPaciente() {
  const nome = (formData.nome_gestante || '').trim();
  const semanasIG = calcularSemanasIG(formData.dum);
  const trimestre = semanasIG == null ? null : (semanasIG <= 12 ? 1 : (semanasIG <= 27 ? 2 : 3));
  const risco = formData.estratificacao === true ? 'alto' : 'baixo';

  return {
    nome,
    ig_semanas: semanasIG,
    ig_dias: 0,
    trimestre,
    risco,
    observacoes: formData.unidade_saude || null,
    questionario: formData,
  };
}

async function submitForm() {
  if (formData.ganhou_kit === true) {
    const kitMp = document.getElementById('kit_mp').checked;
    const kitFm = document.getElementById('kit_fm').checked;
    if (!kitMp && !kitFm) {
      alert('Selecione pelo menos um tipo de KIT.');
      currentStep = 10;
      updateProgress();
      return;
    }
  }

  saveStepData();
  const payload = montarPayloadPaciente();
  if (!payload.nome) {
    alert('Informe o nome da gestante antes de cadastrar.');
    currentStep = 1;
    updateProgress();
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/pacientes/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      const detail = errorBody.detail || 'Falha ao cadastrar paciente.';
      throw new Error(detail);
    }

    currentStep = 13;
    updateProgress();
  } catch (error) {
    alert(`Erro ao salvar no banco: ${error.message}`);
  }
}

document.getElementById('metodo_preventivo').addEventListener('change', function() {
  document.getElementById('cond_metodo').classList.toggle('show', this.value === 'Outros');
});

document.getElementById('quantidade_filhos').addEventListener('input', function() {
  document.getElementById('cond_filhos').classList.toggle('show', parseInt(this.value) > 0);
});

async function carregarUnidadesSaude() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/unidades-saude/`);
    const unidades = await response.json();
    
    const selects = [
      document.getElementById('unidade_saude'),
      document.getElementById('plano_parto_entregue_por_unidade')
    ];

    selects.forEach(select => {
      if (!select) return;
      
      // Preservar a primeira opção (Selecione... ou Nao cadastrado)
      const firstOption = select.options[0];
      const currentValue = select.value;
      select.innerHTML = '';
      select.appendChild(firstOption);

      unidades.forEach(u => {
        const option = document.createElement('option');
        option.value = u.nome;
        option.textContent = u.nome;
        select.appendChild(option);
      });

      // Restaurar valor se necessário (especialmente para o padrão "Nao cadastrado")
      if (currentValue) select.value = currentValue;

      // Implementar filtro de teclado customizado
      select.addEventListener('keydown', (e) => {
        if (e.key.length === 1 && e.key.match(/[a-z0-9]/i)) {
          e.preventDefault();
          const char = e.key.toLowerCase();
          
          // Encontrar a melhor opção ignorando prefixos comuns
          const prefixes = ['ubs', 'upa', 'ama', 'ps', 'hospital', 'unidade'];
          let bestMatchIndex = -1;
          
          for (let i = 1; i < select.options.length; i++) {
            let text = select.options[i].textContent.toLowerCase();
            
            // Remover prefixos para o teste do filtro
            let cleanText = text;
            for (const p of prefixes) {
              if (cleanText.startsWith(p + ' ')) {
                cleanText = cleanText.replace(p + ' ', '').trim();
                break;
              }
            }
            
            if (cleanText.startsWith(char)) {
              bestMatchIndex = i;
              break;
            }
          }
          
          if (bestMatchIndex !== -1) {
            select.selectedIndex = bestMatchIndex;
            // Disparar evento de mudança se necessário
            select.dispatchEvent(new Event('change'));
          }
        }
      });
    });
  } catch (error) {
    console.error('Erro ao carregar unidades de saúde:', error);
  }
}

const today = new Date().toISOString().split('T')[0];
document.getElementById('dum').setAttribute('max', today);
document.getElementById('dpp').setAttribute('min', today);
document.getElementById('proxima_avaliacao').setAttribute('min', today);
carregarUnidadesSaude();
updateProgress();
