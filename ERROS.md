# Erros Conhecidos e Soluções

## 1. `Cannot read "image.png" (this model does not support image input)`

**Causa:** Este erro **não é gerado pelo projeto**. É proveniente de uma ferramenta externa de IA (extensão de VS Code, CLI tipo opencode/claude, etc.) que está tentando processar uma imagem com um modelo que não suporta entrada visual.

**Solução:** Ignorar ou desativar a ferramenta de IA durante o build.

---

## 2. `Falha ao iniciar o backend na porta XXXXX`

**Causa:** O servidor backend (Express.js) não conseguiu iniciar a tempo. Geralmente causado por:

### 2.1 Módulo nativo incompatível (`better-sqlite3`)

```
Error: The module '...better_sqlite3.node' was compiled against a different Node.js version
using NODE_MODULE_VERSION 127. This version of Node.js requires NODE_MODULE_VERSION 141.
```

**Causa:** O `better-sqlite3` depende de um binário nativo (`.node`) compilado para uma versão específica do Node.js. Haviam dois cenários de incompatibilidade:

- **Sistema (Node.js v25.9.0):** NODE_MODULE_VERSION 141 — sem prebuild disponível
- **Electron 42 (Node.js v24.15.0):** NODE_MODULE_VERSION diferente — sem prebuild disponível
- Compilar de fonte exige **Visual Studio com workload "Desktop development with C++"**

**Solução:** Substituir `better-sqlite3` por `node:sqlite` (módulo SQLite nativo do Node.js, zero dependências externas).

**Arquivos modificados:**
- `backend/core/database.js` — `better-sqlite3` → `node:sqlite`
- `backend/package.json` — removeu `better-sqlite3` das dependências
- `scripts/build.js` — removeu verificação/instalação de binário nativo

### 2.2 Frontend dentro do ASAR (inacessível ao backend)

**Causa:** No Electron, o frontend estava dentro do `app.asar` (via `files` no `builder.json`). O processo do backend é iniciado com `ELECTRON_RUN_AS_NODE=1`, que não tem suporte a ASAR. O diretório `build/frontend/` não era encontrado.

**Solução:** Mover o frontend para `extraResources` no `electron/builder.json`, que coloca os arquivos fora do ASAR no sistema de arquivos real.

**Arquivos modificados:**
- `electron/builder.json` — `build/frontend` movido de `files` para `extraResources`
- `backend/main.js` — caminho do frontend atualizado

---

## 3. Página em branco no Electron

**Causa provável:** Uma das causas acima (backend não iniciou ou frontend não encontrado).

**Solução:** Verificar os logs no terminal para identificar qual erro ocorreu.
