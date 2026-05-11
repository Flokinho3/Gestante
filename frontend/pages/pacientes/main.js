const API_BASE_URL = window.location.protocol === 'file:' ? 'http://127.0.0.1:8000' : '';
    let pacientesCache = [];
    const PACIENTES_POR_PAGINA = 5;
    let paginaPacientesAtual = 1;

    function getInitials(name) {
      return String(name || '')
        .split(' ')
        .filter((_, i) => i < 2)
        .map((w) => w[0] || '')
        .join('')
        .toUpperCase();
    }

    function riscoClass(risco) {
      if (!risco) return 'low';
      const r = String(risco).toLowerCase();
      if (r === 'alto') return 'high';
      if (r === 'médio' || r === 'medio' || r === 'intermediario') return 'mid';
      return 'low';
    }

    function riscoTitle(risco) {
      if (!risco) return 'Risco habitual';
      const r = String(risco).toLowerCase();
      if (r === 'alto') return 'Alto risco';
      if (r === 'médio' || r === 'medio' || r === 'intermediario') return 'Risco intermediario';
      return 'Risco habitual';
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

    function abrirPerfilPacientePorId(pacienteId) {
      const params = new URLSearchParams({ id: pacienteId ?? '' });
      window.location.href = `../perfil/index.html?${params.toString()}`;
    }

    function filtrarPacientes(query) {
      const termo = (query || '').trim().toLowerCase();
      if (!termo) return pacientesCache;

      if (termo.startsWith('#')) {
        const criterios = termo
          .slice(1)
          .split('#')
          .map((item) => item.trim())
          .filter(Boolean);

        if (criterios.length === 0) return pacientesCache;

        return pacientesCache.filter((p) => {
          const campos = [
            p.nome,
            p.idade,
            p.telefone,
            p.ig_semanas,
            p.ig_dias,
            p.risco,
            p.trimestre,
            p.data_cadastro,
            p.observacoes,
          ]
            .filter((v) => v !== null && v !== undefined)
            .join(' ')
            .toLowerCase();

          return criterios.every((criterio) => campos.includes(criterio));
        });
      }

      return pacientesCache.filter((p) => (p.nome || '').toLowerCase().includes(termo));
    }

    function renderPacientes(pacientes) {
      const container = document.getElementById('pacientes-list');
      const paginacaoEl = document.getElementById('pacientes-pagination');
      const totalPacientes = pacientes.length;
      const totalPaginas = Math.max(1, Math.ceil(totalPacientes / PACIENTES_POR_PAGINA));
      if (paginaPacientesAtual > totalPaginas) paginaPacientesAtual = totalPaginas;

      const inicio = (paginaPacientesAtual - 1) * PACIENTES_POR_PAGINA;
      const fim = inicio + PACIENTES_POR_PAGINA;
      const pacientesPagina = pacientes.slice(inicio, fim);
      document.getElementById('pacientes-count').textContent = totalPacientes;

      if (totalPacientes === 0) {
        container.innerHTML = '<div style="padding:40px; text-align:center; color:var(--neutral-400)">Nenhuma paciente encontrada.</div>';
        paginacaoEl.innerHTML = '';
        return;
      }

      container.innerHTML = pacientesPagina.map((p) => {
        const sub = [p.idade ? `${p.idade} anos` : '', p.observacoes || ''].filter(Boolean).join(' · ');
        const tc = `t${p.trimestre || 1}`;
        return `
          <div class="patient-row" onclick="abrirPerfilPacientePorId(${p.id})">
            <div class="patient-avatar" style="background:${avatarGradient(p.nome)}">${getInitials(p.nome)}</div>
            <div class="patient-info">
              <div class="patient-name">${p.nome}</div>
              <div class="patient-sub">${sub || 'Sem informacoes'}</div>
            </div>
            <span class="ig-badge ${tc}">IG ${p.ig_semanas || '?'}s${p.ig_dias || '0'}d</span>
            <div class="risk-dot ${riscoClass(p.risco)}" title="${riscoTitle(p.risco)}"></div>
          </div>
        `;
      }).join('');

      const inicioLabel = inicio + 1;
      const fimLabel = Math.min(fim, totalPacientes);
      paginacaoEl.innerHTML = `
        <span>Mostrando ${inicioLabel}-${fimLabel} de ${totalPacientes}</span>
        <div style="display:flex; gap:8px; align-items:center">
          <button onclick="mudarPaginaPacientes(-1)" ${paginaPacientesAtual === 1 ? 'disabled' : ''} style="height:28px; padding:0 10px; border:1px solid var(--neutral-200); border-radius:var(--radius-sm); background:#fff; color:var(--neutral-600); cursor:${paginaPacientesAtual === 1 ? 'not-allowed' : 'pointer'};">Anterior</button>
          <span>Pagina ${paginaPacientesAtual}/${totalPaginas}</span>
          <button onclick="mudarPaginaPacientes(1)" ${paginaPacientesAtual === totalPaginas ? 'disabled' : ''} style="height:28px; padding:0 10px; border:1px solid var(--neutral-200); border-radius:var(--radius-sm); background:#fff; color:var(--neutral-600); cursor:${paginaPacientesAtual === totalPaginas ? 'not-allowed' : 'pointer'};">Proxima</button>
        </div>
      `;
    }

    function aplicarBuscaPacientes() {
      const query = document.getElementById('global-search')?.value || '';
      renderPacientes(filtrarPacientes(query));
    }

    function mudarPaginaPacientes(delta) {
      paginaPacientesAtual += delta;
      if (paginaPacientesAtual < 1) paginaPacientesAtual = 1;
      aplicarBuscaPacientes();
    }

    function carregarPacientes() {
      const container = document.getElementById('pacientes-list');
      container.innerHTML = '<div style="padding:40px; text-align:center; color:var(--neutral-400)"><i class="fa-solid fa-spinner fa-spin"></i> Carregando pacientes...</div>';
      fetch(`${API_BASE_URL}/api/pacientes/`)
        .then((r) => r.json())
        .then((pacientes) => {
          pacientesCache = pacientes;
          paginaPacientesAtual = 1;
          aplicarBuscaPacientes();
        })
        .catch(() => {
          container.innerHTML = '<div style="padding:40px; text-align:center; color:var(--rose-400)">Erro ao carregar pacientes.</div>';
        });
    }

    document.getElementById('global-search')?.addEventListener('input', () => {
      paginaPacientesAtual = 1;
      aplicarBuscaPacientes();
    });

    carregarPacientes();