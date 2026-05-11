function fallback(value, alt = '-') {
    return value && String(value).trim() ? value : alt;
  }

  function initials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    return parts.slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '--';
  }

  function formatLabel(key) {
    return key
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function formatValue(value) {
    if (value === null || value === undefined || value === '') return '-';
    if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
    return String(value);
  }

  function renderQuestionario(questionario) {
    const container = document.getElementById('questionario-list');
    const entries = Object.entries(questionario || {});
    if (entries.length === 0) {
      container.innerHTML = `
        <div class="questionario-item">
          <div class="questionario-label">Status</div>
          <div class="questionario-value">Sem dados de questionário.</div>
        </div>
      `;
      return;
    }

    container.innerHTML = entries.map(([k, v]) => `
      <div class="questionario-item">
        <div class="questionario-label">${formatLabel(k)}</div>
        <div class="questionario-value">${formatValue(v)}</div>
      </div>
    `).join('');
  }

  async function carregarPerfil() {
    const API_BASE_URL = window.location.protocol === 'file:' ? 'http://127.0.0.1:8000' : '';
    const params = new URLSearchParams(window.location.search);
    const pacienteId = params.get('id');
    if (!pacienteId) {
      alert('ID da paciente não informado.');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/pacientes/${pacienteId}`);
      if (!response.ok) throw new Error('Falha ao carregar paciente');
      const paciente = await response.json();

      document.getElementById('paciente-nome').textContent = fallback(paciente.nome, 'Paciente sem nome');
      document.getElementById('paciente-avatar').textContent = initials(paciente.nome);
      document.getElementById('paciente-sub').textContent = `IG ${fallback(paciente.ig_semanas, '?')}s${fallback(paciente.ig_dias, '0')}d`;
      document.getElementById('v-id').textContent = fallback(paciente.id);
      document.getElementById('v-idade').textContent = paciente.idade ? `${paciente.idade} anos` : '-';
      document.getElementById('v-telefone').textContent = fallback(paciente.telefone);
      document.getElementById('v-ig').textContent = `IG ${fallback(paciente.ig_semanas, '?')}s${fallback(paciente.ig_dias, '0')}d`;
      document.getElementById('v-risco').textContent = fallback(paciente.risco);
      document.getElementById('v-trimestre').textContent = paciente.trimestre ? `${paciente.trimestre}º trimestre` : '-';
      document.getElementById('v-observacoes').textContent = fallback(paciente.observacoes, 'Sem observações');
      renderQuestionario(paciente.questionario);
    } catch (err) {
      alert('Não foi possível carregar o perfil da paciente.');
    }
  }

  carregarPerfil();