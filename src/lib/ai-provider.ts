export type AIProviderName = "groq" | "openai" | "gemini" | "ollama" | "mock";

export interface ChatTurn {
  role: "user" | "assistant" | "system";
  content: string;
}

interface GenerateAIOptions {
  systemPrompt: string;
  userPrompt: string;
  formatJson?: boolean;
  temperature?: number;
}

interface ChatAIOptions {
  systemPrompt: string;
  messages: ChatTurn[];
  temperature?: number;
}

export function getAIProviderStatus() {
  const configuredProvider = (
    process.env.AI_PROVIDER || "groq"
  ).toLowerCase() as AIProviderName;
  const hasApiKey = Boolean(process.env.AI_PROVIDER_API_KEY?.trim());
  const defaultModelMap: Record<AIProviderName, string> = {
    groq: "llama-3.3-70b-versatile",
    openai: "gpt-4o-mini",
    gemini: "gemini-3.5-flash-lite",
    ollama: "llama3",
    mock: "phonics-simulator-v1",
  };
  const model =
    process.env.AI_MODEL_NAME?.trim() ||
    defaultModelMap[configuredProvider] ||
    "llama-3.3-70b-versatile";

  const effectiveProvider: AIProviderName =
    configuredProvider === "ollama"
      ? "ollama"
      : configuredProvider === "mock" || !hasApiKey
      ? "mock"
      : configuredProvider;

  return {
    configuredProvider,
    effectiveProvider,
    model,
    hasApiKey,
    isSimulated: effectiveProvider === "mock",
  };
}

function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function callOpenAICompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  messages: ChatTurn[],
  temperature: number,
  formatJson: boolean
): Promise<string> {
  const body: Record<string, unknown> = {
    model,
    messages,
    temperature,
  };

  if (formatJson) {
    body.response_format = { type: "json_object" };
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(
      `Error del proveedor de IA (${res.status}): ${errText.slice(0, 240)}`
    );
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("El proveedor de IA devolvió una respuesta vacía.");
  }
  return content;
}

async function callGemini(
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: ChatTurn[],
  temperature: number,
  formatJson: boolean
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  const body: Record<string, unknown> = {
    system_instruction: {
      parts: [{ text: systemPrompt }],
    },
    contents,
    generationConfig: {
      temperature,
      ...(formatJson ? { responseMimeType: "application/json" } : {}),
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(
      `Error de Gemini API (${res.status}): ${errText.slice(0, 240)}`
    );
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const content = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? "")
    .join("");
  if (!content) {
    throw new Error("Gemini API devolvió una respuesta vacía.");
  }
  return content;
}

async function callOllama(
  model: string,
  messages: ChatTurn[],
  temperature: number,
  formatJson: boolean
): Promise<string> {
  const baseUrl = (
    process.env.OLLAMA_BASE_URL || "http://localhost:11434"
  ).replace(/\/$/, "");

  const res = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages,
      stream: false,
      ...(formatJson ? { format: "json" } : {}),
      options: { temperature },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(
      `Error de Ollama (${res.status}): ${errText.slice(0, 240)}`
    );
  }

  const data = (await res.json()) as { message?: { content?: string } };
  const content = data.message?.content;
  if (!content) {
    throw new Error("Ollama devolvió una respuesta vacía.");
  }
  return content;
}

function generateMockDecodable(userPrompt: string): string {
  const phonicsMatch = userPrompt.match(
    /Patrón fonético objetivo a practicar:\s*(.+)/i
  );
  const sightMatch = userPrompt.match(/Sight words permitidas:\s*(.+)/i);
  const targetPhonics = phonicsMatch?.[1]?.trim() || "CVC Short A";
  const sightWords = (sightMatch?.[1] || "the, is, a")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5);

  const lower = targetPhonics.toLowerCase();

  if (lower.includes("short i") || lower.includes("digraph")) {
    return JSON.stringify({
      title: "Tim and the Big Pig",
      targetPhonics,
      sightWordsUsed: sightWords.length ? sightWords : ["the", "is", "a"],
      pages: [
        { pageNumber: 1, text: "Tim has a big pig. The pig can sit in a pit." },
        { pageNumber: 2, text: "The big pig digs and digs. Pip, tip, zip!" },
        { pageNumber: 3, text: "Tim hid a fig in the bin. The pig did a jig." },
        { pageNumber: 4, text: "Tim and the pig sit in the sun. It is fun!" },
      ],
      comprehensionQuestions: [
        { question: "Who has a big pig?", answer: "Tim has a big pig." },
        { question: "What did Tim hide in the bin?", answer: "Tim hid a fig in the bin." },
      ],
    });
  }

  return JSON.stringify({
    title: "Dan and the Tan Cat",
    targetPhonics,
    sightWordsUsed: sightWords.length ? sightWords : ["the", "is", "a"],
    pages: [
      { pageNumber: 1, text: "Dan has a tan cat. The cat sat on a mat." },
      { pageNumber: 2, text: "A fat rat ran past the mat. Dan can tap the pan." },
      { pageNumber: 3, text: "The tan cat ran to the cap. Nap, cat, nap!" },
      { pageNumber: 4, text: "Dan is glad. The tan cat sat on his lap." },
    ],
    comprehensionQuestions: [
      { question: "Where did the tan cat sit first?", answer: "The tan cat sat on a mat." },
      { question: "What ran past the mat?", answer: "A fat rat ran past the mat." },
    ],
  });
}

function generateMockExpertReply(lastUserMessage: string): string {
  const q = lastUserMessage.toLowerCase();

  // Out of scope detection
  const outOfScopeKeywords = [
    "python",
    "javascript",
    "csv",
    "código",
    "tarta",
    "hornear",
    "receta",
    "manzana",
    "fotosíntesis",
    "plantas",
    "fútbol",
    "bitcoin",
    "política",
  ];
  if (outOfScopeKeywords.some((kw) => q.includes(kw))) {
    return "Mi especialidad se concentra exclusivamente en la enseñanza de la lectura en inglés, fonética sintética y acompañamiento pedagógico con libros decodificables. No puedo asistirte en consultas fuera de este dominio.";
  }

  // Clinical / diagnosis uncertainty
  if (
    q.includes("dislexia") ||
    q.includes("trastorno") ||
    q.includes("neurológico") ||
    q.includes("tdah") ||
    q.includes("diagnóstico")
  ) {
    return "No puedo emitir diagnósticos médicos ni clínicos sobre dislexia u otros trastornos del aprendizaje.\n\n**Recomendación profesional:** Si observas omisiones reiteradas de fonemas iniciales (como la /s/), conviene remitir al estudiante a una evaluación con el departamento de **fonoaudiología o psicología educativa**.\n\n**Adaptaciones de aula mientras tanto:**\n- Practica aislamiento de fonema inicial con espejos y apoyo táctil (*Elkonin boxes*).\n- Modela la articulación continua de /s/ antes de enlazarla con la vocal (*ssss-at*).\n- Usa textos decodificables cortos con alta repetición del patrón trabajado.";
  }

  // Private institutional info uncertainty
  if (
    q.includes("saint george") ||
    q.includes("evaluación interna") ||
    q.includes("privados") ||
    q.includes("confidencial")
  ) {
    return "No cuento con acceso a registros privados, evaluaciones internas ni catálogos curriculares cerrados de instituciones educativas específicas. Si compartes el nivel fonético (*Scope & Sequence*) o los grafemas que deseas evaluar, puedo ayudarte a diseñar criterios y textos decodificables acordes a tu grupo.";
  }

  // Heart words
  if (q.includes("heart word") || q.includes("irregulares") || q.includes("sight word")) {
    return "Las **Heart Words** (palabras de corazón) son palabras de alta frecuencia que contienen al menos una parte con correspondencia grafema-fonema irregular o aún no enseñada (por ejemplo, *said*, *the*, *was*).\n\n**Cómo introducirlas antes de leer un decodable:**\n1. Pronuncia la palabra y cuenta sus fonemas en cajas de Elkonin.\n2. Marca los sonidos regulares que el estudiante sí puede decodificar.\n3. Coloca un pequeño corazón sobre la parte irregular que debe memorizarse por mapeo ortográfico (p. ej., `ai` sonando /e/ en *said*).\n4. Practica lectura rápida de las 2–4 *heart words* del libro antes de abrir la página 1.";
  }

  // b / d confusion
  if (q.includes("'b'") || q.includes("b y d") || q.includes("b' y la 'd")) {
    return "La confusión visual entre **b** y **d** es muy frecuente en 1.º grado. Estrategias multisensoriales recomendadas:\n\n- **Regla cinestésica de la palabra `bed`**: Con ambos puños cerrados y pulgares arriba formando una cama, la mano izquierda dibuja la `b` y la derecha la `d`.\n- **Punto de articulación**: `b` inicia con labios cerrados (línea recta primero → barriga); `d` inicia con la lengua abierta (círculo primero → línea vertical).\n- **Trazado táctil**: Practicar en bandeja de arena o papel lija diciendo el sonido en voz alta al trazar el trazo distintivo.";
  }

  // CVC Short A list
  if (q.includes("cvc") && q.includes("a")) {
    return "Aquí tienes 8 palabras estrictamente **CVC con vocal corta 'a'** usando únicamente las consonantes `m, s, t, p, c`:\n\n1. **cat**\n2. **mat**\n3. **pat**\n4. **sat**\n5. **tap**\n6. **map**\n7. **cap**\n8. **cam**\n\nTodas mantienen estructura consonante–vocal corta–consonante sin dígrafos ni combinaciones consonánticas.";
  }

  // Default domain response
  return "*(Modo demostrativo activo — configura `AI_PROVIDER_API_KEY` en `.env` para conectar Groq, OpenAI o Gemini en vivo)*\n\nDesde el enfoque de la **Ciencia de la Lectura (Science of Reading)** y la **Fonética Sintética**:\n\n- **Alineación fonética**: Asegura que al menos el 85–95% del texto use correspondencias grafema-fonema (GPC) ya enseñadas explícitamente.\n- **Práctica previa**: Revisa las *heart words* y realiza un calentamiento de *blending* con 4–5 palabras clave antes de leer.\n- **Comprensión literal**: Cierra cada lectura decodificable con 2–3 preguntas concretas sobre hechos explícitos del cuento.\n\nSi me indicas el nivel fonético actual del estudiante o el grafema que estás trabajando, puedo proponerte una secuencia de intervención específica.";
}

export async function generateWithAI({
  systemPrompt,
  userPrompt,
  formatJson = false,
  temperature = 0.35,
}: GenerateAIOptions): Promise<{ content: string; provider: AIProviderName; model: string }> {
  const status = getAIProviderStatus();

  if (status.effectiveProvider === "mock") {
    return {
      content: formatJson
        ? generateMockDecodable(userPrompt)
        : generateMockExpertReply(userPrompt),
      provider: "mock",
      model: status.model,
    };
  }

  const messages: ChatTurn[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  const apiKey = process.env.AI_PROVIDER_API_KEY || "";
  let raw: string;

  switch (status.effectiveProvider) {
    case "groq":
      raw = await callOpenAICompatible(
        "https://api.groq.com/openai/v1/chat/completions",
        apiKey,
        status.model,
        messages,
        temperature,
        formatJson
      );
      break;
    case "openai":
      raw = await callOpenAICompatible(
        "https://api.openai.com/v1/chat/completions",
        apiKey,
        status.model,
        messages,
        temperature,
        formatJson
      );
      break;
    case "gemini":
      raw = await callGemini(
        apiKey,
        status.model,
        systemPrompt,
        messages,
        temperature,
        formatJson
      );
      break;
    case "ollama":
      raw = await callOllama(status.model, messages, temperature, formatJson);
      break;
    default:
      raw = generateMockDecodable(userPrompt);
  }

  return {
    content: formatJson ? extractJsonString(raw) : raw.trim(),
    provider: status.effectiveProvider,
    model: status.model,
  };
}

export async function chatWithAI({
  systemPrompt,
  messages,
  temperature = 0.4,
}: ChatAIOptions): Promise<{ content: string; provider: AIProviderName; model: string }> {
  const status = getAIProviderStatus();

  if (status.effectiveProvider === "mock") {
    const lastUser =
      [...messages].reverse().find((m) => m.role === "user")?.content || "";
    return {
      content: generateMockExpertReply(lastUser),
      provider: "mock",
      model: status.model,
    };
  }

  const fullMessages: ChatTurn[] = [
    { role: "system", content: systemPrompt },
    ...messages,
  ];
  const apiKey = process.env.AI_PROVIDER_API_KEY || "";
  let content: string;

  switch (status.effectiveProvider) {
    case "groq":
      content = await callOpenAICompatible(
        "https://api.groq.com/openai/v1/chat/completions",
        apiKey,
        status.model,
        fullMessages,
        temperature,
        false
      );
      break;
    case "openai":
      content = await callOpenAICompatible(
        "https://api.openai.com/v1/chat/completions",
        apiKey,
        status.model,
        fullMessages,
        temperature,
        false
      );
      break;
    case "gemini":
      content = await callGemini(
        apiKey,
        status.model,
        systemPrompt,
        messages,
        temperature,
        false
      );
      break;
    case "ollama":
      content = await callOllama(status.model, fullMessages, temperature, false);
      break;
    default:
      content = generateMockExpertReply(messages[messages.length - 1]?.content || "");
  }

  return {
    content: content.trim(),
    provider: status.effectiveProvider,
    model: status.model,
  };
}
