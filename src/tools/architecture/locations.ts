/** City presets for the solar tools. Time zone = standard offset (daylight saving NOT applied). */
export interface CityPreset {
  id: string;
  label: string;
  lat: number;
  lon: number;
  tz: number;
}

export const CITY_PRESETS: CityPreset[] = [
  { id: 'delhi', label: 'New Delhi', lat: 28.6139, lon: 77.209, tz: 5.5 },
  { id: 'mumbai', label: 'Mumbai', lat: 19.076, lon: 72.8777, tz: 5.5 },
  { id: 'bengaluru', label: 'Bengaluru', lat: 12.9716, lon: 77.5946, tz: 5.5 },
  { id: 'chennai', label: 'Chennai', lat: 13.0827, lon: 80.2707, tz: 5.5 },
  { id: 'kolkata', label: 'Kolkata', lat: 22.5726, lon: 88.3639, tz: 5.5 },
  { id: 'hyderabad', label: 'Hyderabad', lat: 17.385, lon: 78.4867, tz: 5.5 },
  { id: 'pune', label: 'Pune', lat: 18.5204, lon: 73.8567, tz: 5.5 },
  { id: 'ahmedabad', label: 'Ahmedabad', lat: 23.0225, lon: 72.5714, tz: 5.5 },
  { id: 'jaipur', label: 'Jaipur', lat: 26.9124, lon: 75.7873, tz: 5.5 },
  { id: 'lucknow', label: 'Lucknow', lat: 26.8467, lon: 80.9462, tz: 5.5 },
  { id: 'chandigarh', label: 'Chandigarh', lat: 30.7333, lon: 76.7794, tz: 5.5 },
  { id: 'bhopal', label: 'Bhopal', lat: 23.2599, lon: 77.4126, tz: 5.5 },
  { id: 'guwahati', label: 'Guwahati', lat: 26.1445, lon: 91.7362, tz: 5.5 },
  { id: 'kochi', label: 'Kochi', lat: 9.9312, lon: 76.2673, tz: 5.5 },
  { id: 'shimla', label: 'Shimla', lat: 31.1048, lon: 77.1734, tz: 5.5 },
  { id: 'srinagar', label: 'Srinagar', lat: 34.0837, lon: 74.7973, tz: 5.5 },
  { id: 'leh', label: 'Leh', lat: 34.1526, lon: 77.5771, tz: 5.5 },
  { id: 'dubai', label: 'Dubai (UAE)', lat: 25.2048, lon: 55.2708, tz: 4 },
  { id: 'singapore', label: 'Singapore', lat: 1.3521, lon: 103.8198, tz: 8 },
  { id: 'london', label: 'London (UK, GMT)', lat: 51.5074, lon: -0.1278, tz: 0 },
  { id: 'newyork', label: 'New York (USA, EST)', lat: 40.7128, lon: -74.006, tz: -5 },
];

/** Location form state (strings so inputs can be empty while editing). */
export interface LocationState {
  city: string;
  lat: string;
  lon: string;
  tz: string;
}

export const DEFAULT_LOCATION: LocationState = { city: 'delhi', lat: '28.6139', lon: '77.209', tz: '5.5' };
