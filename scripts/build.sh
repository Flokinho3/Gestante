#!/bin/bash
set -e

echo "🔨 Buildando frontend..."
cd frontend && npm run build && cd ..

echo "📦 Criando diretório de build..."
mkdir -p build/frontend

echo "📦 Copiando build do frontend..."
cp -r frontend/dist/* build/frontend/

echo "🔨 Buildando Electron para Windows..."
cd electron && npx electron-builder --win --config builder.json && cd ..

echo "✅ Build completo!"
echo "   Executável em: build/electron/"