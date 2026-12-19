type BrainHints = {
  tiredness?: "low" | "medium" | "high";
  subjects?: string[];
  note?: string;
};

export async function optionalBrainHints(text: string): Promise<BrainHints | null> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return null;
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "Extract planner hints as JSON with keys tiredness (low|medium|high|null) and subjects (array of short subject names). Do not invent a schedule.",
          },
          { role: "user", content: text.slice(0, 2000) },
        ],
      }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;
    return JSON.parse(content) as BrainHints;
  } catch {
    return null;
  }
}
