// LLM provider registry. A provider is { id, label, needsKey, generate({system,user,signal,settings}) -> Promise<string> }.
// Add a provider = add one entry here. "offline" means: use the built-in seed lessons (no network).
// NOTE: keys entered in the browser stay in localStorage; for production route calls through your own backend proxy.

async function postJson(url, headers, body, signal) {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

export const PROVIDERS = {
  offline: { id: "offline", label: "Offline (built-in lessons)", needsKey: false, defaultModel: "", generate: null },

  anthropic: {
    id: "anthropic", label: "Anthropic Claude", needsKey: true, defaultModel: "claude-sonnet-5-5",
    async generate({ system, user, signal, settings }) {
      const data = await postJson(settings.baseUrl || "https://api.anthropic.com/v1/messages", {
        "x-api-key": settings.apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true",
      }, { model: settings.model || "claude-sonnet-5-5", max_tokens: 1200, system, messages: [{ role: "user", content: user }] }, signal);
      return data.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    },
  },

  // Any OpenAI-compatible endpoint: OpenAI, OpenRouter, Together, Groq, Ollama (http://localhost:11434/v1/chat/completions), LM Studio...
  openai: {
    id: "openai", label: "OpenAI-compatible", needsKey: true, defaultModel: "gpt-4o-mini",
    async generate({ system, user, signal, settings }) {
      const data = await postJson(settings.baseUrl || "https://api.openai.com/v1/chat/completions", { authorization: `Bearer ${settings.apiKey}` },
        { model: settings.model || "gpt-4o-mini", temperature: 0.3, response_format: { type: "json_object" },
          messages: [{ role: "system", content: system }, { role: "user", content: user }] }, signal);
      return data.choices[0].message.content;
    },
  },

  gemini: {
    id: "gemini", label: "Google Gemini", needsKey: true, defaultModel: "gemini-2.0-flash",
    async generate({ system, user, signal, settings }) {
      const model = settings.model || "gemini-2.0-flash";
      const data = await postJson(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { "x-goog-api-key": settings.apiKey },
        { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: user }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.3 } }, signal);
      return data.candidates[0].content.parts.map((p) => p.text).join("");
    },
  },
};

export const getProvider = (id) => PROVIDERS[id] || PROVIDERS.offline;
