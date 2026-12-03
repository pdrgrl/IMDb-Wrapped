/**
 * Bring-your-own-key AI providers. Every provider answers from the browser
 * (all four send CORS headers), so keys never touch a server of ours.
 *
 * Adapter contract:
 *   request(prompt, key, model) -> { url, init }   fetch arguments
 *   readText(json)              -> string           the model's answer (JSON text)
 */

export const AI_PROVIDERS = {
  gemini: {
    label: 'Gemini',
    defaultModel: 'gemini-2.5-flash',
    keyUrl: 'https://aistudio.google.com/app/apikey',
    keyHint: 'Free tier available',
    request: (prompt, key, model) => ({
      url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      init: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.5,
            maxOutputTokens: 1000,
            responseMimeType: 'application/json',
            // 2.5 Flash models accept a zero thinking budget; it saves quota.
            ...(model.startsWith('gemini-2.5-flash') ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
          },
        }),
      },
    }),
    readText: (json) => json.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '',
  },

  anthropic: {
    label: 'Claude',
    defaultModel: 'claude-haiku-5-5',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    keyHint: 'Prepaid API credits',
    request: (prompt, key, model) => ({
      url: 'https://api.anthropic.com/v1/messages',
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model,
          max_tokens: 1000,
          messages: [{ role: 'user', content: prompt }],
        }),
      },
    }),
    readText: (json) =>
      (json.content || []).filter((b) => b.type === 'text').map((b) => b.text).join(''),
  },

  openai: {
    label: 'OpenAI',
    defaultModel: 'gpt-5-mini',
    keyUrl: 'https://platform.openai.com/api-keys',
    keyHint: 'Prepaid API credits',
    request: (prompt, key, model) => ({
      url: 'https://api.openai.com/v1/chat/completions',
      init: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model,
          max_completion_tokens: 6000,
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: prompt }],
        }),
      },
    }),
    readText: (json) => json.choices?.[0]?.message?.content || '',
  },

  mistral: {
    label: 'Mistral',
    defaultModel: 'mistral-small-latest',
    keyUrl: 'https://console.mistral.ai/api-keys',
    keyHint: 'Free tier available',
    request: (prompt, key, model) => ({
      url: 'https://api.mistral.ai/v1/chat/completions',
      init: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model,
          temperature: 0.5,
          max_tokens: 1000,
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: prompt }],
        }),
      },
    }),
    readText: (json) => json.choices?.[0]?.message?.content || '',
  },
};
