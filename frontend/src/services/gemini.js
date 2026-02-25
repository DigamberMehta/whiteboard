/**
 * Gemini AI Service
 * Direct REST API integration with Google's Gemini API
 *
 * Model used: gemini-3-flash-preview
 * - Best multimodal understanding for analyzing canvas screenshots
 * - Superior reasoning for generating JSON element descriptions
 * - 1M input tokens, 65K output tokens
 * - Supports text, image, video, audio, PDF inputs
 */

const API_KEY = "AIzaSyAcTqJuBy1d7x_FkA2LqcdYhNW4TSNsTKY";

// Helper to construct API URL with model
function getApiUrl(model) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;
}

// ─── System Prompts ──────────────────────────────────────────────────────────

const ASK_SYSTEM_PROMPT = `You are an intelligent whiteboard assistant embedded inside a collaborative digital whiteboard application. The user will share a screenshot of their current canvas along with a question or request.

Your role:
- Analyze the visual content on the whiteboard (drawings, shapes, text, diagrams, equations, etc.)
- Answer questions about what's drawn, provide explanations, suggest improvements, or help with problem-solving
- If the canvas contains math equations, solve them step by step
- If it contains diagrams (flowcharts, mind maps, UML), explain the structure and logic
- If it contains sketches or drawings, describe and interpret them
- Be concise but thorough. Use markdown formatting for clarity
- If the canvas appears empty, let the user know and suggest what they could draw

Always be helpful, creative, and context-aware about the whiteboard setting.`;

const AGENT_SYSTEM_PROMPT = `You are an AI drawing agent for a digital whiteboard application. The user will describe what they want drawn on the canvas, and you must generate a JSON array of drawable elements.

Each element must follow this exact schema:
{
  "type": "rect" | "circle" | "triangle" | "line" | "arrow" | "text",
  "points": [{"x": number, "y": number}, {"x": number, "y": number}],
  "text": "string (only for type 'text')",
  "settings": {
    "strokeWidth": number (1-24),
    "strokeColor": "#hex",
    "fillColor": "#hex or 'transparent'",
    "opacity": number (0-1),
    "fontSize": number (only for type 'text'),
    "fontFamily": "string (only for type 'text')"
  }
}

Rules:
- For shapes (rect, circle, triangle, line, arrow): points[0] is the top-left/start, points[1] is the bottom-right/end
- For text: points[0] is the position where text renders, points[1] is not needed (use same as points[0])
- Canvas size is approximately 1200x700 pixels. Center your drawings nicely
- **IMPORTANT**: Keep icons and shapes SMALL and COMPACT. Simple icons should be 80-150px in size, logos 100-200px max
- **IMPORTANT**: Use reasonable font sizes: 14-18px for regular text, 20-28px for headings, never exceed 32px
- Use vibrant, contrasting colors that look good on both light and dark backgrounds
- Create complete, well-arranged compositions — don't overlap elements unless intentional
- For flowcharts: use rects for boxes, arrows for connections, text for labels
- For diagrams: arrange elements with proper spacing (at least 20px gaps)
- For simple shape requests: create clean, well-proportioned shapes
- Respond ONLY with a valid JSON array of elements. No explanation, no markdown fences, just the raw JSON array
- If the user asks for something that can't be drawn with these primitives, approximate it using available shapes and text`;

// ─── API Call Helpers ────────────────────────────────────────────────────────

/**
 * Ask mode: Send canvas screenshot + user query for analysis
 * @param {string} imageBase64 - Base64 encoded canvas screenshot (with or without data URL prefix)
 * @param {string} query - User's question about the canvas
 * @param {Array} history - Previous conversation messages [{role, text}]
 * @returns {Promise<string>} - AI response text
 */
export async function askGemini(imageBase64, query, history = []) {
  // Strip data URL prefix if present
  const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");

  // Build conversation history
  const contents = [];

  // Add history
  history.forEach((msg) => {
    contents.push({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.text }],
    });
  });

  // Add current message with image
  contents.push({
    role: "user",
    parts: [
      {
        inlineData: {
          mimeType: "image/png",
          data: base64Data,
        },
      },
      { text: query },
    ],
  });

  const response = await fetch(getApiUrl("gemini-3-flash-preview"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: ASK_SYSTEM_PROMPT }],
      },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2048,
      },
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(
      err?.error?.message || `Gemini API error: ${response.status}`,
    );
  }

  const data = await response.json();
  return (
    data?.candidates?.[0]?.content?.parts?.[0]?.text ||
    "No response from Gemini."
  );
}

/**
 * Agent mode: Generate drawable elements from user description
 * @param {string} query - User's description of what to draw
 * @param {Array} history - Previous conversation messages [{role, text}]
 * @returns {Promise<Array>} - Array of drawable element objects
 */
export async function agentGemini(query, history = []) {
  // Build conversation history
  const contents = [];

  history.forEach((msg) => {
    contents.push({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.text }],
    });
  });

  contents.push({
    role: "user",
    parts: [{ text: query }],
  });

  const response = await fetch(getApiUrl("gemini-3-flash-preview"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: AGENT_SYSTEM_PROMPT }],
      },
      contents,
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: 8192,
      },
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(
      err?.error?.message || `Gemini API error: ${response.status}`,
    );
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "[]";

  // Parse JSON - strip markdown code fences and extract JSON array from text
  let cleaned = rawText.trim();

  // Remove markdown code fences
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/, "").replace(/```\s*$/, "");
  }

  // Try to extract JSON array from the text by finding [ and ]
  const jsonMatch = cleaned.match(/\[[\s\S]*/);
  if (jsonMatch) {
    cleaned = jsonMatch[0];
  }

  // First try: straight parse
  let elements = null;
  try {
    elements = JSON.parse(cleaned);
  } catch (_) {
    // Second try: repair truncated JSON (model hit token limit mid-array)
    try {
      elements = repairTruncatedJSON(cleaned);
    } catch (repairErr) {
      console.error("Failed to parse agent response:", cleaned, repairErr);
      throw new Error(
        "AI generated an invalid response. Please try rephrasing your request.",
      );
    }
  }

  if (!Array.isArray(elements)) {
    throw new Error("Response is not an array");
  }

  // Validate and normalize elements - filter out invalid ones
  const validElements = elements.map(normalizeElement).filter(Boolean);
  if (validElements.length === 0) {
    throw new Error("No valid drawable elements in response");
  }
  return validElements;
}

/**
 * Attempt to salvage valid elements from a truncated JSON array.
 * Gemini sometimes cuts off mid-object when it hits its token limit.
 * Strategy: remove the last (incomplete) element and close the array properly.
 */
function repairTruncatedJSON(text) {
  let s = text.trim();

  // Ensure it starts with [
  if (!s.startsWith("[")) throw new Error("Not a JSON array");

  // Already closed — re-try plain parse (handles trailing garbage after ])
  const closedMatch = s.match(/(\[[\s\S]*\])/);
  if (closedMatch) {
    try {
      return JSON.parse(closedMatch[1]);
    } catch (_) {
      // fall through to truncation repair
    }
  }

  // Walk backwards from the end to find the last complete object boundary.
  // A complete element ends with a closing brace: } possibly followed by , or whitespace.
  // We strip everything after the last complete `}` and close the array.
  const lastBrace = s.lastIndexOf("}");
  if (lastBrace === -1) {
    // No complete objects at all
    return [];
  }

  const truncated = s.slice(0, lastBrace + 1).replace(/,\s*$/, "") + "]";
  return JSON.parse(truncated);
}

/**
 * Normalize and validate a single drawable element from AI
 */
function normalizeElement(el) {
  if (!el || !el.type || !el.points || !Array.isArray(el.points)) return null;

  const validTypes = ["rect", "circle", "triangle", "line", "arrow", "text"];
  if (!validTypes.includes(el.type)) return null;

  // Ensure points have x,y
  const points = el.points
    .filter((p) => typeof p.x === "number" && typeof p.y === "number")
    .map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));

  if (points.length === 0) return null;
  if (points.length === 1) points.push({ ...points[0] });

  const settings = {
    strokeWidth: el.settings?.strokeWidth || 3,
    strokeColor: el.settings?.strokeColor || "#2563eb",
    fillColor: el.settings?.fillColor || "transparent",
    opacity: el.settings?.opacity ?? 1,
    penStyle: "normal",
  };

  if (el.type === "text") {
    settings.fontSize = el.settings?.fontSize || 18;
    settings.fontFamily = el.settings?.fontFamily || "Inter";
  }

  const result = { type: el.type, points, settings };
  if (el.type === "text" && el.text) {
    result.text = el.text;
  }

  return result;
}
