#!/usr/bin/env node
/**
 * Script de Fallback Inteligente: Antigravity <-> Gemini API (.env.local)
 *
 * Uso no terminal ou pelo Agente:
 *   npm run gemini -- "Crie o componente X seguindo o design system"
 *   npm run gemini -- --file src/app/page.tsx "Refatore este componente"
 *   npm run gemini -- --file src/app/page.tsx --write src/app/page.tsx "Adicione loading state"
 *   npm run gemini:status
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const ENV_PATH = path.join(ROOT_DIR, '.env.local');
const STATE_DIR = path.join(ROOT_DIR, '.next', 'cache');
const STATE_FILE = path.join(STATE_DIR, 'gemini-fallback-state.json');

function loadEnvLocal() {
  const env = { ...process.env };
  if (fs.existsSync(ENV_PATH)) {
    const content = fs.readFileSync(ENV_PATH, 'utf-8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      env[key] = val;
    }
  }
  return env;
}

function getFallbackState(retryMinutes = 30) {
  if (!fs.existsSync(STATE_FILE)) {
    return { mode: 'antigravity_internal', activatedAt: null, retryAt: null };
  }
  try {
    const data = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8'));
    if (data.mode === 'external_api_fallback' && data.retryAt) {
      if (Date.now() >= new Date(data.retryAt).getTime()) {
        // Janela de espera expirou: sinaliza retorno automático aos modelos internos do Antigravity
        const restored = {
          mode: 'antigravity_internal',
          activatedAt: null,
          retryAt: null,
          lastRestoredAt: new Date().toISOString(),
        };
        saveFallbackState(restored);
        console.log(
          '🔄 [Transição Automática] O tempo de espera da cota interna expirou. Retornando o status para os modelos internos do Antigravity!'
        );
        return restored;
      }
    }
    return data;
  } catch {
    return { mode: 'antigravity_internal', activatedAt: null, retryAt: null };
  }
}

function saveFallbackState(state) {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

function loadProjectRulesContext() {
  const rulesFiles = ['CLAUDE.md', 'docs/AGENTS.md'];
  const chunks = [];
  for (const rel of rulesFiles) {
    const full = path.join(ROOT_DIR, rel);
    if (fs.existsSync(full)) {
      chunks.push(`--- ARQUIVO DE REGRA: ${rel} ---\n${fs.readFileSync(full, 'utf-8')}`);
    }
  }
  return chunks.join('\n\n');
}

async function callGeminiApi({ apiKey, model, systemInstruction, prompt }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const body = {
    system_instruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.2,
    },
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`HTTP ${response.status} (${model}): ${errText}`);
  }

  const data = await response.json();
  const text =
    data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  return text;
}

function stripMarkdownCodeFence(text) {
  const trimmed = text.trim();
  const match = trimmed.match(/^```[a-zA-Z0-9_-]*\n([\s\S]*?)\n```$/);
  return match ? match[1] : text;
}

async function main() {
  const env = loadEnvLocal();
  const apiKey = env.GEMINI_API_KEY;
  const primaryModel = env.GEMINI_MODEL_PRIMARY || 'gemini-2.5-pro';
  const fastModel = env.GEMINI_MODEL_FAST || 'gemini-2.5-flash';
  const retryMinutes = Number(env.ANTIGRAVITY_QUOTA_RETRY_MINUTES || 30);

  const args = process.argv.slice(2);

  if (args.includes('--status')) {
    const state = getFallbackState(retryMinutes);
    const keyConfigured =
      Boolean(apiKey) && apiKey !== 'COLE_SUA_NOVA_CHAVE_AQUI';
    console.log('=== Status de Modelos (Antigravity <-> Gemini API) ===');
    console.log(`Modo Atual       : ${state.mode === 'antigravity_internal' ? '🟢 Modelos Internos Antigravity (Prioritário)' : '🟡 Fallback Gemini API Externa (.env.local)'}`);
    console.log(`Chave configurada: ${keyConfigured ? '✅ Sim (.env.local)' : '⚠️ Pendente (cole sua chave em .env.local)'}`);
    console.log(`Modelo Primário  : ${primaryModel}`);
    console.log(`Modelo Rápido    : ${fastModel}`);
    if (state.retryAt) {
      console.log(`Retorno previsto : ${new Date(state.retryAt).toLocaleString('pt-BR')}`);
    }
    process.exit(0);
  }

  if (args.includes('--restore-internal')) {
    saveFallbackState({
      mode: 'antigravity_internal',
      activatedAt: null,
      retryAt: null,
      lastRestoredAt: new Date().toISOString(),
    });
    console.log('🟢 Modo restaurado para os modelos internos do Antigravity.');
    process.exit(0);
  }

  if (!apiKey || apiKey === 'COLE_SUA_NOVA_CHAVE_AQUI') {
    console.error(
      '❌ Erro: GEMINI_API_KEY ainda não foi configurada em .env.local.\nAbra o arquivo .env.local e substitua "COLE_SUA_NOVA_CHAVE_AQUI" pela sua nova chave.'
    );
    process.exit(1);
  }

  const files = [];
  let writeTarget = null;
  let useFast = false;
  const promptParts = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--file' || arg === '-f') {
      files.push(args[++i]);
    } else if (arg === '--write' || arg === '-w') {
      writeTarget = args[++i];
    } else if (arg === '--fast') {
      useFast = true;
    } else if (arg === '--activate-fallback') {
      // Apenas marca estado ativo
    } else {
      promptParts.push(arg);
    }
  }

  // Registra que entramos em fallback e agenda checagem de retorno aos modelos internos
  const now = new Date();
  const retryAt = new Date(now.getTime() + retryMinutes * 60 * 1000);
  saveFallbackState({
    mode: 'external_api_fallback',
    activatedAt: now.toISOString(),
    retryAt: retryAt.toISOString(),
  });

  const userPrompt = promptParts.join(' ').trim();
  if (!userPrompt) {
    console.log('Uso: npm run gemini -- [--file caminho] [--write destino] "Seu pedido aqui"');
    process.exit(0);
  }

  let fileContext = '';
  for (const f of files) {
    const fullPath = path.resolve(ROOT_DIR, f);
    if (fs.existsSync(fullPath)) {
      fileContext += `\n\n--- CONTEÚDO DO ARQUIVO: ${f} ---\n${fs.readFileSync(fullPath, 'utf-8')}`;
    } else {
      console.warn(`⚠️ Aviso: Arquivo não encontrado (${f})`);
    }
  }

  const systemInstruction = [
    'Você é o engenheiro sênior de desenvolvimento do projeto Dondoquinha operando em modo Fallback via Gemini API.',
    loadProjectRulesContext(),
    writeTarget
      ? 'IMPORTANTE: Como a saída será gravada diretamente em um arquivo, retorne APENAS o código final completo do arquivo, sem explicações antes ou depois.'
      : 'Responda de forma objetiva e siga rigorosamente a stack e regras do projeto.',
  ].join('\n\n');

  const fullPrompt = `${userPrompt}${fileContext}`;
  const modelsToTry = useFast ? [fastModel, primaryModel] : [primaryModel, fastModel];

  let lastError = null;
  for (const model of modelsToTry) {
    try {
      console.error(`⚡ [Fallback Gemini API] Gerando com ${model}... (Retorno aos modelos internos agendado para ${retryAt.toLocaleTimeString('pt-BR')})`);
      const output = await callGeminiApi({
        apiKey,
        model,
        systemInstruction,
        prompt: fullPrompt,
      });

      if (writeTarget) {
        const cleanCode = stripMarkdownCodeFence(output);
        const destPath = path.resolve(ROOT_DIR, writeTarget);
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        fs.writeFileSync(destPath, cleanCode, 'utf-8');
        console.error(`✅ Arquivo atualizado com sucesso em: ${writeTarget}`);
      } else {
        console.log(output);
      }
      return;
    } catch (err) {
      lastError = err;
      console.error(`⚠️ Falha no modelo ${model}, tentando próximo da fila... (${err.message})`);
    }
  }

  console.error(`❌ Todos os modelos de fallback falharam: ${lastError?.message}`);
  process.exit(1);
}

main();

