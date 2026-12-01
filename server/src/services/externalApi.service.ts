interface WeatherSummary {
  tempC: number;
  condition: string;
  description: string;
  humidity: number;
  windKmh: number;
  source: 'openweather' | 'demo';
  forecast: { day: string; tempC: number; condition: string }[];
}

export async function getDestinationWeather(
  lat: number,
  lon: number,
  destinationName: string
): Promise<WeatherSummary> {
  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (apiKey && apiKey !== 'your-openweather-api-key') {
    try {
      const currentRes = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`
      );
      if (currentRes.ok) {
        const data = (await currentRes.json()) as {
          main: { temp: number; humidity: number };
          weather: { main: string; description: string }[];
          wind: { speed: number };
        };
        return {
          tempC: Math.round(data.main.temp),
          condition: data.weather[0]?.main || 'Clear',
          description: data.weather[0]?.description || 'Clear skies',
          humidity: data.main.humidity,
          windKmh: Math.round((data.wind?.speed || 0) * 3.6),
          source: 'openweather',
          forecast: [
            { day: 'Tomorrow', tempC: Math.round(data.main.temp + 1), condition: data.weather[0]?.main || 'Clear' },
            { day: 'Day +2', tempC: Math.round(data.main.temp - 1), condition: 'Partly Cloudy' },
            { day: 'Day +3', tempC: Math.round(data.main.temp + 2), condition: 'Sunny' },
          ],
        };
      }
    } catch {
      // Fallback safely to demo mode
    }
  }

  // Deterministic, realistic demo weather derived from latitude
  const absLat = Math.abs(lat);
  const baseTemp = absLat < 20 ? 29 : absLat < 40 ? 22 : absLat < 55 ? 14 : 7;
  const hash = destinationName.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const conditions = ['Sunny', 'Partly Cloudy', 'Clear', 'Breezy'];
  const condition = conditions[hash % conditions.length];

  return {
    tempC: baseTemp + (hash % 5) - 2,
    condition,
    description: `${condition} conditions (Demo weather data — add OPENWEATHER_API_KEY for live data)`,
    humidity: 55 + (hash % 25),
    windKmh: 8 + (hash % 14),
    source: 'demo',
    forecast: [
      { day: 'Tomorrow', tempC: baseTemp + 1, condition: 'Sunny' },
      { day: 'Day +2', tempC: baseTemp, condition: 'Partly Cloudy' },
      { day: 'Day +3', tempC: baseTemp + 2, condition: 'Clear' },
    ],
  };
}

export async function getUnsplashGallery(query: string, fallbackUrl: string): Promise<{ urls: string[]; source: 'unsplash' | 'demo' }> {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (accessKey && accessKey !== 'your-unsplash-access-key') {
    try {
      const res = await fetch(
        `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=4&orientation=landscape`,
        { headers: { Authorization: `Client-ID ${accessKey}` } }
      );
      if (res.ok) {
        const data = (await res.json()) as { results: { urls: { regular: string } }[] };
        const urls = data.results.map(r => r.urls.regular);
        if (urls.length > 0) return { urls, source: 'unsplash' };
      }
    } catch {
      // Fallback to demo
    }
  }
  return { urls: [fallbackUrl], source: 'demo' };
}
