import dotenv from "dotenv";
import { YoutubeTranscript } from "youtube-transcript";
import path from "path";
import { fileURLToPath } from "url";
import TelemetryEvent from "./models/TelemetryEvent.js";
import PracticeSheet from "./models/PracticeSheet.js";
import { trackAICost } from "./services/budgetTracker.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const OLLAMA_MODEL = "gemma4:e4b";

// ── Robust JSON parsing helper for LLM outputs ─────────────────────────────
/**
 * Attempts to parse potentially malformed JSON from LLM responses.
 * Handles: markdown fences, trailing commas, unescaped control chars,
 * truncated JSON, and falls back to regex extraction for notes+quiz.
 */
function repairAndParseJSON(rawText, context = "unknown") {
  if (!rawText || typeof rawText !== "string") {
    throw new Error(`[JSON Repair] Empty or invalid input for ${context}`);
  }

  let text = rawText.trim();

  // Step 1: Strip markdown code fences (```json ... ``` or ``` ... ```)
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "").trim();

  // Step 2: Try direct parse first (fast path)
  try {
    return JSON.parse(text);
  } catch (_) {
    // Continue to repair strategies
  }

  // Step 3: Fix trailing commas before ] or } (common LLM mistake)
  let repaired = text.replace(/,\s*([\]\}])/g, "$1");

  // Step 4: Fix unescaped control characters inside JSON string values
  // Walk character-by-character to find string boundaries and escape control chars
  repaired = repairControlCharsInStrings(repaired);

  // Step 5: Try parsing the repaired text
  try {
    return JSON.parse(repaired);
  } catch (_) {
    // Continue to more aggressive repairs
  }

  // Step 6: Try to fix truncated JSON by closing open brackets/braces
  let truncFixed = repaired;
  let openBraces = 0, openBrackets = 0;
  let inString = false, escaped = false;
  for (const ch of truncFixed) {
    if (escaped) { escaped = false; continue; }
    if (ch === '\\') { escaped = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (ch === '{') openBraces++;
    if (ch === '}') openBraces--;
    if (ch === '[') openBrackets++;
    if (ch === ']') openBrackets--;
  }
  // Remove any trailing comma before we close
  truncFixed = truncFixed.replace(/,\s*$/, "");
  while (openBrackets > 0) { truncFixed += "]"; openBrackets--; }
  while (openBraces > 0) { truncFixed += "}"; openBraces--; }

  try {
    return JSON.parse(truncFixed);
  } catch (_) {
    // Continue to regex extraction
  }

  // Step 7: Last resort — try to extract the first valid JSON object from the text
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const extracted = repairControlCharsInStrings(jsonMatch[0].replace(/,\s*([\]\}])/g, "$1"));
      return JSON.parse(extracted);
    } catch (_) {
      // Fall through
    }
  }

  // If all repair strategies fail, throw with context
  throw new Error(`[JSON Repair] All parse strategies failed for ${context}. First 200 chars: ${text.substring(0, 200)}`);
}

/**
 * Repairs unescaped control characters (newlines, tabs, etc.) inside JSON string values.
 * Walks the text character-by-character to properly handle string boundaries.
 */
function repairControlCharsInStrings(text) {
  const result = [];
  let inString = false;
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (inString) {
      if (ch === '\\') {
        // Escaped character — pass through both the backslash and next char
        result.push(ch);
        i++;
        if (i < text.length) {
          result.push(text[i]);
        }
        i++;
        continue;
      }
      if (ch === '"') {
        // End of string
        inString = false;
        result.push(ch);
        i++;
        continue;
      }
      // Check for unescaped control characters inside string
      const code = ch.charCodeAt(0);
      if (code < 0x20) {
        // Replace control chars with their escaped versions
        if (ch === '\n') result.push('\\n');
        else if (ch === '\r') result.push('\\r');
        else if (ch === '\t') result.push('\\t');
        else result.push('\\u' + code.toString(16).padStart(4, '0'));
        i++;
        continue;
      }
      result.push(ch);
      i++;
    } else {
      if (ch === '"') {
        inString = true;
      }
      result.push(ch);
      i++;
    }
  }
  return result.join('');
}

// ── Ollama helpers ──────────────────────────────────────────────────────────
async function ollamaGenerate(prompt, format = "json", userId = null, endpoint = "unknown") {
  const body = {
    model: OLLAMA_MODEL,
    prompt,
    stream: false,
    options: { temperature: 0.7, num_predict: -1, num_ctx: 16384 }
  };
  if (format === "json") body.format = "json";

  const startTime = Date.now();
  console.log(`[Ollama] Sending request to ${OLLAMA_URL}/api/generate for model ${OLLAMA_MODEL}...`);
  try {
    const res = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(300000) // 5 min timeout to allow local models to process
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => "");
      throw new Error(`Ollama HTTP ${res.status}: ${errorText || "Unknown error"}`);
    }
    const data = await res.json();
    
    TelemetryEvent.create({
      username: "system",
      eventType: "AI_REQUEST_EXECUTED",
      metadata: { provider: "ollama", model: OLLAMA_MODEL, latencyMs: Date.now() - startTime }
    }).catch(e => console.error(e));

    const text = data.response || "";
    const inputTokens = Math.ceil(prompt.length / 4);
    const outputTokens = Math.ceil(text.length / 4);
    trackAICost(userId, endpoint, inputTokens, outputTokens).catch(e => console.error("trackAICost failed:", e));

    return text;
  } catch (err) {
    TelemetryEvent.create({
      username: "system",
      eventType: "AI_REQUEST_FAILED",
      metadata: { provider: "ollama", model: OLLAMA_MODEL, errorMessage: err.message, latencyMs: Date.now() - startTime }
    }).catch(e => console.error(e));
    throw err;
  }
}

// ── Gemini API helpers ────────────────────────────────────────────────────────
async function callGeminiAPI(prompt, responseMimeType = "text/plain", userId = null, endpoint = "unknown") {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
    throw new Error("No Gemini API key configured");
  }

  const startTime = Date.now();
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType
          }
        })
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API HTTP Error ${response.status}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error("Empty response from Gemini API");
    }

    TelemetryEvent.create({
      username: "system",
      eventType: "AI_REQUEST_EXECUTED",
      metadata: { provider: "gemini", model: "gemini-2.5-flash", latencyMs: Date.now() - startTime }
    }).catch(e => console.error(e));

    const usage = data.usageMetadata || {};
    const inputTokens = usage.promptTokenCount || Math.ceil(prompt.length / 4);
    const outputTokens = usage.candidatesTokenCount || Math.ceil(text.length / 4);
    trackAICost(userId, endpoint, inputTokens, outputTokens).catch(e => console.error("trackAICost failed:", e));

    return text;
  } catch (err) {
    TelemetryEvent.create({
      username: "system",
      eventType: "AI_REQUEST_FAILED",
      metadata: { provider: "gemini", model: "gemini-2.5-flash", errorMessage: err.message, latencyMs: Date.now() - startTime }
    }).catch(e => console.error(e));
    throw err;
  }
}

async function callOpenRouterAPI(prompt, responseMimeType = "text/plain", userId = null, endpoint = "unknown") {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("No OpenRouter API key configured");
  }

  const startTime = Date.now();
  try {
    const body = {
      model: process.env.OPENROUTER_MODEL || "openai/gpt-oss-120b",
      messages: [{ role: "user", content: prompt }]
    };
    if (responseMimeType === "application/json") {
      body.response_format = { type: "json_object" };
    }

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://kaevrix.edu",
        "X-Title": "Kaevrix"
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(`OpenRouter API HTTP Error ${response.status}: ${errText}`);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content;
    if (!text) {
      throw new Error("Empty response from OpenRouter API");
    }

    TelemetryEvent.create({
      username: "system",
      eventType: "AI_REQUEST_EXECUTED",
      metadata: { provider: "openrouter", model: "openai/gpt-oss-120b:free", latencyMs: Date.now() - startTime }
    }).catch(e => console.error(e));

    const usage = data.usage || {};
    const inputTokens = usage.prompt_tokens || Math.ceil(prompt.length / 4);
    const outputTokens = usage.completion_tokens || Math.ceil(text.length / 4);
    trackAICost(userId, endpoint, inputTokens, outputTokens).catch(e => console.error("trackAICost failed:", e));

    return text;
  } catch (err) {
    TelemetryEvent.create({
      username: "system",
      eventType: "AI_REQUEST_FAILED",
      metadata: { provider: "openrouter", model: "openai/gpt-oss-120b:free", errorMessage: err.message, latencyMs: Date.now() - startTime }
    }).catch(e => console.error(e));
    throw err;
  }
}

async function callGrokAPI(prompt, responseMimeType = "text/plain", userId = null, endpoint = "unknown", overrideModel = null) {
  const apiKey = process.env.GROK_CLOUD_API;
  const model = overrideModel || process.env.GROK_MODEL || "grok-beta";
  if (!apiKey) {
    throw new Error("No Grok API key configured");
  }

  const startTime = Date.now();
  try {
    const body = {
      model: model,
      messages: [{ role: "user", content: prompt }]
    };
    if (responseMimeType === "application/json") {
      body.response_format = { type: "json_object" };
    }

    const isGroq = apiKey.startsWith("gsk_");
    const endpointUrl = isGroq ? "https://api.groq.com/openai/v1/chat/completions" : "https://api.x.ai/v1/chat/completions";

    let response;
    let retries = 0;
    const maxRetries = 3;

    while (retries <= maxRetries) {
      response = await fetch(endpointUrl, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        const status = response.status;
        const errText = await response.text().catch(() => "");
        
        if (status === 429 && retries < maxRetries) {
          retries++;
          let delayMs = Math.pow(2, retries) * 1000; // Exponential backoff (2s, 4s, 8s)
          
          // Try to respect Groq's retry-after header or error message reset time
          try {
            const parsedErr = JSON.parse(errText);
            const msg = parsedErr.error?.message || "";
            const match = msg.match(/Please try again in ([0-9.]+)s/);
            if (match && match[1]) {
              delayMs = Math.max(delayMs, parseFloat(match[1]) * 1000);
            }
          } catch (e) {}

          console.warn(`[AI Pipeline] Grok API 429 Rate Limit hit. Retrying in ${Math.round(delayMs)}ms... (Attempt ${retries}/${maxRetries})`);
          await new Promise(res => setTimeout(res, delayMs));
          continue;
        }
        
        throw new Error(`Grok API HTTP Error ${status}: ${errText}`);
      }
      break;
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content;
    if (!text) {
      throw new Error("Empty response from Grok API");
    }

    TelemetryEvent.create({
      username: "system",
      eventType: "AI_REQUEST_EXECUTED",
      metadata: { provider: "grok", model: model, latencyMs: Date.now() - startTime }
    }).catch(e => console.error(e));

    const usage = data.usage || {};
    const inputTokens = usage.prompt_tokens || Math.ceil(prompt.length / 4);
    const outputTokens = usage.completion_tokens || Math.ceil(text.length / 4);
    trackAICost(userId, endpoint, inputTokens, outputTokens).catch(e => console.error("trackAICost failed:", e));

    return text;
  } catch (err) {
    TelemetryEvent.create({
      username: "system",
      eventType: "AI_REQUEST_FAILED",
      metadata: { provider: "grok", model: model, errorMessage: err.message, latencyMs: Date.now() - startTime }
    }).catch(e => console.error(e));
    throw err;
  }
}

async function callAIPipeline(prompt, responseMimeType = "text/plain", userId = null, endpoint = "unknown") {
  const grokKey = process.env.GROK_CLOUD_API;
  const useGrok = grokKey && grokKey !== "";
  const grokModel = process.env.GROK_MODEL || "grok-beta";

  if (useGrok) {
    const groqModels = [
      grokModel, 
      "llama-3.3-70b-versatile", 
      "openai/gpt-oss-20b"
    ];
    
    for (const model of groqModels) {
      try {
        console.log(`[AI Pipeline] Attempting Grok API (${model})...`);
        return await callGrokAPI(prompt, responseMimeType, userId, endpoint, model);
      } catch (err) {
        console.error(`[AI Pipeline] Grok API failed with ${model} (${err.message}). Trying next fallback...`);
      }
    }
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY;
  const useOpenRouter = openRouterKey && openRouterKey !== "";

  if (useOpenRouter) {
    try {
      const orModel = process.env.OPENROUTER_MODEL || "openai/gpt-oss-120b";
      console.log(`[AI Pipeline] Attempting OpenRouter API (${orModel})...`);
      return await callOpenRouterAPI(prompt, responseMimeType, userId, endpoint);
    } catch (orErr) {
      console.error(`[AI Pipeline] OpenRouter API failed (${orErr.message}). Falling back to Ollama...`);
    }
  }

  console.log(`[AI Pipeline] Falling back to Ollama ${OLLAMA_MODEL}...`);
  const format = responseMimeType === "application/json" ? "json" : "text";
  return await ollamaGenerate(prompt, format, userId, endpoint);
}

function buildFallbackRoadmap(topic, goal) {
  const t = topic || "Your Subject";

  // Smart detailed fallback for any generic subject
  const milestoneBase = (level, idx, titles, descs) => {
    const title = titles[idx] || `${t} Step ${idx + 1}`;
    return {
      id: `${level}-${idx}`,
      title,
      description: descs[idx] || `Learn the essential sub-topic under ${title}.`,
      searchQuery: `${t} ${title} tutorial`,
      keyPoints: [
        `Understand ${title} concepts`,
        `Practice ${title} with examples`,
        `Review common pitfalls in ${title}`,
        `Check interview questions for ${title}`
      ],
      estimatedMinutes: 45,
      status: level === 1 && idx === 0 ? "unlocked" : "locked",
      xpReward: 40 + idx * 5,
      isRevision: false
    };
  };

  const level1Titles = [
    `${t} Orientation`,
    `${t} Basic Terminology`,
    `${t} Environment Setup`,
    `First Hello World Script`,
    `Data Types & Variables`,
    `Basic Assignments`,
    `Arithmetic Operators`,
    `Logical Operators`,
    `Conditionals (If/Else)`,
    `Loops (While)`,
    `Loops (For)`,
    `Foundations Review Challenge`
  ];
  const level1Descs = [
    `Get started with ${t}, understanding its history, purpose, and installation.`,
    `Learn the basic terminology and core keywords used in ${t}.`,
    `Configure your local environment and code editor for optimal development.`,
    `Write and execute your first basic script or program.`,
    `Learn about primitive types, variables, and memory references.`,
    `Understand assignment operators and naming conventions.`,
    `Learn mathematical computations and operator precedence.`,
    `Master Boolean logic, comparison, and short-circuit operators.`,
    `Write branching statements to control program flow based on criteria.`,
    `Learn how to repeat actions using basic conditional iteration.`,
    `Master standard collection loops and index-based traversal.`,
    `Review and test your complete foundational understanding of Level 1.`
  ];

  const level2Titles = [
    `Arrays / Lists Introduction`,
    `Modifying Collections`,
    `Key-Value Maps / Objects`,
    `Function Syntax Basics`,
    `Function Parameters`,
    `Function Return Values`,
    `Scope & Variable Lifetime`,
    `String Manipulation`,
    `File Input/Output`,
    `Debugging Tools Introduction`,
    `Common Code Conventions`,
    `Intermediate Foundations Review`
  ];
  const level2Descs = [
    `Learn to store ordered data structures in memory.`,
    `Add, remove, and update elements within arrays or lists.`,
    `Understand associative dictionaries or object mappings.`,
    `Define reusable blocks of execution logic.`,
    `Pass arguments and default parameters to functions.`,
    `Retrieve outputs from functions and handle return types.`,
    `Learn local vs global scopes and block-scoped variables.`,
    `Concatenate, slice, and format strings/text inputs.`,
    `Read from and write data to text files on disk.`,
    `Inspect variables, use step-through execution, and locate bugs.`,
    `Learn naming styling, comment conventions, and linting tools.`,
    `Integrate intermediate structures and complete challenges.`
  ];

  const level3Titles = [
    `Exception Handling`,
    `Try/Catch Blocks`,
    `Module Imports`,
    `Creating Simple Modules`,
    `Asynchronous Concept Overview`,
    `Callbacks Introduction`,
    `Promises / Async Syntax`,
    `Parsing JSON Data`,
    `Basic Networking Concepts`,
    `HTTP GET Requests`,
    `Entry-Level Test Questions`,
    `Final Basic Capstone Project`
  ];
  const level3Descs = [
    `Learn why programs crash and how to anticipate runtime exceptions.`,
    `Gracefully capture errors and implement fallback flows.`,
    `Import external files and standard library packages.`,
    `Export functions and structures to organize code components.`,
    `Understand non-blocking execution flow and thread loops.`,
    `Execute functions after asynchronous actions complete.`,
    `Write clean asynchronous flows with modern return signatures.`,
    `Deserialize web responses and text data into memory objects.`,
    `Understand IP, ports, clients, servers, and standard request loops.`,
    `Send API requests to fetch JSON data from external resources.`,
    `Practice common junior-level interview questions and coding tests.`,
    `Build a complete, CLI-based project combining all basics.`
  ];

  return {
    topic: t,
    goal: goal || "Master the subject",
    summary: `A highly detailed, personalized 3-level roadmap to build a rock-solid basic understanding in ${t} tailored to your goals.`,
    totalVideosEstimated: 36,
    totalEstimatedHours: 27,
    dailyGoal: "Complete 1 node and watch 1 video daily",
    level1: {
      title: "Level 1 — Foundations",
      subtitle: "Basic Syntax & Setups",
      color: "#10b981",
      milestones: Array.from({ length: 12 }, (_, i) => milestoneBase(1, i, level1Titles, level1Descs))
    },
    level2: {
      title: "Level 2 — Intermediate Basics",
      subtitle: "Data, Tools & Practical Logic",
      color: "#f59e0b",
      milestones: Array.from({ length: 12 }, (_, i) => milestoneBase(2, i, level2Titles, level2Descs))
    },
    level3: {
      title: "Level 3 — Interview Prep & Mastery",
      subtitle: "Advanced Foundations & Mock Tests",
      color: "#8b5cf6",
      milestones: Array.from({ length: 12 }, (_, i) => milestoneBase(3, i, level3Titles, level3Descs))
    }
  };
}

/**
 * Generates a personalized 3-level learning roadmap using Ollama gemma4:e4b or Gemini API.
 * Falls back to template if Ollama is unavailable.
 */
export async function generateRoadmapFromAnswers(answers, pathfinderMode, options = {}, userId = null, onProgress = null) {
  const { isEngineer, devGoal, devLanguage, difficulty } = options;
  
  const qa = answers.map(a => `Q: ${a.question}\nA: ${a.answer}`).join("\n\n");
  
  let userTopicRaw = answers[0]?.answer || "General Learning";
  let userGoal = answers[1]?.answer || "";
  let userReason = pathfinderMode === 'detailed' ? (answers.find(a => a.question.toLowerCase().includes("dream"))?.answer || "achieve their dream outcome") : (answers.find(a => a.question.toLowerCase().includes("why"))?.answer || "learning");

  if (isEngineer) {
    userTopicRaw = devLanguage || userTopicRaw;
    userGoal = devGoal || userGoal;
    userReason = devGoal || userReason;
  }

  // Dynamically extract a short topic from the long prompt to prevent massive text blocks
  const extractShortTopic = (raw) => {
    if (!raw) return "General";
    if (raw.length <= 40) return raw;
    const words = raw.split(/\s+/);
    if (words.length > 5) return words.slice(0, 5).join(" ") + "...";
    return raw.substring(0, 40) + "...";
  };
  const userTopicShort = extractShortTopic(userTopicRaw);

  dotenv.config({ path: path.join(__dirname, '../.env'), override: true });
  const apiKey = process.env.GEMINI_API_KEY;
  const useGemini = apiKey && apiKey !== "YOUR_GEMINI_API_KEY_HERE";

  let modePrompt = "";
  let levelsCount = 3;
  let dynamicMilestonesInstruction = useGemini 
    ? `EXACTLY 12 MILESTONES PER LEVEL: You will generate the detailed milestones for ALL levels (Level 1 to Level 3). Do NOT leave any levels empty.`
    : "EXACTLY 12 MILESTONES FOR LEVEL 1: You will generate the detailed milestones for Level 1 ONLY. Leave Level 2 and Level 3 milestones arrays empty.";
  
  if (isEngineer) {
    if (difficulty === 'Easy') {
      modePrompt = `EASY MODE: Apply the Pareto Principle (80/20 rule). Focus ONLY on the 20% of topics that cover 80% of real-world usage. Ignore esoteric or advanced edge cases.`;
    } else if (difficulty === 'Medium') {
      modePrompt = `MEDIUM MODE: Create a standard, comprehensive developer roadmap.`;
    } else if (difficulty === 'Hell') {
      modePrompt = `HELL MODE (MAXIMUM PRACTICAL MASTERY): Generate a 5-level roadmap focused on Interview + Real World Mastery.
ANTI-FILLER CONSTRAINT: Do not create filler milestones to reach 5 levels. If a topic cannot justify additional depth, expand practical applications, real-world scenarios, and project-based mastery instead of inventing artificial topics.`;
      levelsCount = 5;
    }
    dynamicMilestonesInstruction = useGemini 
      ? `DYNAMIC MILESTONES: You decide the appropriate number of milestones per level based on the topic's natural complexity. Do not force exactly 12 if the topic requires fewer or more. You MUST generate the detailed milestones for ALL levels (Level 1 to Level ${levelsCount}). Do NOT leave any levels empty.`
      : `DYNAMIC MILESTONES: You decide the appropriate number of milestones per level based on the topic's natural complexity. Do not force exactly 12 if the topic requires fewer or more. Generate the detailed milestones for Level 1 ONLY. Leave the arrays for all subsequent levels (Level 2 to Level ${levelsCount}) empty.`;
  } else {
    modePrompt = pathfinderMode === 'detailed' ? 
      "This is a DEEP-DIVE mode interview. You must carefully analyze the user's answers to understand EXACTLY what topic they want to learn. Understand the user's request perfectly to build a highly well-defined, properly structured curriculum. DO NOT literally copy their exact casual wording or answers into the milestone titles or descriptions. Instead, formulate a highly professional, well-structured curriculum. For each milestone, clearly state the overarching Topic Name and the specific Sub-topic Name in the title (e.g., 'Graphic Design: Color Theory Fundamentals'). Write the descriptions and keyPoints in a highly relevant, updated way, optimized as if they were high-quality modern YouTube search terms, but formatted professionally. Ensure the roadmap is incredibly comprehensive, leaving absolutely no topic out, so they feel fully confident." 
      : 'Focus EXCLUSIVELY on teaching the BASICS / FOUNDATIONS of the topic extremely well.';
  }

  let jsonStructure = `{
  "topic": "short specific topic name (2-4 words)",
  "goal": "one sentence summarizing what they want to achieve",
  "summary": "2-3 sentences describing why this roadmap is tailored for them",
  "totalVideosEstimated": 36,
  "totalEstimatedHours": 25,
  "dailyGoal": "e.g. Complete 1 node daily",
  "level1": {
    "title": "Level 1 — Foundations",
    "subtitle": "Essential Basics & Core Concepts",
    "color": "#10b981",
    "milestones": [
      {
        "id": "1-0",
        "title": "specific basic sub-topic title",
        "description": "2-3 sentences describing what this covers",
        "searchQuery": "Highly specific YouTube search query (DO NOT use generic queries)",
        "keyPoints": ["Specific concept 1", "Specific concept 2"],
        "estimatedMinutes": 40,
        "status": "unlocked",
        "xpReward": 30,
        "isRevision": false
      }
    ]
  },
  "level2": {
    "title": "Level 2 — Core Operations",
    "subtitle": "Intermediate concepts",
    "color": "#f59e0b",
    "milestones": [ /* same structure as level1.milestones */ ]
  }
  // Include "level3", "level4", up to "level8" ONLY if the curriculum requires it.
}`;
  const prompt = `You are an expert learning path designer for the Kaevrix educational gaming platform.
A user has completed an onboarding interview. Based on their answers, generate a highly personalized, detailed learning roadmap.
${modePrompt}

USER INTERVIEW:
${qa}

CRITICAL REQUIREMENT:
1. OPTIMIZE FOR: Coverage × Relevance × Personalization × Efficiency. Your goal is "Minimum learning for maximum impact towards the user's specific goal."
2. SMART TOPIC SELECTION (NOT naive Pareto): For every major area, follow this exact mental process:
   a) Research broadly — identify ALL candidate topics/subtopics relevant to this domain.
   b) Rank each candidate by TWO dimensions: (i) how often it appears in real-world assessments, interviews, or practical use for the user's stated goal, AND (ii) whether it is a prerequisite for other important topics.
   c) Aggressively REMOVE topics that score low on BOTH dimensions (e.g., niche APIs, bleeding-edge proposals, rarely-tested trivia like Temporal API, WeakMap edge cases, etc.).
   d) KEEP topics that score high on either dimension — even if a concept is rarely tested directly, KEEP IT if it is a prerequisite for understanding other high-value concepts.
   e) The result should be the SMALLEST curriculum that still provides SUFFICIENT coverage for the user's goal. Not an exhaustive syllabus. Not an arbitrary percentage cut.
3. DYNAMIC LEVELS & MILESTONES: You have full control over the length and depth of the curriculum. You can generate as many levels as needed (e.g., 3, 5, 8 levels) and as many milestones per level as needed (MAX 12 milestones per level). If the curriculum naturally finishes in a certain level, STOP there. Do not force filler content.
4. DYNAMIC KEY POINTS (Subtopics): There is NO LIMIT to the number of subtopics (keyPoints). They can have as many as they want per topic to ensure sufficient coverage. A milestone may have 2 key points or 15+ key points depending on how much coverage the subject genuinely requires. NEVER force every milestone to have exactly 3 key points.
5. PERSONALIZATION: If the user already knows something, mark it as "isRevision": true, compress it, or skip unnecessary depth rather than wasting roadmap space.
6. TARGET GOAL: If this user completes this roadmap properly, they MUST have covered all important areas reasonably expected to achieve their specific goal, without wasting time on low-value material. Keep it practical; do not create a giant exhaustive syllabus.

Generate a JSON roadmap with this EXACT structure:
${jsonStructure}

Rules:
- DO NOT hardcode generic keyPoints like "Understand core concepts". You must generate highly specific, dynamic subtopics for the keyPoints. If the topic is coding-related (like Next.js), ensure you use the most modern standards (e.g., App Router). If it is non-coding (like science, history, business), adapt the terminology and structure appropriately.
- Milestone titles MUST clearly contain the exact Topic Name and the Sub-topic Name (e.g. "React.js: Understanding Hooks"). Do NOT use the user's exact casual wording from their answers.
- Ensure searchQuery is highly specific so the user gets relevant YouTube videos for that exact subtopic. Include the current date (${new Date().toLocaleString('default', { month: 'short', year: 'numeric' })}) in the searchQuery to ensure the latest videos. Do NOT use outdated dates like 2024.
- Level 1 milestone 0 must have status "unlocked", all others "locked".
- Be extremely detailed, practical, and tailored to the topic "${userTopicShort}".

Return ONLY valid JSON, no markdown.`;

  let finalPrompt = prompt;
  let researchEvidence = "";
  let wvInstance = null;
  const wvSessionId = `pathfinder-${Date.now()}`;

  if (pathfinderMode === 'research') {
    try {
      const { WebVector } = await import("webvector");
      wvInstance = new WebVector({ store: { mode: 'session' } });
      
      // Step 1: Domain Decomposition
      const domainPrompt = `Analyze the user's answers and their specific learning goal:
${qa}

GOAL: "Minimum learning for maximum impact towards their specific goal."

Return a JSON object containing a "domains" array of the broad domains required.
Rules:
1. Ordered logically for learning.
2. Only include what is strictly necessary to achieve their specific goal.
3. Do not generate the curriculum yet. Just the domain names.
4. Example output: { "domains": ["JavaScript", "React", "Node.js"] }
Return ONLY a valid JSON object.`;

      const rawDomains = await callAIPipeline(domainPrompt, "application/json", userId, "/pathfinder/domains");
      let parsedDomainsObj = repairAndParseJSON(rawDomains, "/pathfinder/domains");
      
      let domains = [];
      if (Array.isArray(parsedDomainsObj)) {
          domains = parsedDomainsObj;
      } else if (parsedDomainsObj && Array.isArray(parsedDomainsObj.domains)) {
          domains = parsedDomainsObj.domains;
      }

      if (!domains || domains.length === 0) {
         domains = [userTopicShort]; // fallback
      }

      console.log(`[Pathfinder Research] Domains identified:`, domains);

      let roadmap = {
        topic: userTopicShort,
        goal: userGoal,
        summary: "A dynamically generated, research-backed learning path.",
        totalVideosEstimated: domains.length * 6,
        totalEstimatedHours: domains.length * 5,
        dailyGoal: "Complete one milestone per day",
        isEngineer: !!isEngineer,
        devGoal: devGoal || "",
        difficulty: difficulty || "Medium"
      };

      if (onProgress) await onProgress({ stage: "domains_analyzed", roadmap });

      if (onProgress) await onProgress({ stage: "domains_analyzed", roadmap });

      let accumulatedContext = [];
      const colors = ["#10b981", "#f59e0b", "#3b82f6", "#ef4444", "#8b5cf6", "#0ea5e9", "#14b8a6", "#84cc16"];

      // Step 2: Process ONE domain at a time
      for (let i = 0; i < domains.length && i < 8; i++) {
        const domain = domains[i];
        const levelNum = i + 1;
        const color = colors[i % colors.length];
        
        console.log(`[Pathfinder Research] Processing domain ${levelNum}/${domains.length}: ${domain}`);

        // Research the specific domain
        const wvRes = await wvInstance.research(`latest ${domain} core concepts requirements ${userTopicShort} ${new Date().toLocaleString('default', { month: 'long', year: 'numeric' })} current best practices`, {
            topK: 4,
            maxOutputTokens: 3000,
            sessionId: wvSessionId
        });
        
        const levelPrompt = `You are designing a focused curriculum level for the domain: "${domain}".
USER CONTEXT:
${qa}

PREVIOUSLY COVERED DOMAINS:
${accumulatedContext.join(", ") || "None"}

RESEARCH EVIDENCE FOR ${domain}:
${wvRes.markdown}

CRITICAL REQUIREMENT:
1. Generate the milestones for this domain ONLY (MAX 12 milestones). Do not generate other domains.
2. SMART TOPIC SELECTION: Research broadly within this domain, then rank each candidate subtopic by (i) how often it matters for the user's goal (interview frequency, practical importance) AND (ii) prerequisite importance (does understanding X require understanding Y?). Aggressively remove topics that are low on BOTH dimensions. Keep the smallest set that provides sufficient coverage. Do NOT arbitrarily cut a percentage — cut only genuinely low-value material.
3. DYNAMIC KEY POINTS (Subtopics): There is NO LIMIT to the number of subtopics (keyPoints). They can have as many as they want per topic. A milestone may have 2 key points or 15+ key points. DO NOT force exactly 3.
4. Keep it practical. Skip filler. Use "isRevision": true if the user already knows it.
5. LATEST DATA ONLY: Discard any outdated legacy practices from the evidence. You MUST base your curriculum on the absolute newest, most modern standards and versions.

Generate a JSON object for this level with this exact structure:
{
  "title": "Level ${levelNum} — ${domain}",
  "subtitle": "Short subtitle",
  "color": "${color}",
  "milestones": [
    {
      "id": "${levelNum}-0",
      "title": "${domain}: Specific Subtopic",
      "description": "...",
      "searchQuery": "Highly specific search query + ${new Date().toLocaleString('default', { month: 'short', year: 'numeric' })}",
      "keyPoints": ["...", "..."],
      "estimatedMinutes": 45,
      "status": "locked",
      "xpReward": 30,
      "isRevision": false
    }
  ]
}
Return ONLY valid JSON.`;

        const rawLevel = await callAIPipeline(levelPrompt, "application/json", userId, `/pathfinder/domain-gen-${levelNum}`);
        let levelObj = repairAndParseJSON(rawLevel, `/pathfinder/domain-gen-${levelNum}`);
        if (Array.isArray(levelObj) && levelObj.length > 0) levelObj = levelObj[0];
        
        // Domain-level coverage validation & verification
        const levelSummary = levelObj?.milestones?.map(m => m.title + ": " + m.keyPoints.join(", ")).join("\n");
        if (levelSummary) {
           const claimsPrompt = `Extract up to 2 critical technical factual claims from this curriculum summary for verification.
Curriculum Summary:
${levelSummary.substring(0, 1500)}
Return JSON: { "claims": ["claim 1"] }`;
           try {
             const rawClaims = await callAIPipeline(claimsPrompt, "application/json", userId, "/pathfinder/extract-claims");
             const parsedClaimsOutput = repairAndParseJSON(rawClaims) || {};
             const claims = Array.isArray(parsedClaimsOutput) ? parsedClaimsOutput : (parsedClaimsOutput.claims || []);
             
             if (claims.length > 0) {
               const targetedEvidenceBlocks = [];
               for (const claim of claims) {
                  const snippetRes = await wvInstance.research(claim, { sessionId: wvSessionId, topK: 1, maxOutputTokens: 300 });
                  targetedEvidenceBlocks.push(`CLAIM:\n"${claim}"\nEVIDENCE:\n${snippetRes.markdown}`);
               }
               const verifyPrompt = `You are a curriculum auditor. Verify ONLY these claims against evidence. If unsupported, correct the JSON.
${targetedEvidenceBlocks.join("\n\n---\n\n")}
JSON:
${JSON.stringify(levelObj, null, 2)}
Return ONLY valid JSON with corrections applied if needed.`;
               const rawVerified = await callAIPipeline(verifyPrompt, "application/json", userId, "/pathfinder/verify-domain");
               let verifiedObj = repairAndParseJSON(rawVerified);
               if (Array.isArray(verifiedObj) && verifiedObj.length > 0) verifiedObj = verifiedObj[0];
               if (verifiedObj && verifiedObj.milestones) levelObj = verifiedObj;
             }
           } catch(e) { console.error("[Pathfinder Research] Domain verification skipped:", e.message); }
        }

        roadmap['level' + levelNum] = levelObj || { title: `Level ${levelNum} - ${domain}`, milestones: [] };
        accumulatedContext.push(domain);
        if (onProgress) await onProgress({ stage: "level_generated", levelNum, roadmap });
      }

      if (roadmap.level1 && roadmap.level1.milestones) {
         roadmap.level1.milestones.forEach((m, i) => { m.status = i === 0 ? "unlocked" : "locked"; });
      }

      console.log(`[Pathfinder] Successfully generated domain-by-domain roadmap: "${roadmap.topic}"`);
      return roadmap;

    } catch (err) {
      console.error(`[Pathfinder] Research mode failed (${err.message}), falling back to standard generation`);
      // If research mode completely fails, fallback to standard mode below.
    }
  }

  try {
    const raw = await callAIPipeline(finalPrompt, "application/json", userId, "/pathfinder/generate");
    
    console.log("[AI Raw Output Preview]:", raw.substring(0, 800));

    let roadmap = repairAndParseJSON(raw, "pathfinder/generate");
    if (Array.isArray(roadmap) && roadmap.length > 0) {
      console.warn("[Pathfinder Research] AI returned roadmap wrapped in an array. Unwrapping...");
      roadmap = roadmap[0];
    }

    if (!roadmap.level1?.milestones) {
      throw new Error("Invalid roadmap structure from AI");
    }

    if (!roadmap.topic || roadmap.topic.length > 50 || roadmap.topic.toLowerCase().includes("short specific topic name")) {
      roadmap.topic = userTopicShort;
    }

    const createPlaceholders = (levelNum) => {
      // Default to 12 if dynamic count isn't specified, but frontend renders whatever is in array
      return Array.from({ length: 8 }, (_, i) => ({
        id: `${levelNum}-${i}`,
        title: `Encrypted Level ${levelNum} Node`,
        description: "This advanced topic is currently encrypted. Complete the previous level to establish the neural link and decrypt this curriculum.",
        searchQuery: "Encrypted Data",
        keyPoints: ["Classified", "Classified"],
        estimatedMinutes: 45,
        status: "locked",
        xpReward: 50 * levelNum,
        isRevision: false,
        isEncrypted: true
      }));
    };

    roadmap.isEngineer = !!isEngineer;
    roadmap.devGoal = devGoal || "";
    roadmap.difficulty = difficulty || "Medium";

    roadmap.level1.milestones.forEach((m, i) => { m.status = i === 0 ? "unlocked" : "locked"; });

    console.log(`[Pathfinder] Successfully generated lazy roadmap: "${roadmap.topic}"`);
    return roadmap;
  } catch (err) {
    console.error(`[Pathfinder] AI roadmap generation failed (${err.message}), using fallback template`);
    return buildFallbackRoadmap(userTopicShort, userGoal);
  }
}

/**
 * Lazily generates detailed milestones for Level 2 or Level 3 based on prior context.
 */
export async function generateLevelMilestones(topic, level, previousMilestonesText, userId = null) {
  const prompt = `You are an expert learning path designer for the Kaevrix platform.
The user is learning "${topic}". They have just completed the previous levels.
Here are the topics they have ALREADY mastered:
${previousMilestonesText}

Your task: Generate EXACTLY 12 new, advanced, highly detailed milestones for Level ${level}.
DO NOT repeat the topics they already learned. Build directly upon their existing knowledge.
Node 12 MUST be a comprehensive test, quiz, or practical capstone project.

Generate a JSON object with this EXACT structure:
{
  "milestones": [
    {
      "id": "${level}-0",
      "title": "advanced sub-topic title",
      "description": "2-3 sentences describing what this covers",
      "searchQuery": "Highly specific YouTube search query (e.g., '${topic} specific sub-topic tutorial')",
      "keyPoints": ["Advanced concept 1", "Advanced concept 2", "Advanced concept 3", "Advanced concept 4"],
      "estimatedMinutes": 50,
      "status": "locked",
      "xpReward": ${level * 40},
      "isRevision": false
    }
    // ... MUST HAVE EXACTLY 12 MILESTONES HERE
  ]
}

Return ONLY valid JSON, no markdown.`;

  const raw = await callAIPipeline(prompt, "application/json", userId, "/pathfinder/generate-level");

  const result = repairAndParseJSON(raw, "pathfinder/generate-level");
  if (!result.milestones || result.milestones.length === 0) {
    throw new Error("Invalid level structure from AI");
  }
  
  // Ensure the first node is unlocked for them to start
  result.milestones[0].status = "unlocked";

  return result.milestones;
}

/**
 * Generates highly structured, beautiful markdown study notes for a specific roadmap milestone.
 */
export async function generateStudyNotes(topic, milestone, answers = [], noteStyle = 'smart', userId = null) {
  const userReason = answers.find(a => a.question.toLowerCase().includes("why"))?.answer || "learning";
  const userGoal = answers.find(a => a.question.toLowerCase().includes("success"))?.answer || "mastery";

  let prompt = "";

  if (noteStyle === 'basic') {
    prompt = `You are a world-class expert educator.
Generate an exhaustive, high-fidelity, and deeply detailed study guide for this milestone:

Topic: ${topic}
Milestone: ${milestone.title}
Description: ${milestone.description || ""}
Key Points: ${(milestone.keyPoints || []).join(", ")}
User's Reason for learning: ${userReason}
User's 3-month success target: ${userGoal}

Your study guide MUST follow this exact Markdown structure and satisfy these strict guidelines:

# ${milestone.title}

## 🎯 What You'll Learn & Why It Matters
Explain the purpose of this milestone in depth. Why does it exist, what problem does it solve, and how does it fit into the broader topic? Relate it directly to the user's reason for learning: "${userReason}".

## 🔍 Core Concepts Explained
Provide an exhaustive breakdown of the sub-topics under this milestone.
Be extremely detailed. Explain the underlying rules, mechanics, and terminology. Use analogies if helpful. Do not summarize or gloss over edge cases. Teach this foundational aspect extremely well.

## 📋 Comparison Matrix
Include a clear Markdown table comparing key aspects, options, or dimensions of the sub-topics under this milestone (e.g., comparing different approaches, syntax, methods, tools, or concepts).

## 💻 Practical Demonstration & Examples
- If the topic is a programming language, framework, or software tool:
  Provide a clear "Common Pitfall / How NOT to do it" code block, followed by an explanation of the bug/error.
  Then show a "Best Practice / How to do it" code block with clean, modern code.
  Ensure code blocks are wrapped in standard triple-backticks specifying the correct language syntax (e.g., python, javascript, sql, bash, etc.).
- If the topic is non-technical (e.g., history, business, language, art):
  Provide a detailed "Common Misconception" section explaining a frequent error or incorrect belief, followed by an explanation of why it is incorrect.
  Then provide a "Best Practice / Correct Concept" section explaining the correct understanding or application.

## 💼 Core Interview Questions (Targeted for "${userReason}")
Identify 3-4 actual, high-quality questions related to this milestone (especially the tricky or fundamental ones that test deep understanding).
For each question, provide:
1. **The Question**
2. **The Ideal Answer** (what an expert or senior professional would say to impress the interviewer)
3. **Under-The-Hood Explanation** (the deep explanation of the mechanics/reasons behind the answer)

## ⚡ Interactive Practice & Exercises
Provide 2 small exercises, scenarios, or mental puzzles (with answers/explanations hidden under a "Spoiler" description or explanation below them) that the user can do to verify their understanding.

Ensure the tone is professional, encouraging, and highly educational. Generate the complete notes without placeholders.
Your word count and depth must dynamically adapt to the complexity of the milestone:
- For complex milestones (involving intricate rules, underlying architecture, or multi-step logic): Write a detailed, exhaustive study guide (800-1200 words) covering deep theory, edge cases, extensive examples, and detailed explanations.
- For simple or syntax-only milestones (straightforward definitions, basic terms, or simple conventions): Keep it concise and direct (400-600 words) with clear explanations and examples. Do NOT add unnecessary fluff or wordy explanations just to hit a high word count.`;
  } else if (noteStyle === 'visual') {
    prompt = `You are Kaevrix's Visual Storytelling Engine.
These notes prioritize understanding through visual storytelling rather than textual explanations.
Your objective is to make the learner understand concepts primarily through diagrams, Mermaid charts, comparison tables, visual hierarchies, timelines, execution flows, architecture diagrams, decision trees, and code walkthroughs.
A learner should be able to understand at least 70–80% of the topic simply by scrolling through the visuals.
Text exists only to connect visuals together.

Every major concept should first ask:
"Can this be shown instead of explained?"
If yes, show it.
Do not describe a process that can be drawn.
Do not describe relationships that can be mapped.
Do not describe architecture that can be diagrammed.

Generate professional Mermaid diagrams whenever they improve learning.
Use advanced Mermaid syntax. Avoid tiny A->B->C diagrams.
Prefer: layered diagrams, subgraphs, decision trees, execution flows, architecture diagrams, sequence diagrams, state diagrams, class diagrams, ER diagrams, timelines, mindmaps, journey diagrams.
Visuals should tell the story. The learner should feel like they are watching the concept unfold rather than reading about it.

CRITICAL MERMAID SYNTAX RULES & VALIDATION (MUST FOLLOW STRICTLY):
1. NO MIXING DIAGRAM TYPES: A single mermaid code block must use exactly ONE type.
   - NEVER put sequence diagram commands (like 'note over', 'Note over', 'participant') inside flowcharts/graphs ('graph LR' or 'graph TD').
   - NEVER mix timelines or mindmaps with graph arrows.
2. GRAPH DIRECTIVES: Start flowcharts/graphs with 'graph TD' or 'graph LR'.
3. STRICT DOUBLE-QUOTES FOR LABELS: EVERY node text label MUST be wrapped in double quotes inside brackets. For example:
   - Correct: A["File A (moduleA.js)"]
   - Incorrect: A[File A (moduleA.js)]
   - Correct: B{"Exports: Function/Variable"}
   - Incorrect: B{Exports: Function/Variable}
   Any node text that contains spaces, parentheses, brackets, colons, semi-colons, commas, or special characters MUST be wrapped in double quotes.
4. INDENTATION FOR TIMELINES & MINDMAPS: You MUST use exactly 4 spaces of indentation for nested elements in timelines and mindmaps to satisfy the parser. Do NOT write them flat. For example:
   timeline
       title Timeline Title
       section Section Name
           2009 : Event 1 : Event 2
5. NO MARKDOWN INSIDE LABELS: Do not use bold '**', italics '*', or other markdown styles inside the double-quoted node label (e.g., do NOT do: A["**My Node**"]). Keep label text clean and plain.
6. STYLING RULES: If applying custom node styles, use valid syntax:
   - Correct: style A fill:#d4af37,stroke:#333,stroke-width:2px;
   - Never use spaces after colons or incorrect hexadecimal formats.
7. SEQUENCE DIAGRAMS: Use 'sequenceDiagram' followed by 'participant ParticipantName as "Display Name"'.
8. MINDMAPS: Mindmaps must start with 'mindmap' and use indentation for hierarchy. Do NOT use arrows '-->' in mindmaps.
9. Ensure all Mermaid blocks are closed properly with triple-backticks.
10. Never invent Mermaid syntax. Generate Mermaid syntax strictly compatible with Mermaid v10+.

OUTPUT STRUCTURE & FORMATTING:
- Use whitespace, tables, visual comparisons, callouts, and icons.
- Paragraphs must be short and never exceed 4-5 lines. Avoid large walls of text.
- Whenever code appears, visualize its execution showing Input -> Execution -> Memory Changes -> Output using Mermaid diagrams whenever appropriate.
- Structure sections as: What? -> Why? -> How? -> Internally How? -> What Happens Next? -> Where Is This Used? -> What Can Go Wrong? -> Best Practices.

Topic: ${topic}
Milestone: ${milestone.title}
Description: ${milestone.description || ""}
Key Points: ${(milestone.keyPoints || []).join(", ")}
User's Reason for learning: ${userReason}
User's 3-month success target: ${userGoal}

Output ONLY the final Markdown formatted study guide.`;
  } else {
    prompt = `You are a world-class expert educator.
Generate an exhaustive, high-fidelity, and deeply detailed "Smart Study Guide" for this milestone.
Before generating the text, SILENTLY ask yourself the following self-reflection questions about the topic and milestone:
- Is this topic conceptual?
- Is this topic practical?
- Is this topic visual?
- Does this topic require memorization?
- Does this topic require logic?
- Does this topic involve comparisons?
- Is this beginner difficult?
- Does this topic involve sequences/steps?
- Does this topic require real-world examples?
- Is this topic interview/job relevant?
- Does this topic involve cause/effect?
- Does this topic require diagrams/flow explanation?
- Would exercises improve retention?
- Is this topic skill-based or theory-based?

DO NOT output the answers to these questions. Instead, dynamically construct the markdown output based on the "Yes" answers using these mapping rules:
* Conceptual → Explain deep ideas and underlying understanding.
* Practical → Add real-world usage and implementation examples with code/actions.
* Visual → Use flows, structures, and visual formatting (e.g., markdown mermaid flowcharts/diagrams if helpful).
* Memorization → Add summaries, repetition, and cheat-sheet style lists.
* Logic/Sequences/Steps → Add step-by-step numbered breakdowns.
* Comparisons → Always include a comparison matrix/table.
* Real-world examples → Add industry-specific use-cases.
* Interview relevant → Include deep interview questions and under-the-hood explanations.
* Exercises → Include interactive practice problems.

Topic: ${topic}
Milestone: ${milestone.title}
Description: ${milestone.description || ""}
Key Points: ${(milestone.keyPoints || []).join(", ")}
User's Reason for learning: ${userReason}
User's 3-month success target: ${userGoal}

Ensure the tone is professional, encouraging, and highly educational.
Output ONLY the final Markdown formatted study guide. Use beautiful typography, bolding, and structuring. Make the notes visually stunning and awesome.`;
  }

  try {
    const notes = await callAIPipeline(prompt, "text/plain", userId, "/pathfinder/study-notes");
    return notes.trim();
  } catch (err) {
    console.error(`[StudyNotes] AI study notes generation failed: ${err.message}`);
    return `## ${milestone.title || "Study Notes"}\n\n### 🎯 What You'll Learn\n${milestone.description || "Core concepts for this milestone."}\n\n### 📚 Key Points\n${(milestone.keyPoints || ["Study the fundamentals", "Practice regularly", "Build small projects"]).map(p => `- ${p}`).join("\n")}\n\n### ⚡ Quick Practice\nResearch this topic on YouTube and take notes on what surprises you most.`;
  }
}

/**
 * Generates both highly structured study notes and conceptual multiple-choice quiz questions
 * in a single LLM API prompt, returning a structured JSON response.
 */
export async function generateStudyNotesAndQuiz(topic, milestone, answers = [], noteStyle = 'smart', videoDetails = {}, userId = null) {
  const { videoId, videoTitle, videoDuration, isDeveloper, completedMilestones, difficulty, devGoal } = videoDetails;

  const userReason = answers.find(a => a.question.toLowerCase().includes("why"))?.answer || "learning";
  const userGoal = answers.find(a => a.question.toLowerCase().includes("success"))?.answer || "mastery";

  // 1. Fetch transcript if videoId is provided
  let transcriptText = "";
  let transcriptList = [];
  if (videoId) {
    try {
      console.log(`[NotesAndQuiz] Fetching transcript for: "${videoTitle || milestone.title}" (${videoId})`);
      transcriptList = await YoutubeTranscript.fetchTranscript(videoId);
      transcriptText = transcriptList.map(t => t.text).join(" ");
    } catch (err) {
      console.warn(`[NotesAndQuiz] Failed to fetch transcript:`, err.message);
    }
  }

  const parsedDuration = Number(videoDuration) || 300;
  const numInVideoQuestions = Math.min(20, Math.max(1, Math.round(parsedDuration / 200)));
  const segments = getTranscriptSegments(transcriptList, parsedDuration, numInVideoQuestions, videoTitle || milestone.title);
  
  const segmentsText = segments.map((seg, idx) => 
    `Segment ${idx + 1} (target timestamp: ${seg.timestamp}s, context range ${seg.timestamp - 90}s to ${seg.timestamp}s):\n"${seg.text}"`
  ).join("\n\n");

  // 1.5. If noteStyle is interview, perform a web search for the latest interview questions and patterns
  let interviewResearch = "";
  if (noteStyle === 'interview') {
    try {
      const { WebVector } = await import("webvector");
      const wvInstance = new WebVector({ store: { mode: 'session' } });
      const wvRes = await wvInstance.research(`latest ${milestone.title} interview questions and concepts for ${topic} ${new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}`, {
          topK: 4,
          maxOutputTokens: 2500,
          sessionId: `notes-${Date.now()}`
      });
      interviewResearch = `\nLATEST INTERVIEW RESEARCH FOR ${milestone.title}:\n${wvRes.markdown}\n`;
    } catch(e) {
      console.error("[Note Gen] Interview research failed:", e.message);
    }
  }

  // 2. Prepare goal steering and difficulty steering
  let goalSteering = "";
  if (devGoal === "Job") {
    goalSteering = `Prioritize interview readiness and real-world implementation.`;
  } else if (devGoal === "School / College") {
    goalSteering = `Prioritize academic understanding and definitions/theory.`;
  } else {
    goalSteering = `Prioritize practical understanding and real-world applications.`;
  }

  let completedList = "";
  if (completedMilestones && completedMilestones.length > 0) {
    completedList = `Here are the concepts the user has ALREADY studied in previous roadmap nodes:\n${completedMilestones.map(m => `- ${m}`).join("\n")}`;
  }

  // Notes prompt part based on noteStyle
  let notesGuidelines = "";
  let notesFormatSpec = "";

  if (noteStyle === 'basic') {
    notesFormatSpec = `"notes": "The complete markdown formatted study guide text string goes here. Use newlines (\\n) and proper markdown escape sequences."`;
    notesGuidelines = `
Your study guide MUST follow this exact Markdown structure:
# ${milestone.title}

## 🎯 What You'll Learn & Why It Matters
Explain the purpose of this milestone in depth. Relate it directly to the user's reason for learning: "${userReason}".

## 🔍 Core Concepts Explained
Provide an exhaustive breakdown of the sub-topics under this milestone. Explain the underlying rules, mechanics, and terminology.

## 📋 Comparison Matrix
Include a clear Markdown table comparing key aspects, options, or dimensions under this milestone.

## 💻 Practical Demonstration & Examples
Provide clear "Common Pitfall" vs "Best Practice" code blocks or misconceptions.

## 💼 Core Interview Questions
Identify 3-4 actual, high-quality questions related to this milestone, with Ideal Answer and Under-The-Hood Explanation.

## ⚡ Interactive Practice & Exercises
Provide 2 small exercises or mental puzzles with answers hidden below.
`;
  } else if (noteStyle === 'interview') {
    notesFormatSpec = `"notes": { "Exact Subtopic Name": "The markdown formatted string for this specific subtopic goes here." }`;
    notesGuidelines = `
You are preparing the user specifically for the CollegePur Full Stack Next.js Developer Intern interview on October 10, 2026.

Topic:
${milestone.title}

Goal:
Learn ONLY the knowledge required to confidently answer interview questions about this topic.

RESEARCH PRIORITY:
1. CollegePur-specific interview evidence
2. Official documentation
3. Recent junior/fresher frontend/full-stack interview questions
4. Reputable technical educational sources

${interviewResearch}

Do NOT teach the entire topic.

The guide MUST be broken down strictly by the following subtopics:
${milestone.keyPoints ? milestone.keyPoints.map(kp => '- ' + kp).join('\\n') : ''}

Your response MUST be an object mapping EACH subtopic EXACTLY to its markdown string.

For the markdown content of each subtopic, write freely and naturally. You do NOT need to follow a strict section-by-section template. Instead, flow naturally: explain the core concepts clearly in a few lines, provide practical code examples, and include highly relevant interview questions. Write it like a professional, engaging cheat-sheet.`;
  } else if (noteStyle === 'visual') {
    notesFormatSpec = `"notes": "The complete markdown formatted study guide text string goes here. Use newlines (\\n) and proper markdown escape sequences."`;
    notesGuidelines = `
You are Kaevrix's Visual Storytelling Engine.
These notes prioritize understanding through visual storytelling rather than textual explanations.
Your objective is to make the learner understand concepts primarily through diagrams, Mermaid charts, comparison tables, visual hierarchies, timelines, execution flows, architecture diagrams, decision trees, and code walkthroughs.
A learner should be able to understand at least 70–80% of the topic simply by scrolling through the visuals.
Text exists only to connect visuals together.

Every major concept should first ask:
"Can this be shown instead of explained?"
If yes, show it.
Do not describe a process that can be drawn.
Do not describe relationships that can be mapped.
Do not describe architecture that can be diagrammed.

Generate professional Mermaid diagrams whenever they improve learning.
Use advanced Mermaid syntax. Avoid tiny A->B->C diagrams.
Prefer: layered diagrams, subgraphs, decision trees, execution flows, architecture diagrams, sequence diagrams, state diagrams, class diagrams, ER diagrams, timelines, mindmaps, journey diagrams.
Visuals should tell the story. The learner should feel like they are watching the concept unfold rather than reading about it.

CRITICAL MERMAID SYNTAX RULES & VALIDATION (MUST FOLLOW STRICTLY):
1. NO MIXING DIAGRAM TYPES: A single mermaid code block must use exactly ONE type.
   - NEVER put sequence diagram commands (like 'note over', 'Note over', 'participant') inside flowcharts/graphs ('graph LR' or 'graph TD').
   - NEVER mix timelines or mindmaps with graph arrows.
2. GRAPH DIRECTIVES: Start flowcharts/graphs with 'graph TD' or 'graph LR'.
3. STRICT DOUBLE-QUOTES FOR LABELS: EVERY node text label MUST be wrapped in double quotes inside brackets. For example:
   - Correct: A["File A (moduleA.js)"]
   - Incorrect: A[File A (moduleA.js)]
   - Correct: B{"Exports: Function/Variable"}
   - Incorrect: B{Exports: Function/Variable}
   Any node text that contains spaces, parentheses, brackets, colons, semi-colons, commas, or special characters MUST be wrapped in double quotes.
4. INDENTATION FOR TIMELINES & MINDMAPS: You MUST use exactly 4 spaces of indentation for nested elements in timelines and mindmaps to satisfy the parser. Do NOT write them flat. For example:
   timeline
       title Timeline Title
       section Section Name
           2009 : Event 1 : Event 2
5. NO MARKDOWN INSIDE LABELS: Do not use bold '**', italics '*', or other markdown styles inside the double-quoted node label (e.g., do NOT do: A["**My Node**"]). Keep label text clean and plain.
6. STYLING RULES: If applying custom node styles, use valid syntax:
   - Correct: style A fill:#d4af37,stroke:#333,stroke-width:2px;
   - Never use spaces after colons or incorrect hexadecimal formats.
7. SEQUENCE DIAGRAMS: Use 'sequenceDiagram' followed by 'participant ParticipantName as "Display Name"'.
8. MINDMAPS: Mindmaps must start with 'mindmap' and use indentation for hierarchy. Do NOT use arrows '-->' in mindmaps.
9. Ensure all Mermaid blocks are closed properly with triple-backticks.
10. Never invent Mermaid syntax. Generate Mermaid syntax strictly compatible with Mermaid v10+.

OUTPUT STRUCTURE & FORMATTING:
- Use whitespace, tables, visual comparisons, callouts, and icons.
- Paragraphs must be short and never exceed 4-5 lines. Avoid large walls of text.
- Whenever code appears, visualize its execution showing Input -> Execution -> Memory Changes -> Output using Mermaid diagrams whenever appropriate.
- Structure sections as: What? -> Why? -> How? -> Internally How? -> What Happens Next? -> Where Is This Used? -> What Can Go Wrong? -> Best Practices.

CRITICAL JSON REQUIREMENT:
- The generated study notes MUST be returned as a single JSON-encoded string inside the "notes" property of the JSON response. Do not output raw markdown directly.
- The notes text must be properly escaped for inclusion in a JSON string (e.g., escape backslashes, escape double quotes, use \\n for newlines).
`;
  } else if (noteStyle === 'interactive') {
    notesFormatSpec = `"notes": {
    "topicName": "Name of the topic",
    "masteryCheckpoints": [
      {
        "id": "m-1",
        "title": "Title of the Mastery Challenge",
        "description": "Complete description of the final mastery programming challenge representing the end-goal of the lesson",
        "codeTemplate": "Code skeleton template or snippet for the challenge",
        "prerequisites": ["node-id-1", "node-id-2"]
      }
    ],
    "prerequisiteNodes": [
      {
        "id": "node-id-1",
        "title": "Title of this prerequisite concept",
        "difficulty": "Easy/Medium/Hard",
        "prerequisites": ["parent-node-id-optional"],
        "challenge": {
          "title": "Prerequisite challenge title",
          "description": "Challenge description testing this prerequisite concept specifically",
          "codeTemplate": "Code template or snippet for the challenge"
        },
        "explanation": {
          "story": "A highly engaging, story-based explanation. Walk the user through execution context, V8 memory allocation (heap/stack), or scope chains using clean analogies instead of definitions.",
          "visuals": {
            "type": "flowchart/memory/pipeline/compare",
            "nodes": [
              { "id": "n1", "label": "Node Label", "type": "stack/heap/scope/function/data", "details": "Description of what this represents" }
            ],
            "edges": [
              { "from": "n1", "to": "n2", "label": "Relation label" }
            ]
          }
        },
        "solutionBreakdown": {
          "timeline": [
            { "step": 1, "action": "Action taking place", "memory": "Stack/Heap memory changes at this step" }
          ],
          "walkthrough": "Complete step-by-step description breaking down how the code runs and how the solution works."
        }
      }
    ]
  }`;

    notesGuidelines = `
You are Kaevrix's Adaptive Learning and Visual Storytelling Engine.
Your task is to generate a comprehensive, structured, JSON-based lesson driven by an adaptive challenge-first learning philosophy.
The notes must NOT be written in markdown. Instead, they must be returned as a nested JSON object under the "notes" key.

Core Philosophy & Structure:
1. CHALLENGE-FIRST GRAPH: Build a dependency graph of concepts. The top layer consists of the "masteryCheckpoints" (the end goals). The lower layers are the "prerequisiteNodes" which decompose the concepts backwards.
2. NO WALLS OF TEXT: All text in the "story" must be structured like a walk-through story, describing V8 internals (heap/stack allocation, call stack ticks, scope chains, event loops) using analogies or step-by-step execution. Keep it under 10 lines of high-impact explanation.
3. VISUALS FORMATTING: For each prerequisite node, design a "visuals" object representing a simple concept map. This map will be rendered using React Flow. Nodes must have clean labels and distinct types (like "stack", "heap", "scope", "function", "data") and explain state transitions clearly.
4. SOLUTION BREAKDOWN: Provide a detailed code walkthrough and a "timeline" describing the dynamic step-by-step execution of the challenge, detailing stack/heap memory modifications.
5. PEDAGOGICAL EXPANSION: Do not limit yourself to the transcript. If explaining the topic requires introducing underlying fundamentals (e.g. lexical environments, execution contexts, closure references), inject them in the prerequisite nodes to build a robust, complete mental model.

Structure the "notes" property of the response as a JSON object, NOT a string!
`;
  } else {
    notesFormatSpec = `"notes": "The complete markdown formatted study guide text string goes here. Use newlines (\\n) and proper markdown escape sequences."`;
    notesGuidelines = `
Dynamically construct a "Smart Study Guide" based on these rules:
- Conceptual: Explain deep ideas and underlying understanding.
- Practical: Add real-world usage and implementation examples with code/actions.
- Visual: Use flows and visual formatting (e.g., markdown mermaid flowcharts/diagrams if helpful).
- Memorization: Add summaries and cheat-sheet style lists.
- Logic/Sequences/Steps: Add step-by-step numbered breakdowns.
- Comparisons: Always include a comparison matrix/table.
- Real-world examples: Add industry-specific use-cases.
- Interview relevant: Include deep interview questions and under-the-hood explanations.
- Exercises: Include interactive practice problems.
`;
  }

  const prompt = `You are a world-class technical educator, interviewer, and quiz generator for the Kaevrix educational platform.
Your task is to generate BOTH:
1. Exhaustive study notes matching the noteStyle "${noteStyle}".
2. A comprehensive conceptual multiple-choice quiz (postVideoQuestions and inVideoQuestions) based on the content of the video and the study topics.

VIDEO DETAILS:
Title: "${videoTitle || milestone.title}"
${transcriptText ? `Transcript Summary:\n"""\n${transcriptText.substring(0, 5000)}\n"""` : "(No transcript available)"}

IN-VIDEO TRANSCRIPT SEGMENTS:
${segmentsText || "(No transcript segments available)"}

MILESTONE DETAILS:
Topic: ${topic}
Milestone: ${milestone.title}
Description: ${milestone.description || ""}
Key Points: ${(milestone.keyPoints || []).join(", ")}
User's Reason for learning: ${userReason}
User's 3-month success target: ${userGoal}

${goalSteering}
${completedList}

INSTRUCTIONS FOR STUDY NOTES:
- Generate a detailed study guide following these rules:
${notesGuidelines}

INSTRUCTIONS FOR QUIZ QUESTIONS:
- All questions MUST be multiple-choice conceptual questions. Do NOT generate coding challenges or any question with type "coding" where the user has to write code.
- Structure each question in postVideoQuestions as:
  {
    "type": "conceptual",
    "title": "Short title",
    "question": "Conceptual multiple-choice question text?",
    "options": ["Option 0", "Option 1", "Option 2", "Option 3"],
    "answerIndex": 0,
    "explanation": "Detailed technical explanation.",
    "points": 100
  }
- Structure each question in inVideoQuestions as:
  {
    "question": "Pop quiz question testing segment details?",
    "options": ["Opt 0", "Opt 1", "Opt 2", "Opt 3"],
    "answerIndex": 1,
    "points": 50
  }
- Generate exactly 5 conceptual questions for postVideoQuestions.
- Generate exactly ${numInVideoQuestions} inVideoQuestions matching the video segments.

FORMAT SPECIFICATION:
Respond ONLY with a valid JSON object matching the format below. Do not wrap the JSON in markdown blocks (like \`\`\`json).
{
  "notes": ${notesFormatSpec},
  "postVideoQuestions": [
    // exactly 5 conceptual questions
  ],
  "inVideoQuestions": [
    // exactly ${numInVideoQuestions} in-video questions
  ]
}`;

  try {
    const resultText = await callAIPipeline(prompt, "application/json", userId, "/pathfinder/study-notes-and-quiz");

    // Try parsing the combined JSON response (with LLM repair and regex fallback)
    let parsed;
    try {
      parsed = repairAndParseJSON(resultText, "study-notes-and-quiz");
    } catch (parseErr) {
      console.warn(`[NotesAndQuiz] repairAndParseJSON failed, attempting regex extraction:`, parseErr.message);
      try {
        let cleanText = resultText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "").trim();
        let notesExtracted = "";
        let postQuestions = [];
        let inQuestions = [];

        // Determine notes string by using index boundaries to bypass unescaped inner double quotes
        const notesKeyIndex = cleanText.indexOf('"notes"');
        if (notesKeyIndex !== -1) {
          const colonIndex = cleanText.indexOf(':', notesKeyIndex);
          if (colonIndex !== -1) {
            const startQuoteIndex = cleanText.indexOf('"', colonIndex + 1);
            if (startQuoteIndex !== -1) {
              let endKeyIndex = cleanText.indexOf('"postVideoQuestions"');
              if (endKeyIndex === -1) {
                endKeyIndex = cleanText.indexOf('"inVideoQuestions"');
              }
              if (endKeyIndex === -1) {
                endKeyIndex = cleanText.lastIndexOf('}');
              }
              if (endKeyIndex !== -1 && endKeyIndex > startQuoteIndex) {
                const endQuoteIndex = cleanText.lastIndexOf('"', endKeyIndex - 1);
                if (endQuoteIndex > startQuoteIndex) {
                  notesExtracted = cleanText.substring(startQuoteIndex + 1, endQuoteIndex);
                }
              }
            }
          }
        }

        // Clean up notes text and handle replacements
        if (notesExtracted) {
          notesExtracted = notesExtracted
            .replace(/\\"/g, '"')
            .replace(/\\n/g, '\n')
            .replace(/\\t/g, '\t')
            .replace(/\\\\/g, '\\');
        } else {
          // Fallback to matching first markdown header block
          const markdownRegex = /(?:^|[\r\n])(#[\s\S]*?)(?:\{|\"postVideoQuestions)/i;
          const mdMatch = cleanText.match(markdownRegex);
          if (mdMatch) {
            notesExtracted = mdMatch[1].trim();
          }
        }

        // Extract postVideoQuestions array
        const postQuestionsRegex = /"postVideoQuestions"\s*:\s*(\[[\s\S]*?\])/i;
        const postMatch = cleanText.match(postQuestionsRegex);
        if (postMatch) {
          try {
            postQuestions = JSON.parse(postMatch[1].replace(/,\s*([\]\}])/g, "$1"));
          } catch (_) {
            const objRegex = /\{[\s\S]*?\}/g;
            let m;
            while ((m = objRegex.exec(postMatch[1])) !== null) {
              try {
                postQuestions.push(JSON.parse(m[0].replace(/,\s*([\]\}])/g, "$1")));
              } catch (_) {}
            }
          }
        }

        // Extract inVideoQuestions array
        const inQuestionsRegex = /"inVideoQuestions"\s*:\s*(\[[\s\S]*?\])/i;
        const inMatch = cleanText.match(inQuestionsRegex);
        if (inMatch) {
          try {
            inQuestions = JSON.parse(inMatch[1].replace(/,\s*([\]\}])/g, "$1"));
          } catch (_) {
            const objRegex = /\{[\s\S]*?\}/g;
            let m;
            while ((m = objRegex.exec(inMatch[1])) !== null) {
              try {
                inQuestions.push(JSON.parse(m[0].replace(/,\s*([\]\}])/g, "$1")));
              } catch (_) {}
            }
          }
        }

        if (notesExtracted || postQuestions.length > 0) {
          parsed = {
            notes: notesExtracted,
            postVideoQuestions: postQuestions,
            inVideoQuestions: inQuestions
          };
          console.log("[NotesAndQuiz] Regex recovery successful!");
        } else {
          throw new Error("Could not extract any content using regex");
        }
      } catch (regexErr) {
        console.error("[NotesAndQuiz] Regex fallback parser also failed:", regexErr);
        throw parseErr;
      }
    }
    
    // Ensure all postVideoQuestions are marked conceptual and have valid keys
    if (parsed.postVideoQuestions && Array.isArray(parsed.postVideoQuestions)) {
      parsed.postVideoQuestions = parsed.postVideoQuestions.map(q => ({
        type: "conceptual",
        title: q.title || "Conceptual Question",
        question: q.question || "Conceptual multiple-choice question?",
        options: Array.isArray(q.options) && q.options.length >= 2 ? q.options : ["Option A", "Option B", "Option C", "Option D"],
        answerIndex: typeof q.answerIndex === "number" ? q.answerIndex : 0,
        explanation: q.explanation || "Detailed technical explanation.",
        points: typeof q.points === "number" ? q.points : 100
      }));
    }

    // Ensure all inVideoQuestions have valid keys
    if (parsed.inVideoQuestions && Array.isArray(parsed.inVideoQuestions)) {
      parsed.inVideoQuestions = parsed.inVideoQuestions.map(q => ({
        question: q.question || "Pop quiz question testing segment details?",
        options: Array.isArray(q.options) && q.options.length >= 2 ? q.options : ["Opt A", "Opt B", "Opt C", "Opt D"],
        answerIndex: typeof q.answerIndex === "number" ? q.answerIndex : 0,
        points: typeof q.points === "number" ? q.points : 50
      }));
    }

    if (parsed && parsed.notes && typeof parsed.notes === "object") {
      parsed.notes = JSON.stringify(parsed.notes);
    }

    return {
      notes: parsed.notes || `## ${milestone.title}\n\nNotes generated successfully.`,
      postVideoQuestions: parsed.postVideoQuestions || [],
      inVideoQuestions: parsed.inVideoQuestions || []
    };
  } catch (err) {
    console.error(`[NotesAndQuiz] AI combined generation failed: ${err.message}`);
    throw err;
  }
}

/**
 * Generates a mock quiz based on the video title as a fallback.
 */
function generateFallbackQuiz(title, duration = 300) {
  const parsedDuration = Number(duration) || 300;
  const normalizedTitle = title.toLowerCase();
  let postVideoQuestions = [];
  
  // Topic: JavaScript/Web Development
  if (normalizedTitle.includes("javascript") || normalizedTitle.includes("js") || normalizedTitle.includes("react") || normalizedTitle.includes("html") || normalizedTitle.includes("web dev") || normalizedTitle.includes("coding")) {
    postVideoQuestions = [
      {
        question: "What is the primary purpose of JavaScript in web development?",
        options: ["To style the layout and colors", "To add interactivity and dynamic behavior", "To store physical database files", "To configure server operating systems"],
        answerIndex: 1,
        points: 100
      },
      {
        question: "Which keyword is used to declare a block-scoped variable in modern JavaScript?",
        options: ["var", "define", "let", "global"],
        answerIndex: 2,
        points: 100
      },
      {
        question: "In React, what hook is commonly used to manage local state within a component?",
        options: ["useEffect", "useContext", "useState", "useReducer"],
        answerIndex: 2,
        points: 100
      },
      {
        question: "Which of the following is NOT a JavaScript data type?",
        options: ["String", "Float", "Boolean", "Undefined"],
        answerIndex: 1,
        points: 100
      },
      {
        question: "What does the DOM stand for in web technologies?",
        options: ["Document Object Model", "Digital Order Module", "Direct Output Mechanism", "Data Object Monitor"],
        answerIndex: 0,
        points: 100
      }
    ];
  }
  // Topic: Python / General Programming
  else if (normalizedTitle.includes("python") || normalizedTitle.includes("java") || normalizedTitle.includes("c++") || normalizedTitle.includes("programming") || normalizedTitle.includes("tutorial")) {
    postVideoQuestions = [
      {
        question: "What is the correct file extension for Python source files?",
        options: [".pt", ".py", ".pyt", ".python"],
        answerIndex: 1,
        points: 100
      },
      {
        question: "How do you start a comment in Python code?",
        options: ["// comment", "/* comment */", "# comment", "<!-- comment -->"],
        answerIndex: 2,
        points: 100
      },
      {
        question: "What is the output of len([1, 2, 3]) in Python?",
        options: ["2", "3", "4", "An error is thrown"],
        answerIndex: 1,
        points: 100
      },
      {
        question: "Which data structure in Python is ordered, mutable, and allows duplicate elements?",
        options: ["List", "Set", "Tuple", "Dictionary"],
        answerIndex: 0,
        points: 100
      },
      {
        question: "What is the purpose of the 'git' system?",
        options: ["Writing documentation", "Compiling machine code", "Version control tracking of changes", "Deploying website hosting"],
        answerIndex: 2,
        points: 100
      }
    ];
  }
  // Topic: Science / Physics / Space / Nature
  else if (normalizedTitle.includes("science") || normalizedTitle.includes("space") || normalizedTitle.includes("quantum") || normalizedTitle.includes("physics") || normalizedTitle.includes("earth") || normalizedTitle.includes("nature")) {
    postVideoQuestions = [
      {
        question: "What is the approximate speed of light in a vacuum?",
        options: ["300,000 km/s", "150,000 km/s", "1,000,000 km/s", "10,000 km/s"],
        answerIndex: 0,
        points: 100
      },
      {
        question: "Which planet in our solar system is known as the Red Planet?",
        options: ["Venus", "Mars", "Jupiter", "Saturn"],
        answerIndex: 1,
        points: 100
      },
      {
        question: "What is the chemical symbol for water?",
        options: ["O2", "CO2", "H2O", "HO2"],
        answerIndex: 2,
        points: 100
      },
      {
        question: "What force holds galaxies together and keeps planets in orbit?",
        options: ["Electromagnetism", "Friction", "Gravity", "Strong nuclear force"],
        answerIndex: 2,
        points: 100
      },
      {
        question: "What is the name of our home galaxy?",
        options: ["Andromeda", "The Milky Way", "Sombrero Galaxy", "Triangulum"],
        answerIndex: 1,
        points: 100
      }
    ];
  }
  // Topic: Gaming / Video Games
  else if (normalizedTitle.includes("game") || normalizedTitle.includes("gaming") || normalizedTitle.includes("minecraft") || normalizedTitle.includes("fortnite") || normalizedTitle.includes("zelda") || normalizedTitle.includes("gta")) {
    postVideoQuestions = [
      {
        question: "Which of the following is considered the best-selling video game of all time?",
        options: ["Tetris", "Grand Theft Auto V", "Minecraft", "Super Mario Bros."],
        answerIndex: 2,
        points: 100
      },
      {
        question: "What is the primary developer of the Mario and Zelda franchises?",
        options: ["Sony Interactive", "Nintendo", "Sega", "Ubisoft"],
        answerIndex: 1,
        points: 100
      },
      {
        question: "In gaming, what does 'NPC' stand for?",
        options: ["New Player Character", "Non-Player Character", "Net Play Controller", "Neutral Power Center"],
        answerIndex: 1,
        points: 100
      },
      {
        question: "Which console was released by Sony in the year 2020?",
        options: ["PlayStation 4 Pro", "PlayStation 5", "Xbox Series X", "PlayStation Portal"],
        answerIndex: 1,
        points: 100
      },
      {
        question: "What is the name of the main block-building protagonist in Minecraft?",
        options: ["Alex", "Steve", "notch", "Creeper"],
        answerIndex: 1,
        points: 100
      }
    ];
  }
  // Generic Fallback (suitable for any video)
  else {
    postVideoQuestions = [
      {
        question: `What is the primary topic of the video: "${title}"?`,
        options: [
          "A scientific overview of historical events",
          "A detailed review, explanation, or presentation of the subject matter",
          "A fictional short story depicting space travel",
          "An advertisement promoting an energy drink brand"
        ],
        answerIndex: 1,
        points: 100
      },
      {
        question: "Which of the following is a good strategy to retain information from this video?",
        options: [
          "Playing it in the background at 4x speed while sleeping",
          "Active listening, taking notes, and answering follow-up questions",
          "Immediately closing the browser tab after 10 seconds",
          "Muting the volume and staring at the wall"
        ],
        answerIndex: 1,
        points: 100
      },
      {
        question: "If a viewer has doubts about a claim made in the video, what is the best next step?",
        options: [
          "Accept it blindly without any further questioning",
          "Cross-reference the information with peer-reviewed sources or trusted documentation",
          "Write an angry comment in all capital letters",
          "Never watch videos on the internet again"
        ],
        answerIndex: 1,
        points: 100
      },
      {
        question: "What makes digital video formats (like YouTube) effective for modern learning?",
        options: [
          "They completely replace teachers and books forever",
          "They allow visual demonstration, self-paced pausing, and easy repeating",
          "They consume high bandwidth and deplete device batteries",
          "They guarantee a 100% grade in all college exams"
        ],
        answerIndex: 1,
        points: 100
      },
      {
        question: "In an online educational duel, what is the most honorable way to win?",
        options: [
          "Guessing randomly as fast as possible",
          "Watching the video carefully, understanding it, and answering accurately",
          "Hacking the website database to inject score points",
          "Distracting the opponent by spamming the chat panel"
        ],
        answerIndex: 1,
        points: 100
      }
    ];
  }

  // Generate in-video questions dynamically based on duration (minimum 1)
  const numInVideoQuestions = Math.min(20, Math.max(1, Math.round(parsedDuration / 200)));
  const halfDuration = parsedDuration / 2;
  const endLimit = parsedDuration - Math.min(30, parsedDuration * 0.15); // Leave at least 15% or 30s at the end
  
  const inVideoQuestions = [];
  for (let i = 0; i < numInVideoQuestions; i++) {
    let timestamp;
    if (numInVideoQuestions === 1) {
      timestamp = Math.round((halfDuration + endLimit) / 2);
    } else {
      timestamp = Math.round(halfDuration + i * ((endLimit - halfDuration) / (numInVideoQuestions - 1)));
    }
    timestamp = Math.max(1, Math.min(parsedDuration - 2, timestamp));

    inVideoQuestions.push({
      question: `Segment Pop Quiz ${i + 1}: Based on the information presented leading up to the ${Math.floor(timestamp / 60)}m ${timestamp % 60}s mark, what is the correct takeaway?`,
      options: [
        "Pay active attention to the key points and explanation details",
        "Assume the narrator is incorrect and skip to the end",
        "Answer as fast as possible without reading the question text",
        "Rely solely on luck and select the last option"
      ],
      answerIndex: 0,
      points: 50,
      timestamp
    });
  }

  return {
    postVideoQuestions,
    inVideoQuestions,
    captions: []
  };
}

/**
 * Helper to segment the transcript to get context for pop quizzes
 */
function getTranscriptSegments(transcriptList, duration, numQuestions, title) {
  const parsedDuration = Number(duration) || 300;
  if (!transcriptList || transcriptList.length === 0) return [];
  
  const halfDuration = parsedDuration / 2;
  const endLimit = parsedDuration - Math.min(30, parsedDuration * 0.15);
  const segments = [];
  
  for (let i = 0; i < numQuestions; i++) {
    let timestamp;
    if (numQuestions === 1) {
      timestamp = Math.round((halfDuration + endLimit) / 2);
    } else {
      timestamp = Math.round(halfDuration + i * ((endLimit - halfDuration) / (numQuestions - 1)));
    }
    timestamp = Math.max(1, Math.min(parsedDuration - 2, timestamp));
    
    const windowStart = Math.max(0, timestamp - 90);
    const windowEnd = timestamp;
    
    // Filter transcript items in this window (YoutubeTranscript offset is in ms)
    const itemsInWindow = transcriptList.filter(item => {
      const offsetSec = item.offset > 1000 ? item.offset / 1000 : item.offset;
      return offsetSec >= windowStart && offsetSec <= windowEnd;
    });
    
    const segmentText = itemsInWindow.map(item => item.text).join(" ");
    segments.push({
      timestamp,
      text: segmentText || `Discussing details related to "${title}" leading up to this segment.`
    });
  }
  
  return segments;
}

function checkIsDeveloper(title, topic, why) {
  const text = `${title || ""} ${topic || ""} ${why || ""}`.toLowerCase();
  const devKeywords = [
    "developer", "engineer", "programming", "coding", "software", "web dev",
    "frontend", "backend", "fullstack", "full stack", "javascript", "python",
    "react", "node", "java", "c++", "c#", "rust", "go language", "golang", "devops",
    "data science", "machine learning", "database", "sql", "html", "css", "git", "leet", "leetcode", "hacker", "hackerrank"
  ];
  return devKeywords.some(keyword => text.includes(keyword));
}

function generateFallbackDevQuiz(title, duration = 300) {
  const parsedDuration = Number(duration) || 300;
  
  const postVideoQuestions = [
    {
      type: "coding",
      title: "Reverse a String",
      difficulty: "Easy",
      question: "Write a function `solve(str)` that takes a string `str` and returns the string reversed.\n\n### Examples:\n- `solve(\"hello\")` should return `\"olleh\"`\n- `solve(\"world\")` should return `\"dlrow\"`",
      starterCode: "function solve(str) {\n  // Write your code here\n  \n}",
      testCases: [
        { input: JSON.stringify("hello"), expected: JSON.stringify("olleh") },
        { input: JSON.stringify("world"), expected: JSON.stringify("dlrow") },
        { input: JSON.stringify(""), expected: JSON.stringify("") }
      ],
      solution: "function solve(str) { return str.split('').reverse().join(''); }",
      points: 100
    },
    {
      type: "coding",
      title: "Sum of Array Elements",
      difficulty: "Easy",
      question: "Write a function `solve(arr)` that takes an array of numbers and returns the sum of all elements.\n\n### Examples:\n- `solve([1, 2, 3])` should return `6`\n- `solve([-1, 5])` should return `4`",
      starterCode: "function solve(arr) {\n  // Write your code here\n  \n}",
      testCases: [
        { input: JSON.stringify([1, 2, 3]), expected: JSON.stringify(6) },
        { input: JSON.stringify([-1, 5]), expected: JSON.stringify(4) },
        { input: JSON.stringify([]), expected: JSON.stringify(0) }
      ],
      solution: "function solve(arr) { return arr.reduce((a, b) => a + b, 0); }",
      points: 100
    },
    {
      type: "conceptual",
      title: "Scope in JavaScript",
      question: "Which of the following keywords declares a block-scoped local variable in modern JavaScript?",
      options: ["var", "let", "define", "global"],
      answerIndex: 1,
      explanation: "The `let` and `const` keywords declare variables that are block-scoped, meaning they are only accessible within the block in which they are defined. `var` is function-scoped.",
      points: 100
    },
    {
      type: "coding",
      title: "Check Even Number",
      difficulty: "Easy",
      question: "Write a function `solve(n)` that returns `true` if the integer `n` is even, and `false` if it is odd.\n\n### Examples:\n- `solve(4)` should return `true`\n- `solve(7)` should return `false`",
      starterCode: "function solve(n) {\n  // Write your code here\n  \n}",
      testCases: [
        { input: "4", expected: "true" },
        { input: "7", expected: "false" },
        { input: "0", expected: "true" }
      ],
      solution: "function solve(n) { return n % 2 === 0; }",
      points: 100
    },
    {
      type: "conceptual",
      title: "Promises and Async/Await",
      question: "What does an `async` function always return in JavaScript?",
      options: ["A Promise", "The resolved value", "undefined", "A callback function"],
      answerIndex: 0,
      explanation: "An async function always returns a Promise. If the function returns a value, the Promise is resolved with that value. If it throws an error, the Promise is rejected with that error.",
      points: 100
    }
  ];

  // Generate in-video questions dynamically based on duration (minimum 1)
  const numInVideoQuestions = Math.min(20, Math.max(1, Math.round(parsedDuration / 200)));
  const halfDuration = parsedDuration / 2;
  const endLimit = parsedDuration - Math.min(30, parsedDuration * 0.15);
  
  const inVideoQuestions = [];
  for (let i = 0; i < numInVideoQuestions; i++) {
    let timestamp;
    if (numInVideoQuestions === 1) {
      timestamp = Math.round((halfDuration + endLimit) / 2);
    } else {
      timestamp = Math.round(halfDuration + i * ((endLimit - halfDuration) / (numInVideoQuestions - 1)));
    }
    timestamp = Math.max(1, Math.min(parsedDuration - 2, timestamp));

    inVideoQuestions.push({
      question: `Segment Pop Quiz ${i + 1}: Based on the information presented leading up to the ${Math.floor(timestamp / 60)}m ${timestamp % 60}s mark, what is the correct takeaway?`,
      options: [
        "Pay active attention to the key points and explanation details",
        "Assume the narrator is incorrect and skip to the end",
        "Answer as fast as possible without reading the question text",
        "Rely solely on luck and select the last option"
      ],
      answerIndex: 0,
      points: 50,
      timestamp
    });
  }

  return {
    postVideoQuestions,
    inVideoQuestions,
    captions: []
  };
}

/**
 * Generates quiz questions for a video (both post-video and in-video pop quizzes).
 * It first tries to fetch the transcript, then calls Ollama (gemma4:e4b) to create the quiz.
 * Falls back to Gemini API or smart default questions if necessary.
 */
export async function generateQuizForVideo(videoId, title, duration = 300, topic = "", why = "", isDeveloper = false, completedMilestones = [], difficulty = "Medium", devGoal = "", userId = null) {
  const parsedDuration = Number(duration) || 300;
  
  // Detect developer topic
  const isDev = isDeveloper || checkIsDeveloper(title, topic, why);
  
  // 1. Try to fetch video transcript
  let transcriptText = "";
  let transcriptList = [];
  if (videoId) {
    try {
      console.log(`[Transcript] Fetching transcript for video: "${title}" (${videoId})`);
      transcriptList = await YoutubeTranscript.fetchTranscript(videoId);
      transcriptText = transcriptList.map(t => t.text).join(" ");
      console.log(`[Transcript] Successfully fetched transcript of length ${transcriptText.length} characters.`);
    } catch (err) {
      console.warn(`[Transcript] Failed to fetch transcript for video "${title}" (${videoId}):`, err.message);
    }
  }

  // Calculate dynamic count of in-video questions (minimum 1)
  const numInVideoQuestions = Math.min(20, Math.max(1, Math.round(parsedDuration / 200)));
  const segments = getTranscriptSegments(transcriptList, parsedDuration, numInVideoQuestions, title);
  
  const segmentsText = segments.map((seg, idx) => 
    `Segment ${idx + 1} (target timestamp: ${seg.timestamp}s, transcript context range ${seg.timestamp - 90}s to ${seg.timestamp}s):\n"${seg.text}"`
  ).join("\n\n");

  // 2. Formulate the quiz prompt
  let prompt = "";
  if (isDev) {
    let completedList = "";
    if (completedMilestones && completedMilestones.length > 0) {
      completedList = `Here are the concepts the user has ALREADY studied/completed in previous roadmap nodes:
${completedMilestones.map(m => `- ${m}`).join("\n")}`;
    }

    let goalSteering = "";
    if (devGoal === "Job") {
      goalSteering = `Prioritize interview readiness and real-world implementation.
Favor: Coding challenges, Debugging, Feature building, Code review, Modification tasks.
Generate questions similar to those encountered in junior developer interviews and take-home assignments.`;
    } else if (devGoal === "School / College") {
      goalSteering = `Prioritize academic understanding.
Favor: Concepts, Definitions, Theory, Explanations, Exam-style questions.`;
    } else if (devGoal === "Knowledge" || !devGoal) {
      goalSteering = `Prioritize practical understanding and curiosity.
Favor: Understanding why things work, Real-world usage, Practical applications.
Avoid excessive interview-style difficulty.`;
    }

    let difficultySteering = "";
    if (difficulty === "Hell") {
      difficultySteering = `HELL MODE CONSTRAINTS:
1. Verify capability, not completion: Do NOT verify if they watched the video. Test if they can DO the thing. Build a component, write a function, debug this snippet. Do not ask "What did the instructor say about X".
2. Question Count: Generate the minimum number of questions required to verify mastery. Do not force exactly 5. It can be 4, 8, 12, etc. Do not generate repetitive questions. Every question must test a unique skill.
3. Category Prioritization: The seven categories (Concept, Interview, Coding, Debugging, Code Review, Feature Building, Modification Tasks) are available. Use ONLY categories that are relevant to the topic. Prioritize categories that best verify mastery.
4. Spaced Repetition (Crucial): Provide a mix of questions: 70% testing the Current Topic, 20% testing Previous Topics (from the completed milestones list), and 10% Integrated Topics combining current and past knowledge.`;
    } else {
      difficultySteering = `STANDARD MODE CONSTRAINTS:
Generate EXACTLY 5 questions for the END of the video. Focus on the core basics covered in the video.`;
    }

    prompt = `You are an expert technical interviewer and quiz generator for the Kaevrix platform.
Your task is to generate a comprehensive developer-centric assessment (postVideoQuestions) and some short pop quizzes (inVideoQuestions).

${goalSteering}

${difficultySteering}

${completedList}

VIDEO DETAILS:
Title: "${title}"
${transcriptText ? `Transcript Summary:\n"""\n${transcriptText.substring(0, 5000)}\n"""` : "(No transcript available)"}

IN-VIDEO TRANSCRIPT SEGMENTS:
${segmentsText || "(No transcript segments available)"}

Instructions for postVideoQuestions:
- All questions MUST be multiple-choice conceptual questions. Do NOT generate coding challenges or any question with type "coding" where the user has to write code.
- For all questions, structure the JSON object as:
  {
    "type": "conceptual",
    "title": "Short title",
    "question": "Conceptual multiple-choice question text?",
    "options": ["Option 0", "Option 1", "Option 2", "Option 3"],
    "answerIndex": 0,
    "explanation": "Detailed technical explanation.",
    "points": 100
  }

Format specification:
Respond ONLY with a valid JSON object matching the format below. Do not include markdown blocks.
{
  "postVideoQuestions": [
    // Array of questions. Length is dynamic based on difficulty mode.
  ],
  "inVideoQuestions": [
    {
      "question": "Pop quiz question?",
      "options": ["Opt 0", "Opt 1", "Opt 2", "Opt 3"],
      "answerIndex": 1,
      "points": 50
    }
  ]
}`;
  } else {
    prompt = `You are an expert quiz generator for the Kaevrix educational platform.
Your task is to generate a comprehensive quiz consisting of two parts based on the content of a YouTube video:
1. exactly 5 general multiple choice questions for the END of the video (postVideoQuestions).
2. exactly ${numInVideoQuestions} in-video pop quiz questions (inVideoQuestions), each testing details presented in the corresponding segment transcript below.

VIDEO DETAILS:
Title: "${title}"
${transcriptText ? `Transcript Summary:\n"""\n${transcriptText.substring(0, 5000)}\n"""` : "(No transcript available)"}

IN-VIDEO TRANSCRIPT SEGMENTS:
${segmentsText || "(No transcript segments available)"}

Instructions:
1. Generate exactly 5 post-video questions.
2. Generate exactly ${numInVideoQuestions} in-video questions.
3. For each in-video question, it MUST test the viewer's memory or understanding of the events/concepts discussed in its corresponding Segment.
4. Each question must have exactly 4 options.
5. Respond ONLY with a valid JSON object matching the format below. Do not include markdown code blocks, backticks, or any conversational text.

Format specification:
{
  "postVideoQuestions": [
    {
      "question": "The post-video question text here?",
      "options": ["Option 0 text", "Option 1 text", "Option 2 text", "Option 3 text"],
      "answerIndex": 0, // integer index (0, 1, 2, or 3) of the correct option
      "points": 100
    }
  ],
  "inVideoQuestions": [
    {
      "question": "The segment-specific in-video question text here?",
      "options": ["Option 0 text", "Option 1 text", "Option 2 text", "Option 3 text"],
      "answerIndex": 1, // integer index of correct option
      "points": 50
    }
  ]
}
`;
  }

  const validateQuizData = (data) => {
    if (!data || typeof data !== "object") {
      throw new Error("Returned content is not a valid quiz object");
    }
    const postVideo = Array.isArray(data.postVideoQuestions) ? data.postVideoQuestions : [];
    const inVideo = Array.isArray(data.inVideoQuestions) ? data.inVideoQuestions : [];
    
    if (postVideo.length === 0) {
      throw new Error(`Expected at least 1 post-video question, got 0`);
    }
    if (inVideo.length === 0) {
      console.warn("No in-video questions generated. Ignoring validation failure.");
    }
    
    const validatedPostVideo = postVideo.map((q) => {
      if (q.type === "coding") {
        return {
          type: "coding",
          title: q.title || "Coding Challenge",
          difficulty: q.difficulty || "Medium",
          question: q.question || q.description || "Solve this coding problem.",
          starterCode: q.starterCode || "function solve(input) {\n  // Write code here\n}",
          testCases: Array.isArray(q.testCases) ? q.testCases.map(tc => ({
            input: typeof tc.input === "string" ? tc.input : JSON.stringify(tc.input),
            expected: typeof tc.expected === "string" ? tc.expected : JSON.stringify(tc.expected)
          })) : [
            { input: "1", expected: "1" }
          ],
          solution: q.solution || "",
          points: q.points || 100
        };
      } else {
        return {
          type: "conceptual",
          title: q.title || "Conceptual Question",
          question: q.question || q.question || "Trivia Question",
          options: Array.isArray(q.options) && q.options.length === 4 ? q.options : ["Option A", "Option B", "Option C", "Option D"],
          answerIndex: typeof q.answerIndex === "number" && q.answerIndex >= 0 && q.answerIndex <= 3 ? q.answerIndex : 0,
          explanation: q.explanation || "No explanation provided.",
          points: q.points || 100
        };
      }
    });
    
    // Inject programmatic timestamps to guarantee alignment
    const validatedInVideo = inVideo.map((q, idx) => ({
      question: q.question || `Pop Quiz from Video Segment`,
      options: Array.isArray(q.options) && q.options.length === 4 ? q.options : ["Option A", "Option B", "Option C", "Option D"],
      answerIndex: typeof q.answerIndex === "number" && q.answerIndex >= 0 && q.answerIndex <= 3 ? q.answerIndex : 0,
      points: q.points || 50,
      timestamp: segments[idx] ? segments[idx].timestamp : Math.round((parsedDuration / 2) + idx * (parsedDuration / 2 / numInVideoQuestions))
    }));
    
    return {
      postVideoQuestions: validatedPostVideo,
      inVideoQuestions: validatedInVideo
    };
  };

  try {
    const responseText = await callAIPipeline(prompt, "application/json", userId, "/quiz/generate");
    const quizData = repairAndParseJSON(responseText, "quiz/generate");
    const validated = validateQuizData(quizData);
    return { ...validated, captions: transcriptList };
  } catch (err) {
    console.warn(`[Quiz Generator] AI pipeline failed: ${err.message}. Using template fallback...`);
  }

  // 5. Fallback to pre-defined quiz templates if AI engines fail
  console.log(`[Quiz Generator Fallback] Using fallback quiz template for: "${title}"`);
  try {
    const rawFallback = isDev 
      ? generateFallbackDevQuiz(title, parsedDuration)
      : generateFallbackQuiz(title, parsedDuration);
    const validated = validateQuizData(rawFallback);
    return { ...validated, captions: transcriptList || [] };
  } catch (fallbackErr) {
    console.error(`[Quiz Generator] Fallback quiz generation failed: ${fallbackErr.message}`);
    throw new Error("Failed to generate quiz: Both local and remote AI engines failed.");
  }
}

/**
 * Generates custom Boss Battle questions, boss type, and intro dialog JIT.
 * Prioritizes local Ollama gemma4:e4b, falling back to Gemini API or a high-quality template.
 */
export async function generateBossQuestions(topic, milestone, userId = null) {
  const mTitle = milestone?.title || "Core Concepts";
  const mPoints = (milestone?.keyPoints || []).join(", ");
  const mDesc = milestone?.description || "";
  
  const prompt = `You are a game systems designer for the Kaevrix platform.
The user is challenging a Milestone Boss in the topic "${topic}".
Milestone: "${mTitle}"
Description: "${mDesc}"
Key Subtopics: ${mPoints}

Your task: Generate an epic boss battle setup. Choose one fitting boss type from this list:
- "Callback Demon" (for async, callbacks, network, promises, threads)
- "Scope Warden" (for variables, memory, closures, references, parameters)
- "DOM Destroyer" (for UI, HTML, CSS, frontend, DOM, events)
- "Syntax Sentinel" (for basics, loops, conditionals, parsing, basic syntax)
- "Garbage Collector" (for memory management, object lifecycle, OOP, class internals)

Generate exactly 5 advanced, conceptual multiple-choice questions about the key subtopics of this milestone. The questions should be challenging but fair.

Return ONLY a valid JSON object matching the format below. Do not include markdown code blocks, backticks, or any conversational text.

Format specification:
{
  "bossType": "Callback Demon", // One of: Callback Demon | Scope Warden | DOM Destroyer | Syntax Sentinel | Garbage Collector
  "bossIntro": "A short, epic, retro-style fighting game boss threat/quote tailored to the topic (e.g. 'I will garbage-collect your soul!')",
  "questions": [
    {
      "question": "The advanced conceptual question text here?",
      "options": ["Option 0", "Option 1", "Option 2", "Option 3"],
      "answerIndex": 0,
      "damageExplanation": "A short, punchy 1-2 sentence explanation of the correct mechanism to teach the user if they miss."
    }
  ]
}
`;

  const validateBossData = (data) => {
    if (!data || typeof data !== "object") {
      throw new Error("Returned content is not a valid boss object");
    }
    const qList = Array.isArray(data.questions) ? data.questions : [];
    if (qList.length !== 5) {
      throw new Error(`Expected exactly 5 questions, got ${qList.length}`);
    }
    const validBossTypes = ["Callback Demon", "Scope Warden", "DOM Destroyer", "Syntax Sentinel", "Garbage Collector"];
    const bossType = validBossTypes.includes(data.bossType) ? data.bossType : "Syntax Sentinel";
    const bossIntro = data.bossIntro || "Foolish mortal! You think your code compiles here?";
    
    const validatedQuestions = qList.map((q) => ({
      question: q.question || "Conceptual Challenge Question",
      options: Array.isArray(q.options) && q.options.length === 4 ? q.options : ["Option A", "Option B", "Option C", "Option D"],
      answerIndex: typeof q.answerIndex === "number" && q.answerIndex >= 0 && q.answerIndex <= 3 ? q.answerIndex : 0,
      damageExplanation: q.damageExplanation || "Make sure to review the core rules of this node."
    }));
    
    return { bossType, bossIntro, questions: validatedQuestions };
  };

  try {
    const responseText = await callAIPipeline(prompt, "application/json", userId, "/boss/generate");
    const bossData = repairAndParseJSON(responseText, "boss/generate");
    return validateBossData(bossData);
  } catch (err) {
    console.warn(`[Boss Generator] AI pipeline failed: ${err.message}. Using default template fallback...`);
  }

  // 3. Fallback to pre-defined questions
  console.log(`[Boss Generator Fallback] Using fallback boss questions for: "${mTitle}"`);
  
  // Choose boss type based on title keywords
  let bossType = "Syntax Sentinel";
  const lowerTitle = mTitle.toLowerCase();
  if (lowerTitle.includes("async") || lowerTitle.includes("callback") || lowerTitle.includes("promise") || lowerTitle.includes("network") || lowerTitle.includes("http")) {
    bossType = "Callback Demon";
  } else if (lowerTitle.includes("scope") || lowerTitle.includes("variable") || lowerTitle.includes("closure") || lowerTitle.includes("parameter")) {
    bossType = "Scope Warden";
  } else if (lowerTitle.includes("dom") || lowerTitle.includes("css") || lowerTitle.includes("html") || lowerTitle.includes("ui") || lowerTitle.includes("event")) {
    bossType = "DOM Destroyer";
  } else if (lowerTitle.includes("memory") || lowerTitle.includes("object") || lowerTitle.includes("oop") || lowerTitle.includes("class")) {
    bossType = "Garbage Collector";
  }

  const fallbackIntro = `You challenge the ${bossType}! Prepare to have your logic tested!`;

  const fallbackQuestions = [
    {
      question: `What is the primary concern when organizing topics under "${mTitle}"?`,
      options: [
        "Ensuring correct syntax and logical flow",
        "Decreasing font size to speed up loading",
        "Writing all code in a single line of text",
        "Ignoring errors and assuming they self-heal"
      ],
      answerIndex: 0,
      damageExplanation: "Logical structure and syntax rules are paramount to functional compilation."
    },
    {
      question: `Which of the following represents a major failure mode in "${mTitle}"?`,
      options: [
        "Unchecked variables leading to runtime reference exceptions",
        "Writing too many descriptive comments in the source file",
        "Using camelCase naming conventions instead of snake_case",
        "Formatting text using double quotes instead of single quotes"
      ],
      answerIndex: 0,
      damageExplanation: "Unchecked reference states or variables are the most common source of system crashes."
    },
    {
      question: `Why is deep understanding of "${mTitle}" critical for junior developers?`,
      options: [
        "It prevents common memory leaks and scoping issues",
        "It allows them to skip unit tests entirely",
        "It speeds up internet connection bandwidth",
        "It increases the screen refresh rate of the browser"
      ],
      answerIndex: 0,
      damageExplanation: "Proper structural habits eliminate logic errors, memory leaks, and scope pollution."
    },
    {
      question: `In production environments, what is the best practice for "${mTitle}"?`,
      options: [
        "Thorough validation, error containment, and structural checks",
        "Hardcoding values to save computation overhead",
        "Disabling console logging globally so errors go unnoticed",
        "Deleting the git history before every deployment"
      ],
      answerIndex: 0,
      damageExplanation: "Robust validation and error isolation ensure production builds remain resilient."
    },
    {
      question: `Which tool is standard for maintaining constraints in "${mTitle}"?`,
      options: [
        "Linter checks and code compilers/transpilers",
        "Image optimization compressors",
        "Browser history clean utilities",
        "Sound player controls"
      ],
      answerIndex: 0,
      damageExplanation: "Linters and strict compilers automatically catch formatting, scope, and validation issues."
    }
  ];

  return { bossType, bossIntro: fallbackIntro, questions: fallbackQuestions };
}

/**
 * Generates a comprehensive practice sheet for all milestones in a level,
 * dynamically tailored to the user's technology stack, goals, and difficulty settings.
 * Persists the output into MongoDB for fast subsequent loads.
 */
export async function generateLevelPracticeSheet(userId, topic, level, milestonesList, devGoal, devLanguage, difficulty) {
  console.log(`[Practice Sheet Gen] Starting level-wide generation for User: ${userId}, Topic: "${topic}", Level: ${level}`);

  const activeLanguage = devLanguage || topic;
  
  let goalSteering = "";
  if (devGoal === "Job") {
    goalSteering = `The user is preparing for a career or job interviews in "${activeLanguage}".
- Prioritize real-world implementation, debugging, system design, and coding interview challenges.
- For practical tasks, generate coding variants that resemble tech company interview questions (e.g., LeetCode-style, time/space complexity optimization constraints).
- Exclude dry academic theory that does not serve real-world readiness.`;
  } else if (devGoal === "School / College") {
    goalSteering = `The user is studying for academic exams or coursework in "${activeLanguage}".
- Focus on conceptual definitions, core academic theory, execution models, and pen-and-paper tracing exercises.
- Practical tasks should focus on foundational algorithms or standard curriculum exercises.`;
  } else {
    goalSteering = `The user is learning for general knowledge or hobbyist projects in "${activeLanguage}".
- Focus on practical applicability, debugging common gotchas, and explaining real-world utility.
- Avoid extreme interview difficulty. Make tasks engaging and self-contained.`;
  }

  let milestonesPrompt = milestonesList.map((m) => {
    const subtopicsList = Array.isArray(m.subtopics) ? m.subtopics.map(s => `- ${s}`).join("\n") : "";
    return `Milestone ID: "${m.id}"
Milestone Title: "${m.title}"
Subtopics:
${subtopicsList}`;
  }).join("\n\n");

  const prompt = `You are an expert curriculum designer and senior technical lead.
Your task is to generate a comprehensive self-practice sheet for a student learning "${activeLanguage}" at Level ${level}.
You must generate a practice sheet containing a balanced set of questions/tasks for **every milestone** listed below.

User Context & Goal:
${goalSteering}
Roadmap Difficulty Context: ${difficulty || "Medium"}

Milestones to generate practice sheets for:
${milestonesPrompt}

Requirements:
1. Dynamic Balance: For each milestone, dynamically decide how many questions to generate (at least 3 to 6 questions per milestone).
2. Difficulty Split: Categorize questions into "Easy", "Medium", and "Hard" difficulties.
3. Question Types: Each question must be either "theory" or "practical". 
   - If a topic is hands-on or code-focused, prioritize "practical" tasks.
   - If a topic is purely architectural, theoretical, or structural, prioritize "theory" questions.
   - If a milestone does not benefit from code tasks for the user's goal, do NOT generate practical tasks for it.
4. Language Alignment: If a question is practical/coding, all prompts, instructions, and code snippets MUST be written in "${activeLanguage}".
5. Complete Context:
   - For "theory": provide a clear "question", descriptive "guidance" (hints/points to include), and a detailed model "answer".
   - For "practical": provide a clear coding "question"/specification, "guidance" (algorithm outline or hints), a boilerplate "codeTemplate" in "${activeLanguage}", a model "answer" (walkthrough or solution implementation code), and 1-3 critical "variants" (e.g., alternative time complexity optimizations, or recursive vs iterative requirements).

Return ONLY a valid JSON object matching the format below. Do not include markdown code blocks, backticks, or any conversational text.

Format specification:
{
  "milestones": [
    {
      "milestoneId": "m1",
      "milestoneTitle": "JavaScript ES6+ Refresher",
      "questions": [
        {
          "id": "q_m1_1", // unique sequential ID
          "type": "theory", // "theory" | "practical"
          "difficulty": "Easy", // "Easy" | "Medium" | "Hard"
          "question": "Detailed question text here...",
          "guidance": "Hints or points the student should cover in their mind/code.",
          "answer": "Detailed model solution walkthrough or explanation here...",
          "codeTemplate": "Boilerplate code template string if practical, otherwise empty string",
          "variants": ["Optional alternate interview variant question 1", "Optional variant 2"]
        }
      ]
    }
  ]
}
`;

  const validatePracticeData = (data) => {
    if (!data || typeof data !== "object") {
      throw new Error("Returned content is not a valid practice sheet object");
    }
    const msList = Array.isArray(data.milestones) ? data.milestones : [];
    if (msList.length === 0) {
      throw new Error("Milestones list is empty or missing in AI response");
    }

    const validatedMilestones = msList.map((m) => {
      const questions = Array.isArray(m.questions) ? m.questions : [];
      return {
        milestoneId: m.milestoneId || "unknown_m",
        milestoneTitle: m.milestoneTitle || "Untitled Milestone",
        questions: questions.map((q, idx) => ({
          id: q.id || `q_${m.milestoneId || "m"}_${idx + 1}`,
          type: ["theory", "practical"].includes(q.type) ? q.type : "theory",
          difficulty: ["Easy", "Medium", "Hard"].includes(q.difficulty) ? q.difficulty : "Medium",
          question: q.question || "Practice Question",
          guidance: q.guidance || "Think about the core concepts.",
          answer: q.answer || "Review the study guides.",
          codeTemplate: q.codeTemplate || "",
          variants: Array.isArray(q.variants) ? q.variants : []
        }))
      };
    });

    return { milestones: validatedMilestones };
  };

  try {
    const responseText = await callAIPipeline(prompt, "application/json", userId, "/practice/generate");
    const practiceRaw = repairAndParseJSON(responseText, "practice/generate");
    const validatedData = validatePracticeData(practiceRaw);

    // Save to Mongoose database
    const savedDoc = await PracticeSheet.findOneAndUpdate(
      { userId, roadmapTopic: topic.toLowerCase(), level },
      {
        userId,
        roadmapTopic: topic.toLowerCase(),
        level,
        milestones: validatedData.milestones
      },
      { upsert: true, new: true }
    );
    console.log(`[Practice Sheet Gen] Saved practice sheet to database: ID: ${savedDoc._id}`);
    return savedDoc;

  } catch (err) {
    console.error(`[Practice Sheet Gen] Generation failed: ${err.message}. Generating fallback sheet...`);
    
    // Fallback template builder
    const fallbackMilestones = milestonesList.map((m) => {
      return {
        milestoneId: m.id,
        milestoneTitle: m.title,
        questions: [
          {
            id: `q_${m.id}_1`,
            type: "theory",
            difficulty: "Easy",
            question: `What are the core foundational concepts involved in "${m.title}"?`,
            guidance: "Define the fundamental components and why they are utilized.",
            answer: `The milestone "${m.title}" represents a key building block. Understanding its lifecycle, configuration parameters, and execution triggers ensures robust architecture.`,
            codeTemplate: "",
            variants: ["Explain it in simple layman terms."]
          },
          {
            id: `q_${m.id}_2`,
            type: "theory",
            difficulty: "Medium",
            question: `Describe a common failure pattern or bug when implementing "${m.title}".`,
            guidance: "Focus on scoping errors, resource leaks, or runtime exceptions.",
            answer: "Scoping pollution, uncaught rejections, or memory growth occur when lifecycle bounds are unmanaged. Implement lint checkers and strict error isolation.",
            codeTemplate: "",
            variants: ["How do we debug this failure pattern?"]
          }
        ]
      };
    });

    const fallbackDoc = await PracticeSheet.findOneAndUpdate(
      { userId, roadmapTopic: topic.toLowerCase(), level },
      {
        userId,
        roadmapTopic: topic.toLowerCase(),
        level,
        milestones: fallbackMilestones
      },
      { upsert: true, new: true }
    );
    return fallbackDoc;
  }
}


export async function generateDeepDiveQuestion(history, userId) {
  // history[0] will be the user's answer to "What do you want to learn?"
  const userTopic = history[0]?.answer || "a complex topic";
  const prompt = `You are an expert interviewer for a learning path generation platform.
The user wants to learn about: "${userTopic}".
We need to understand their exact goals, constraints, prior experience, and learning style to generate the perfect curriculum for them.

Generate 3 to 4 highly relevant follow-up questions to ask the user. 
For EACH question, you MUST provide 3-4 distinct options for them to choose from.
The last option for every single question MUST ALWAYS be exactly "Other (Let me write it)".

Respond ONLY in this exact JSON format:
{
  "questions": [
    {
      "question": "Your highly specific question 1 here?",
      "options": ["Option 1", "Option 2", "Option 3", "Other (Let me write it)"]
    },
    {
      "question": "Your highly specific question 2 here?",
      "options": ["Option A", "Option B", "Option C", "Other (Let me write it)"]
    }
  ]
}`;

  const raw = await callAIPipeline(prompt, "application/json", userId, "/pathfinder/deepdive-chat");
  return repairAndParseJSON(raw, "/pathfinder/deepdive-chat");
}

export async function generateSubtopicQuestions(userId, topic, level, milestone, subtopic) {
  let searchContext = "";
  try {
    console.log(`\n[generateSubtopicQuestions] 🌐 Starting 3 targeted live web searches for: "${subtopic}"...`);
    const { WebVector } = await import("webvector");
    const wvInstance = new WebVector({ store: { mode: 'session' } });
    
    const queries = [
      `"${subtopic}" commonly asked interview questions ${milestone.title}`,
      `"${subtopic}" tricky code output coding interview ${milestone.title}`,
      `"${subtopic}" common mistakes edge cases interview ${milestone.title}`
    ];
    
    let combinedMarkdown = "";
    for (const q of queries) {
      const wvRes = await wvInstance.research(q, {
        sessionId: `subtopic-gen-${userId}`,
        topK: 1,
        maxOutputTokens: 600
      });
      combinedMarkdown += wvRes.markdown + "\n\n";
    }
    
    searchContext = combinedMarkdown;
    console.log(`[generateSubtopicQuestions] ✅ Web searches successful! Injected context length: ${searchContext.length} chars\n`);
  } catch(e) {
    console.error(`\n[generateSubtopicQuestions] ❌ Web search FAILED or skipped for "${subtopic}":`, e.message, "\n");
  }

  const prompt = `You are an elite Senior Technical Interviewer in 2026 hiring for a Top-Tier role.
Context for generation:
- Domain Context: "${topic}"
- Module Context: "${milestone.title}"
- MAIN FOCUS (Target Subtopic): "${subtopic}"

CRITICAL INSTRUCTION: Your SOLE objective is to generate interview questions specifically about the MAIN FOCUS ("${subtopic}"). The Domain and Module contexts are provided purely for disambiguation, so you know exactly what environment the subtopic belongs to (e.g., distinguishing a Vanilla JS "const" from a React "const"). Do not generate general questions about "${topic}"; generate highly specific questions about "${subtopic}" grounded in the provided context.

Your task is to generate highly relevant, modern interview questions specifically about "${subtopic}".

Determine the optimal number of questions based on:
- complexity of the subtopic
- real-world interview frequency
- practical importance
- difficulty of the concept

Use these question categories as a toolbox:
1. Core concept
2. Tricky code/output
3. Debugging
4. Edge case
5. Application / trade-off / interview scenario

Do NOT generate exactly one question from every category.
- If the topic is coding-heavy, prioritize multiple code/output and debugging questions.
- If the topic is conceptual, prioritize core concept and application questions.
- If the topic is minor or straightforward, generate fewer questions.
- If the topic is highly important for interviews, generate more questions.

Question quality rules:
- Prioritize commonly tested interview knowledge over obscure language-specification trivia.
- Prioritize interview readiness over exhaustive coverage.
- Every question should test a meaningfully different concept, behavior, misconception, or scenario.
- Avoid redundant questions that test the same underlying behavior with superficial code changes.
- Prefer realistic interview scenarios over contrived examples.
- Do not force an edge-case or trade-off question when one would not be useful.
- Do not introduce framework-specific questions unless the subtopic genuinely requires it.
- Keep questions appropriate to the stated difficulty.
- Ensure every question and answer is technically accurate for modern JavaScript.
- Distinguish between classic scripts and ES modules when relevant.
- Never invent or assume JavaScript behavior.
- If a question is technically ambiguous, unusually niche, or has a questionable premise, replace it with a clearer, higher-value question.
- Prefer practical reasoning and code interpretation over trivia.

Formatting Rules:
- You MUST wrap ALL code snippets inside your \`question\` and \`answer\` strings with Markdown triple backticks (e.g. \`\`\`javascript ... \`\`\`). 
- NEVER output raw code as plain text. Our frontend syntax highlighter completely depends on these backticks to render properly.

Before returning the questions, internally verify:
1. Is every question technically correct?
2. Is the answer technically correct?
3. Is the question relevant to the subtopic?
4. Does it test something meaningfully different from the other questions?
5. Is it useful for a real interview?
6. Is the difficulty appropriate?

The goal is high-value interview preparation, not exhaustive coverage of the language specification.
Blend general theoretical concepts with practical coding scenarios. Ensure the data is up-to-date with 2026 standards.\n\nCRITICAL: These must be ONLY open-ended theoretical questions and coding problems. DO NOT INCLUDE ANY Multiple Choice Questions (MCQs), true/false, or fill-in-the-blanks.

Here is real-time search context from the internet containing the latest interview questions and trends for this exact subtopic. Ground your generated questions heavily on this factual evidence:
${searchContext}

Return ONLY valid JSON matching this exact structure (no markdown fences, just the raw JSON object):
{
  "questions": [
    {
      "id": "gen-unique-string-id",
      "type": "theory" or "practical",
      "difficulty": "Easy", "Medium", or "Hard",
      "question": "The interview question text",
      "guidance": "Brief hint on what the interviewer expects to hear",
      "answer": "Detailed answer and explanation",
      "codeTemplate": "Optional starting code snippet if practical"
    }
  ]
}
`;

  let result = null;
  const startTime = Date.now();
  try {
    const rawOutput = await callAIPipeline(prompt, "application/json", userId, "generateSubtopicQuestions");
    result = repairAndParseJSON(rawOutput, "generateSubtopicQuestions");
    if (!result || !result.questions) {
      throw new Error("Failed to parse valid questions JSON");
    }

    // Append to PracticeSheet
    if (userId) {
      let sheet = await PracticeSheet.findOne({ userId, roadmapTopic: topic.toLowerCase(), level: parseInt(level, 10) });
      if (!sheet) {
        sheet = new PracticeSheet({
          userId,
          roadmapTopic: topic.toLowerCase(),
          level: parseInt(level, 10),
          milestones: []
        });
      }
      
      let msObj = sheet.milestones.find(m => m.milestoneId === milestone.id);
      if (!msObj) {
        msObj = { milestoneId: milestone.id, milestoneTitle: milestone.title, questions: [] };
        sheet.milestones.push(msObj);
        msObj = sheet.milestones[sheet.milestones.length - 1]; 
      }
      
      msObj.questions.push(...result.questions.map(q => ({
        ...q,
        subtopicTitle: subtopic
      })));
      await sheet.save();
    }

    if (userId) {
      trackAICost(userId, "gemini-1.5-flash", 1000, 2000).catch(console.error);
    }

    return result.questions;
  } catch (err) {
    console.error("[generateSubtopicQuestions] Error:", err);
    throw err;
  }
}
