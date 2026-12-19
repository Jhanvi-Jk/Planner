type WeatherPayload = {
  place: string;
  temperature: number | null;
  summary: string;
  tip: string;
  fetchedAt: string;
};

const cache = globalThis as unknown as { weatherCache?: { at: number; value: WeatherPayload } };

function tipFor(code: number, temp: number | null): string {
  if (code >= 51 && code <= 67) return "Bengaluru rain — keep the evening review indoors and start with the shortest block.";
  if (code >= 80) return "Showers around the city — finish outdoor errands early and protect the evening study slot.";
  if (temp !== null && temp >= 30) return "Warm afternoon — drink water before the next long block and keep the hardest subject earlier.";
  if (code <= 1) return "Clear Bengaluru sky — a good day to sit the timed paper, then log every miss.";
  return "Soft cloud cover — keep buffers between blocks and stop by the evening wrap-up.";
}

function summaryFor(code: number): string {
  if (code === 0) return "Clear";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Hazy";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Drizzle";
  if (code <= 82) return "Showers";
  return "Stormy";
}

export async function bengaluruWeather(): Promise<WeatherPayload> {
  const now = Date.now();
  if (cache.weatherCache && now - cache.weatherCache.at < 30 * 60 * 1000) return cache.weatherCache.value;
  try {
    const url =
      "https://api.open-meteo.com/v1/forecast?latitude=12.9716&longitude=77.5946&current=temperature_2m,weather_code&timezone=Asia%2FKolkata";
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error("weather failed");
    const data = (await response.json()) as { current?: { temperature_2m?: number; weather_code?: number } };
    const code = data.current?.weather_code ?? 1;
    const temperature = typeof data.current?.temperature_2m === "number" ? Math.round(data.current.temperature_2m) : null;
    const value: WeatherPayload = {
      place: "Bengaluru",
      temperature,
      summary: summaryFor(code),
      tip: tipFor(code, temperature),
      fetchedAt: new Date().toISOString(),
    };
    cache.weatherCache = { at: now, value };
    return value;
  } catch {
    return {
      place: "Bengaluru",
      temperature: null,
      summary: "Weather unavailable",
      tip: "Keep a 10-minute buffer between blocks and stop study by the evening wrap-up.",
      fetchedAt: new Date().toISOString(),
    };
  }
}
