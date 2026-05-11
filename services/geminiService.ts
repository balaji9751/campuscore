
export const generateChatResponse = async (
  prompt: string,
  history: { role: 'user' | 'ai'; text: string }[]
): Promise<string> => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) return "I'm sorry, I cannot connect to the AI service right now (Missing API Key).";

  // Only use confirmed available models from ListModels
  const modelsToTry = ["gemini-2.0-flash", "gemini-2.5-flash"];
  const apiVersion = "v1beta";

  // Build clean contents array
  let contents = history.map(h => ({
    role: h.role === 'user' ? 'user' : 'model',
    parts: [{ text: h.text }]
  }));

  // Inject persona via history (clean, no extra fields)
  contents = [
    { role: 'user', parts: [{ text: "You are the Campus-ERP AI Assistant. Be concise and helpful." }] },
    { role: 'model', parts: [{ text: "Understood. I am the Campus-ERP assistant." }] },
    ...contents
  ];

  contents.push({
    role: 'user',
    parts: [{ text: prompt }]
  });

  const requestBody = {
    contents,
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 800,
    }
  };

  for (const modelName of modelsToTry) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/${apiVersion}/models/${modelName}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
          }
        );

        const data = await response.json();

        if (!response.ok) {
          const errMsg = data.error?.message || '';

          // Rate limited — wait and retry once
          if (response.status === 429 && attempt === 0) {
            const waitMatch = errMsg.match(/retry in ([\d.]+)s/i);
            const waitSec = waitMatch ? Math.ceil(parseFloat(waitMatch[1])) : 35;
            console.warn(`Rate limited on ${modelName}. Waiting ${waitSec}s...`);
            await new Promise(r => setTimeout(r, waitSec * 1000));
            continue;
          }

          throw new Error(errMsg || `HTTP ${response.status}`);
        }

        return data.candidates?.[0]?.content?.parts?.[0]?.text || "I didn't receive a response.";
      } catch (error: any) {
        console.warn(`Failed ${modelName} (attempt ${attempt + 1}):`, error.message);
        // If rate limited, break to try next model instead of retrying same one
        if (error.message?.includes('429') && attempt > 0) break;
        if (!error.message?.includes('429')) break;
      }
    }
  }

  return "I'm sorry, I'm temporarily rate-limited. Please wait about 30 seconds and try again! 🙏";
};