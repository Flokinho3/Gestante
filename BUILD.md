# Build — GestanteSaúde

## Pré-requisitos

- **Node.js** v22 LTS ou superior (recomendado: v22 LTS)
- **npm** (vem com Node.js)

> ⚠️ O projeto usa `node:sqlite` (módulo SQLite nativo do Node.js).  
> Não é necessário instalar Visual Studio, Python ou qualquer compilador C++.

## Estrutura do Projeto

```
Gestante/
├── backend/          # Servidor Express.js (API)
│   ├── api/          # Rotas da API
│   ├── core/         # Config e conexão com banco
│   ├── models/       # Schemas SQL
│   ├── repositories/ # Acesso a dados
│   ├── services/     # Lógica de negócio
│   └── main.js       # Entry point
├── electron/         # Electron main process + builder config
├── frontend/         # Interface HTML/CSS/JS
│   ├── index.html    # Shell principal (sidebar + iframe)
│   ├── layout.css    # Variáveis de layout
│   └── pages/        # Páginas carregadas via iframe
├── scripts/
│   └── build.js      # Script de build automatizado
└── package.json
```

## Desenvolvimento

Iniciar o backend separadamente (para testes rápidos):

```bash
node backend/main.js
```

Iniciar o Electron em modo dev:

```bash
npm run dev
```

## Build do .exe Portátil

Para gerar o `GestanteSaude-Portable.exe`:

```bash
npm run build
```

O script `scripts/build.js` executa automaticamente:

1. **Verifica dependências do backend** — instala `node_modules` se ausente
2. **Prepara o frontend** — copia os arquivos para `build/frontend/`
3. **Limpa builds anteriores** — remove `dist/` antigo
4. **Compila o .exe** — usa `electron-builder` para gerar o portátil
5. **Exibe resumo** — mostra o caminho e tamanho do .exe

O executável será gerado em:

```
dist/GestanteSaude-Portable.exe
```

## Como funciona o frontend

O `frontend/index.html` é o shell principal contendo:

- **Sidebar** com navegação entre páginas
- **Topbar** com título e ações
- **Iframe** que carrega o conteúdo de cada página de `frontend/pages/`

Cada página em `frontend/pages/` (ex: `dashboard/index.html`, `pacientes/index.html`) é carregada dentro do iframe quando o usuário navega.

## Banco de Dados

- SQLite via `node:sqlite` (nativo do Node.js)
- Arquivo: `Documents/GestanteSaude/data/gestante.db`
- Criado automaticamente na primeira execução

## Configuração

O arquivo de configuração é gerado automaticamente em:

```
Documents/GestanteSaude/config.json
```

Para resetar as configurações, exclua este arquivo e reinicie o aplicativo.
