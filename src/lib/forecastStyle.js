// Turns NEA's forecast text ("Thundery Showers", "Partly Cloudy (Night)", …)
// into an icon, a mood (drives the card's colour) and a short tip.
// Order matters: the first rule whose keyword matches wins, so the most
// severe conditions are checked first ("Heavy Thundery Showers" → storm, not rain).

const RULES = [
  { match: /thunder/i, mood: 'storm', icon: '⛈️', tip: 'Thunderstorm risk: avoid open areas and bring an umbrella' },
  { match: /heavy (rain|showers)/i, mood: 'rain', icon: '🌧️', tip: 'Heavy rain likely: bring an umbrella, expect slower buses' },
  { match: /rain|showers|drizzle/i, mood: 'rain', icon: '🌦️', tip: 'Showers likely: bring an umbrella' },
  { match: /haz|mist|fog/i, mood: 'haze', icon: '🌫️', tip: 'Poor visibility or haze: check air quality if sensitive' },
  { match: /wind/i, mood: 'cloud', icon: '💨', tip: 'Windy: hold on to that umbrella' },
  { match: /partly cloudy.*night/i, mood: 'night', icon: '☁️', tip: 'Dry evening ahead' },
  { match: /partly cloudy/i, mood: 'sun', icon: '⛅', tip: 'Dry for now: a good time to head out' },
  { match: /cloudy|overcast/i, mood: 'cloud', icon: '☁️', tip: 'Overcast but dry for now' },
  { match: /night/i, mood: 'night', icon: '🌙', tip: 'Clear night' },
  { match: /fair|sunny|warm/i, mood: 'sun', icon: '☀️', tip: 'Fair weather: stay hydrated' },
];

const FALLBACK = { mood: 'cloud', icon: '🌤️', tip: '' };

export function forecastStyle(text = '') {
  return RULES.find((r) => r.match.test(text)) ?? FALLBACK;
}
