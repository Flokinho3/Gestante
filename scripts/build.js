#!/usr/bin/env node
const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BACKEND = path.join(ROOT, 'backend');
const FRONTEND = path.join(ROOT, 'frontend');
const BUILD_DIR = path.join(ROOT, 'build');
const BUILD_FRONTEND = path.join(BUILD_DIR, 'frontend');
const BUILD_ELECTRON = path.join(ROOT, 'dist');
const LOADER_SRC = path.join(ROOT, 'electron', 'loader.cs');
const CORE_EXE = 'GestanteSaude-Core.exe';
const LOADER_EXE = 'GestanteSaude.exe';

const COLORS = {
  reset: '\x1b[0m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  bold: '\x1b[1m',
};

function log(msg, color = 'cyan') {
  console.log(`${COLORS[color]}${msg}${COLORS.reset}`);
}

function step(title) {
  console.log('');
  log(`==> ${title}`, 'bold');
}

function run(cmd, args, opts = {}) {
  const result = spawnSync(cmd, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    cwd: opts.cwd || ROOT,
    env: { ...process.env, ...(opts.env || {}) },
  });
  if (result.status !== 0) {
    log(`Falha ao executar: ${cmd} ${args.join(' ')}`, 'red');
    process.exit(result.status || 1);
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function rimraf(target) {
  if (!fs.existsSync(target)) return;
  fs.rmSync(target, { recursive: true, force: true });
}

async function rimrafRetry(target, label) {
  if (!fs.existsSync(target)) return;
  const attempts = 5;
  for (let i = 0; i < attempts; i++) {
    try {
      fs.rmSync(target, { recursive: true, force: true });
      return;
    } catch (err) {
      if (i === attempts - 1) {
        log(`Não foi possível remover ${label || target}.`, 'red');
        log(`Motivo: ${err.message}`, 'red');
        log('', 'red');
        log('O arquivo provavelmente está em uso. Tente:', 'yellow');
        log('  1) Fechar o GestanteSaude (se estiver aberto)', 'yellow');
        log('  2) Encerrar processos no Gerenciador de Tarefas', 'yellow');
        log('  3) Aguardar o antivírus terminar a varredura', 'yellow');
        throw err;
      }
      log(`Arquivo travado, tentando novamente em 2s... (${i + 1}/${attempts})`, 'yellow');
      await sleep(2000);
    }
  }
}

function killRunningExe(exeName) {
  if (process.platform !== 'win32') return;
  try {
    spawnSync('taskkill', ['/F', '/IM', exeName, '/T'], {
      stdio: 'ignore',
      shell: true,
    });
  } catch {
    // ignore
  }
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

function prepareIcon() {
  step('Preparando ícone do aplicativo');
  const pngSrc = path.join(ROOT, 'Baner.png');
  if (!fs.existsSync(pngSrc)) {
    log('Baner.png não encontrado. Usando ícone padrão do Electron.', 'yellow');
    return false;
  }

  const iconPng = path.join(BUILD_DIR, 'icon.png');
  const iconIco = path.join(BUILD_DIR, 'icon.ico');
  fs.mkdirSync(BUILD_DIR, { recursive: true });
  fs.copyFileSync(pngSrc, iconPng);

  try {
    const psScript = path.join(ROOT, 'scripts', 'build-utils.ps1');
    execSync(
      `powershell -ExecutionPolicy Bypass -File "${psScript}" -SourcePng "${pngSrc}" -OutputIco "${iconIco}"`,
      { stdio: 'pipe' }
    );
    if (fs.existsSync(iconIco)) {
      log(`Ícone gerado: ${path.relative(ROOT, iconIco)}`, 'green');
      return true;
    }
  } catch (e) {
    // fallback: just use PNG
  }

  log('Usando PNG como ícone (electron-builder converte automaticamente).', 'yellow');
  return true;
}

function createShortcut() {
  if (process.platform !== 'win32') return;
  step('Criando atalho na área de trabalho');
  const portablePath = path.join(BUILD_ELECTRON, 'GestanteSaude-Portable.exe');
  if (!fs.existsSync(portablePath)) {
    log(`Portable não encontrado: ${portablePath}`, 'yellow');
    return;
  }

  const iconPath = path.join(ROOT, 'Baner.png');

  try {
    const psScript = path.join(ROOT, 'scripts', 'build-utils.ps1');
    execSync(
      `powershell -ExecutionPolicy Bypass -File "${psScript}" -TargetExe "${portablePath}" -ShortcutName "GestanteSaude" -IconPath "${iconPath}"`,
      { stdio: 'pipe' }
    );
    const desktop = require('os').homedir() + '\\Desktop';
    log(`Atalho criado: ${desktop}\\GestanteSaude.lnk`, 'green');
  } catch (e) {
    log(`Não foi possível criar atalho: ${e.message}`, 'yellow');
  }
}

function ensureBackendDeps() {
  step('Verificando dependências do backend');
  const nodeModules = path.join(BACKEND, 'node_modules');
  if (!fs.existsSync(nodeModules)) {
    log('node_modules ausente. Instalando...', 'yellow');
    run('npm', ['install'], { cwd: BACKEND });
  } else {
    log('node_modules já existe.', 'green');
  }
}

function prepareFrontend() {
  step('Preparando arquivos do frontend');
  rimraf(BUILD_FRONTEND);
  fs.mkdirSync(BUILD_FRONTEND, { recursive: true });

  const dist = path.join(FRONTEND, 'dist');
  if (fs.existsSync(path.join(dist, 'index.html'))) {
    log('Usando frontend/dist (build do Vite).', 'green');
    copyDir(dist, BUILD_FRONTEND);
    return;
  }

  log('frontend/dist não encontrado. Copiando assets crus.', 'yellow');
  const indexHtml = path.join(FRONTEND, 'index.html');
  if (fs.existsSync(indexHtml)) {
    fs.copyFileSync(indexHtml, path.join(BUILD_FRONTEND, 'index.html'));
  }
  const layoutCss = path.join(FRONTEND, 'layout.css');
  if (fs.existsSync(layoutCss)) {
    fs.copyFileSync(layoutCss, path.join(BUILD_FRONTEND, 'layout.css'));
  }
  const pages = path.join(FRONTEND, 'pages');
  if (fs.existsSync(pages)) {
    copyDir(pages, path.join(BUILD_FRONTEND, 'pages'));
  }
  log('Frontend pronto.', 'green');
}

function findCsc() {
  if (process.platform !== 'win32') return null;
  const base = process.env.windir || 'C:\\Windows';
  const versions = ['v4.0.30319', 'v3.5', 'v2.0.50727'];
  for (const ver of versions) {
    const p = path.join(base, 'Microsoft.NET', 'Framework64', ver, 'csc.exe');
    if (fs.existsSync(p)) return p;
    const p32 = path.join(base, 'Microsoft.NET', 'Framework', ver, 'csc.exe');
    if (fs.existsSync(p32)) return p32;
  }
  return null;
}

function compileLoader() {
  step('Compilando loader nativo (C#)');
  const csc = findCsc();
  if (!csc) {
    log('Compilador C# não encontrado. Usando apenas Electron direto.', 'yellow');
    return false;
  }

  const outDir = path.join(BUILD_DIR);
  fs.mkdirSync(outDir, { recursive: true });
  const outExe = path.join(outDir, LOADER_EXE);

  try {
    execSync(
      `"${csc}" -target:winexe -nologo -out:"${outExe}" -reference:System.Windows.Forms.dll -reference:System.Drawing.dll "${LOADER_SRC}"`,
      { stdio: 'inherit' }
    );
  } catch (e) {
    // csc may return non-zero on some systems even on success; check the output file instead
  }

  if (!fs.existsSync(outExe)) {
    log('Falha ao compilar loader C#.', 'red');
    return false;
  }

  const sizeKb = (fs.statSync(outExe).size / 1024).toFixed(0);
  log(`Loader compilado: ${path.relative(ROOT, outExe)} (${sizeKb} KB)`, 'green');
  return true;
}

async function cleanElectronBuild() {
  step('Limpando build anterior do Electron');
  killRunningExe(LOADER_EXE);
  killRunningExe(CORE_EXE);
  killRunningExe('GestanteSaude-Portable.exe');
  await sleep(500);
  await rimrafRetry(path.join(BUILD_ELECTRON, 'win-unpacked'), 'win-unpacked/');
  await rimrafRetry(path.join(BUILD_ELECTRON, CORE_EXE), CORE_EXE);
  await rimrafRetry(path.join(BUILD_ELECTRON, LOADER_EXE), LOADER_EXE);
  rimraf(path.join(BUILD_ELECTRON, 'builder-debug.yml'));
  log('Pronto.', 'green');
}

function buildElectron() {
  step('Compilando core Electron com electron-builder');
  run('npx', ['electron-builder', '--win', 'portable', '--config', 'electron/builder.json'], {
    env: { CSC_IDENTITY_AUTO_DISCOVERY: 'false' },
  });
}

function assembleLauncher() {
  step('Montando lançador final');
  const coreExe = path.join(BUILD_ELECTRON, CORE_EXE);
  if (!fs.existsSync(coreExe)) {
    log(`Core não encontrado: ${coreExe}`, 'red');
    return false;
  }

  const loaderExe = path.join(BUILD_DIR, LOADER_EXE);
  if (!fs.existsSync(loaderExe)) {
    log('Loader não compilado. Copiando core como executável principal.', 'yellow');
    fs.copyFileSync(coreExe, path.join(BUILD_ELECTRON, LOADER_EXE));
    return;
  }

  const destLoader = path.join(BUILD_ELECTRON, LOADER_EXE);
  fs.copyFileSync(loaderExe, destLoader);
  log(`Lançador nativo: ${path.relative(ROOT, destLoader)}`, 'green');
  log(`Core Electron:   ${path.relative(ROOT, coreExe)}`, 'cyan');
}

function summary() {
  console.log('');
  log('===================================', 'bold');
  log('  Build concluído!', 'green');
  log('===================================', 'bold');

  const launcherPath = path.join(BUILD_ELECTRON, LOADER_EXE);
  const corePath = path.join(BUILD_ELECTRON, CORE_EXE);

  if (fs.existsSync(launcherPath)) {
    const size = (fs.statSync(launcherPath).size / 1024 / 1024).toFixed(1);
    log(`Lançador:       ${launcherPath}`, 'cyan');
    log(`Tamanho:        ${size} MB`, 'cyan');
  }
  if (fs.existsSync(corePath)) {
    const size = (fs.statSync(corePath).size / 1024 / 1024).toFixed(1);
    log(`Core Electron:  ${corePath}`, 'cyan');
    log(`Tamanho:        ${size} MB`, 'cyan');
  }

  console.log('');
  log('Execute GestanteSaude.exe para iniciar com tela de loading.', 'green');
  log('Execute GestanteSaude-Core.exe para pular o loading.', 'yellow');
  console.log('');
  log('Na primeira execução, o app criará:', 'yellow');
  log('  Documents/GestanteSaude/config.json', 'yellow');
  log('  Documents/GestanteSaude/data/gestante.db', 'yellow');
}

async function main() {
  log(`GestanteSaude — build portátil`, 'bold');
  log(`Plataforma: ${process.platform} (${process.arch})`, 'cyan');
  log(`Node: ${process.version}`, 'cyan');

  ensureBackendDeps();
  prepareFrontend();
  prepareIcon();
  await cleanElectronBuild();
  compileLoader();
  buildElectron();
  assembleLauncher();
  createShortcut();
  summary();
}

main().catch((err) => {
  log(`Erro: ${err.message}`, 'red');
  process.exit(1);
});
