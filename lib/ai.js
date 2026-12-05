'use strict';

/*
 * WEGHA AI provider bridge.
 *
 * Keeps provider credentials on the server and exposes one streaming interface
 * for Gemini and any OpenAI-compatible endpoint (OpenAI, OpenRouter, Groq,
 * Ollama, ...). No npm dependencies: Node 18+ global fetch is enough.
 */

const fs = require('fs');
const path = require('path');

// ---------------------------------------------------------------------------
// Tiny .env loader (no dependency, never overrides real environment values)
// ---------------------------------------------------------------------------
function loadEnv(file) {
  try {
    const raw = fs.readFileSync(file, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq < 1) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = value;
    }
  } catch {
    // .env is optional.
  }
}
loadEnv(path.join(__dirname, '..', '.env'));

// ---------------------------------------------------------------------------
// Provider catalog
// ---------------------------------------------------------------------------
const PROVIDERS = {
  gemini: {
    label: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    model: 'gemini-3.5-flash-lite',
    keys: ['GEMINI_API_KEY', 'GOOGLE_API_KEY'],
  },
  openai: {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    keys: ['OPENAI_API_KEY'],
  },
  openrouter: {
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openai/gpt-4o-mini',
    keys: ['OPENROUTER_API_KEY'],
  },
  groq: {
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
    keys: ['GROQ_API_KEY'],
  },
  ollama: {
    label: 'Local Ollama',
    baseUrl: 'http://127.0.0.1:11434/v1',
    model: 'llama3.2',
    keys: [],
  },
};

class AiError extends Error {
  constructor(message, { statusCode = 502, code = 'AI_ERROR', cause } = {}) {
    super(message);
    this.name = 'AiError';
    this.statusCode = statusCode;
    this.code = code;
    if (cause) this.cause = cause;
  }
}

function clamp(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function resolveConfig() {
  const provider = (process.env.AI_PROVIDER || 'gemini').trim().toLowerCase();
  const spec = PROVIDERS[provider];
  const envKey = spec ? spec.keys.map(key => process.env[key]).find(Boolean) : '';
  const apiKey = (process.env.AI_API_KEY || envKey || '').trim();
  const model = (process.env.AI_MODEL || spec?.model || '').trim();
  const baseUrl = (process.env.AI_BASE_URL || spec?.baseUrl || '').replace(/\/+$/, '');
  const enabled = process.env.AI_ENABLED !== '0';
  const needsKey = provider !== 'ollama';
  const configured = Boolean(enabled && spec && baseUrl && model && (!needsKey || apiKey));

  return {
    provider,
    label: spec?.label || provider,
    model,
    baseUrl,
    apiKey,
    enabled,
    configured,
    error: !spec
      ? `Unknown AI_PROVIDER "${provider}". Use gemini, openai, openrouter, groq or ollama.`
      : !enabled
        ? 'AI is disabled with AI_ENABLED=0.'
        : !needsKey || apiKey
          ? null
          : `No API key configured for ${spec.label}. Set AI_API_KEY (or ${spec.keys[0]}) in .env.`,
    timeoutMs: clamp(process.env.AI_TIMEOUT_MS, 5000, 120000, 60000),
    maxOutputTokens: clamp(process.env.AI_MAX_OUTPUT_TOKENS, 64, 2048, 900),
    temperature: clamp(process.env.AI_TEMPERATURE, 0, 1, 0.35),
  };
}

function getStatus() {
  const config = resolveConfig();
  return {
    configured: config.configured,
    enabled: config.enabled,
    provider: config.provider,
    providerLabel: config.label,
    model: config.model,
    mode: config.configured ? 'live' : 'offline',
    error: config.error,
  };
}

function normalizeMessages(messages) {
  return messages.map(message => ({
    role: message.role === 'assistant' ? 'assistant' : 'user',
    content: String(message.content || ''),
  }));
}

async function providerError(response, provider) {
  let detail = '';
  try {
    detail = (await response.text()).slice(0, 400);
  } catch {
    // Ignore body read failures.
  }
  const message = response.status === 401 || response.status === 403
    ? `${provider} rejected the API key (HTTP ${response.status}). Check AI_API_KEY in .env.`
    : response.status === 429
      ? `${provider} rate limit reached (HTTP 429). Try again in a moment.`
      : response.status === 404
        ? `${provider} model or endpoint was not found (HTTP 404). Check AI_MODEL.`
        : `${provider} request failed (HTTP ${response.status}).`;
  throw new AiError(message, {
    statusCode: response.status === 429 ? 429 : 502,
    code: response.status === 401 || response.status === 403 ? 'AI_AUTH' : 'AI_PROVIDER_ERROR',
    cause: detail,
  });
}

async function callGemini(config, { messages, system, signal }) {
  const endpoint = 'streamGenerateContent';
  const url = new URL(`${config.baseUrl}/models/${encodeURIComponent(config.model)}:${endpoint}`);
  url.searchParams.set('alt', 'sse');
  url.searchParams.set('key', config.apiKey);

  const body = {
    contents: normalizeMessages(messages).map(message => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content }],
    })),
    generationConfig: {
      temperature: config.temperature,
      maxOutputTokens: config.maxOutputTokens,
    },
  };
  if (system) body.systemInstruction = { parts: [{ text: system }] };

  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
}

async function callOpenAICompatible(config, { messages, system, signal }) {
  const headers = { 'Content-Type': 'application/json' };
  if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;

  const payload = {
    model: config.model,
    stream: true,
    temperature: config.temperature,
    max_tokens: config.maxOutputTokens,
    messages: [
      ...(system ? [{ role: 'system', content: system }] : []),
      ...normalizeMessages(messages),
    ],
  };

  return fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal,
  });
}

async function* sseData(body) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let index;
      while ((index = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, index).replace(/\r$/, '');
        buffer = buffer.slice(index + 1);
        if (line.startsWith('data:')) yield line.slice(5).trim();
      }
    }
    if (buffer.startsWith('data:')) yield buffer.slice(5).trim();
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // Ignore.
    }
  }
}

function geminiText(payload) {
  if (payload?.promptFeedback?.blockReason) {
    throw new AiError(`Gemini blocked the request (${payload.promptFeedback.blockReason}).`, {
      statusCode: 422,
      code: 'AI_BLOCKED',
    });
  }
  const parts = payload?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts.map(part => part.text || '').join('');
}

function openAIText(payload) {
  const choice = payload?.choices?.[0];
  return choice?.delta?.content || choice?.message?.content || '';
}

async function* streamChat({ messages, system, temperature, maxTokens, signal }) {
  const config = resolveConfig();
  if (!config.configured) {
    throw new AiError(config.error || 'AI provider is not configured.', {
      statusCode: 503,
      code: 'AI_NOT_CONFIGURED',
    });
  }
  if (temperature !== undefined) config.temperature = clamp(temperature, 0, 1, config.temperature);
  if (maxTokens !== undefined) config.maxOutputTokens = clamp(maxTokens, 64, 2048, config.maxOutputTokens);

  const controller = new AbortController();
  const abortFromCaller = () => controller.abort();
  if (signal) signal.addEventListener('abort', abortFromCaller, { once: true });
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const response = config.provider === 'gemini'
      ? await callGemini(config, { messages, system, signal: controller.signal })
      : await callOpenAICompatible(config, { messages, system, signal: controller.signal });

    if (!response.ok) await providerError(response, config.label);
    if (!response.body) {
      throw new AiError(`${config.label} returned an empty stream.`, {
        statusCode: 502,
        code: 'AI_EMPTY_RESPONSE',
      });
    }

    let received = false;
    for await (const data of sseData(response.body)) {
      if (data === '[DONE]') return;
      let payload;
      try {
        payload = JSON.parse(data);
      } catch {
        continue;
      }
      if (payload?.error) {
        throw new AiError(payload.error.message || `${config.label} returned an error.`, {
          statusCode: 502,
          code: 'AI_PROVIDER_ERROR',
        });
      }
      const text = config.provider === 'gemini' ? geminiText(payload) : openAIText(payload);
      if (text) {
        received = true;
        yield text;
      }
    }
    if (!received) {
      throw new AiError(`${config.label} returned no text (the model may have refused the request).`, {
        statusCode: 502,
        code: 'AI_EMPTY_RESPONSE',
      });
    }
  } catch (error) {
    if (error?.name === 'AbortError') {
      const cancelled = Boolean(signal?.aborted);
      throw new AiError(
        cancelled ? 'AI request was cancelled.' : `AI provider timed out after ${config.timeoutMs} ms.`,
        { statusCode: cancelled ? 499 : 504, code: cancelled ? 'AI_ABORTED' : 'AI_TIMEOUT' },
      );
    }
    if (error instanceof AiError) throw error;
    throw new AiError(`Could not reach ${config.label}: ${error.message}`, {
      statusCode: 502,
      code: 'AI_NETWORK',
    });
  } finally {
    clearTimeout(timeout);
    if (signal) signal.removeEventListener('abort', abortFromCaller);
  }
}

async function chat(options) {
  let output = '';
  for await (const delta of streamChat(options)) {
    output += delta;
    if (output.length > 24000) break;
  }
  return output.trim();
}

module.exports = { AiError, getStatus, chat, streamChat, resolveConfig, PROVIDERS };
