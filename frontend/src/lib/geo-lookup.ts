// ---------------------------------------------------------------------------
// SOTU Explorer -- Geographic coordinate lookup
// ---------------------------------------------------------------------------
//
// A static lookup table mapping place names (as they appear in speech
// extractions) to latitude/longitude coordinates. This covers countries,
// regions, cities, territories, and bodies of water referenced across
// 230+ years of State of the Union addresses.
//
// When the entity registry (Pass 4) provides geocoded coordinates, those
// should take precedence. This table serves as a reliable fallback.
// ---------------------------------------------------------------------------

interface GeoCoord {
  lat: number;
  lng: number;
}

const GEO_LOOKUP: Record<string, GeoCoord> = {
  // -- Countries --
  'United States': { lat: 39.8, lng: -98.5 },
  'America': { lat: 39.8, lng: -98.5 },
  'the United States': { lat: 39.8, lng: -98.5 },
  'Canada': { lat: 56.1, lng: -106.3 },
  'Mexico': { lat: 23.6, lng: -102.5 },
  'Great Britain': { lat: 54.0, lng: -2.0 },
  'Britain': { lat: 54.0, lng: -2.0 },
  'England': { lat: 52.4, lng: -1.5 },
  'France': { lat: 46.2, lng: 2.2 },
  'Germany': { lat: 51.2, lng: 10.4 },
  'Spain': { lat: 40.5, lng: -3.7 },
  'Portugal': { lat: 39.4, lng: -8.2 },
  'Italy': { lat: 41.9, lng: 12.6 },
  'Russia': { lat: 61.5, lng: 105.3 },
  'Soviet Union': { lat: 61.5, lng: 105.3 },
  'China': { lat: 35.9, lng: 104.2 },
  'Japan': { lat: 36.2, lng: 138.3 },
  'India': { lat: 20.6, lng: 78.9 },
  'Brazil': { lat: -14.2, lng: -51.9 },
  'Argentina': { lat: -38.4, lng: -63.6 },
  'Cuba': { lat: 21.5, lng: -77.8 },
  'Iran': { lat: 32.4, lng: 53.7 },
  'Iraq': { lat: 33.2, lng: 43.7 },
  'Afghanistan': { lat: 33.9, lng: 67.7 },
  'Pakistan': { lat: 30.4, lng: 69.3 },
  'Turkey': { lat: 38.9, lng: 35.2 },
  'Egypt': { lat: 26.8, lng: 30.8 },
  'Israel': { lat: 31.0, lng: 34.9 },
  'Syria': { lat: 34.8, lng: 38.9 },
  'Libya': { lat: 26.3, lng: 17.2 },
  'Korea': { lat: 35.9, lng: 127.8 },
  'North Korea': { lat: 40.3, lng: 127.5 },
  'South Korea': { lat: 35.9, lng: 127.8 },
  'Vietnam': { lat: 14.1, lng: 108.3 },
  'Philippines': { lat: 12.9, lng: 121.8 },
  'Nicaragua': { lat: 12.9, lng: -85.2 },
  'Colombia': { lat: 4.6, lng: -74.3 },
  'Peru': { lat: -9.2, lng: -75.0 },
  'Chile': { lat: -35.7, lng: -71.5 },
  'Venezuela': { lat: 6.4, lng: -66.6 },
  'Ukraine': { lat: 48.4, lng: 31.2 },
  'Poland': { lat: 51.9, lng: 19.1 },
  'Netherlands': { lat: 52.1, lng: 5.3 },
  'Belgium': { lat: 50.5, lng: 4.5 },
  'Austria': { lat: 47.5, lng: 14.6 },
  'Hungary': { lat: 47.2, lng: 19.5 },
  'Czechoslovakia': { lat: 49.8, lng: 15.5 },
  'Romania': { lat: 45.9, lng: 24.97 },
  'Rumania': { lat: 45.9, lng: 24.97 },
  'Bulgaria': { lat: 42.7, lng: 25.5 },
  'Yugoslavia': { lat: 44.0, lng: 21.0 },
  'Greece': { lat: 39.1, lng: 21.8 },
  'Sweden': { lat: 60.1, lng: 18.6 },
  'Norway': { lat: 60.5, lng: 8.5 },
  'Denmark': { lat: 56.3, lng: 9.5 },
  'Finland': { lat: 61.9, lng: 25.7 },
  'Ireland': { lat: 53.1, lng: -7.7 },
  'Switzerland': { lat: 46.8, lng: 8.2 },
  'Saudi Arabia': { lat: 23.9, lng: 45.1 },
  'Lebanon': { lat: 33.9, lng: 35.9 },
  'Jordan': { lat: 30.6, lng: 36.2 },
  'Kuwait': { lat: 29.3, lng: 47.5 },
  'Panama': { lat: 8.5, lng: -80.8 },
  'Haiti': { lat: 19.0, lng: -72.3 },
  'Dominican Republic': { lat: 18.7, lng: -70.2 },
  'El Salvador': { lat: 13.8, lng: -88.9 },
  'Honduras': { lat: 15.2, lng: -86.2 },
  'Guatemala': { lat: 15.8, lng: -90.2 },
  'Costa Rica': { lat: 9.7, lng: -83.8 },
  'Bolivia': { lat: -16.3, lng: -63.6 },
  'Paraguay': { lat: -23.4, lng: -58.4 },
  'Uruguay': { lat: -32.5, lng: -55.8 },
  'Ecuador': { lat: -1.8, lng: -78.2 },
  'Algeria': { lat: 28.0, lng: 1.7 },
  'Morocco': { lat: 31.8, lng: -7.1 },
  'Tunisia': { lat: 34.0, lng: 9.5 },
  'Ethiopia': { lat: 9.1, lng: 40.5 },
  'Abyssinia': { lat: 9.1, lng: 40.5 },
  'Somalia': { lat: 5.2, lng: 46.2 },
  'Kenya': { lat: -0.02, lng: 37.9 },
  'South Africa': { lat: -30.6, lng: 22.9 },
  'Nigeria': { lat: 9.1, lng: 8.7 },
  'Congo': { lat: -4.0, lng: 21.8 },
  'Sudan': { lat: 12.9, lng: 30.2 },
  'Bosnia': { lat: 43.9, lng: 17.7 },
  'Serbia': { lat: 44.0, lng: 21.0 },
  'Kosovo': { lat: 42.6, lng: 21.0 },
  'Cambodia': { lat: 12.6, lng: 105.0 },
  'Laos': { lat: 19.9, lng: 102.5 },
  'Thailand': { lat: 15.9, lng: 100.5 },
  'Myanmar': { lat: 21.9, lng: 96.0 },
  'Burma': { lat: 21.9, lng: 96.0 },
  'Indonesia': { lat: -0.8, lng: 113.9 },
  'Malaysia': { lat: 4.2, lng: 101.9 },
  'Singapore': { lat: 1.4, lng: 103.8 },
  'Australia': { lat: -25.3, lng: 133.8 },
  'New Zealand': { lat: -40.9, lng: 174.9 },
  'Taiwan': { lat: 23.7, lng: 121.0 },
  'Formosa': { lat: 23.7, lng: 121.0 },
  'Prussia': { lat: 52.5, lng: 13.4 },
  'Tripoli': { lat: 32.9, lng: 13.2 },

  // -- US States --
  'Virginia': { lat: 37.4, lng: -79.5 },
  'North Carolina': { lat: 35.8, lng: -80.8 },
  'South Carolina': { lat: 34.0, lng: -81.0 },
  'Georgia': { lat: 32.2, lng: -83.4 },
  'Texas': { lat: 31.0, lng: -100.0 },
  'California': { lat: 36.8, lng: -119.4 },
  'Florida': { lat: 27.6, lng: -81.5 },
  'New York': { lat: 40.7, lng: -74.0 },
  'Pennsylvania': { lat: 41.2, lng: -77.2 },
  'Maryland': { lat: 39.0, lng: -76.6 },
  'West Virginia': { lat: 38.6, lng: -80.5 },
  'Tennessee': { lat: 35.5, lng: -86.6 },
  'Hawaii': { lat: 19.9, lng: -155.6 },
  'Alaska': { lat: 64.2, lng: -152.5 },
  'Louisiana': { lat: 30.4, lng: -91.9 },
  'Ohio': { lat: 40.4, lng: -82.8 },
  'Kentucky': { lat: 37.8, lng: -84.3 },
  'Alabama': { lat: 32.3, lng: -86.9 },
  'Mississippi': { lat: 32.4, lng: -89.6 },
  'Missouri': { lat: 38.6, lng: -92.6 },
  'Minnesota': { lat: 46.7, lng: -94.7 },

  // -- Regions --
  'Europe': { lat: 50.0, lng: 10.0 },
  'Western Europe': { lat: 48.0, lng: 5.0 },
  'Eastern Europe': { lat: 50.0, lng: 25.0 },
  'Asia': { lat: 34.0, lng: 100.0 },
  'Southeast Asia': { lat: 10.0, lng: 106.0 },
  'Far East': { lat: 35.0, lng: 120.0 },
  'Middle East': { lat: 29.0, lng: 42.0 },
  'North Africa': { lat: 30.0, lng: 10.0 },
  'Latin America': { lat: 0.0, lng: -60.0 },
  'Central America': { lat: 12.8, lng: -85.0 },
  'South America': { lat: -15.6, lng: -56.1 },
  'North America': { lat: 45.0, lng: -100.0 },
  'Western hemisphere': { lat: 15.0, lng: -80.0 },
  'the South': { lat: 33.0, lng: -85.0 },
  'Southern States': { lat: 33.0, lng: -85.0 },
  'Southern frontier': { lat: 32.0, lng: -85.0 },
  'Western frontier': { lat: 38.0, lng: -95.0 },
  'British Isles': { lat: 54.0, lng: -4.0 },
  'Manchuria': { lat: 44.0, lng: 125.0 },
  'Palestine': { lat: 31.9, lng: 35.2 },
  'Indochina': { lat: 15.0, lng: 107.0 },
  'the Balkans': { lat: 42.0, lng: 22.0 },
  'Balkans': { lat: 42.0, lng: 22.0 },
  'Caribbean': { lat: 15.0, lng: -75.0 },
  'Pacific': { lat: 0.0, lng: -160.0 },
  'Atlantic': { lat: 30.0, lng: -40.0 },
  'the Atlantic': { lat: 30.0, lng: -40.0 },
  'the Pacific': { lat: 0.0, lng: -160.0 },
  'Southwestern Pacific theater': { lat: -10.0, lng: 150.0 },
  'Oregon Territory': { lat: 44.0, lng: -120.0 },
  'Tennessee Valley': { lat: 35.5, lng: -86.0 },
  'Philippine Islands': { lat: 12.9, lng: 121.8 },
  'Guam': { lat: 13.4, lng: 144.8 },
  'Puerto Rico': { lat: 18.2, lng: -66.6 },
  'Porto Rico': { lat: 18.2, lng: -66.6 },
  'Gibraltar': { lat: 36.1, lng: -5.4 },

  // -- Cities --
  'Washington': { lat: 38.9, lng: -77.0 },
  'Washington, DC': { lat: 38.9, lng: -77.0 },
  'Moscow': { lat: 55.8, lng: 37.6 },
  'London': { lat: 51.5, lng: -0.1 },
  'Berlin': { lat: 52.5, lng: 13.4 },
  'Rome': { lat: 41.9, lng: 12.5 },
  'Tokyo': { lat: 35.7, lng: 139.7 },
  'Paris': { lat: 48.9, lng: 2.3 },
  'Beijing': { lat: 39.9, lng: 116.4 },
  'Chungking': { lat: 29.6, lng: 106.6 },
  'City of Mexico': { lat: 19.4, lng: -99.1 },
  'Montevideo': { lat: -34.9, lng: -56.2 },
  'Buffalo': { lat: 42.9, lng: -78.9 },
  'Minneapolis': { lat: 44.98, lng: -93.3 },
  'Baghdad': { lat: 33.3, lng: 44.4 },
  'Kabul': { lat: 34.5, lng: 69.2 },
  'Saigon': { lat: 10.8, lng: 106.6 },
  'Havana': { lat: 23.1, lng: -82.4 },
  'Pearl Harbor': { lat: 21.4, lng: -157.9 },
  'Wake Island': { lat: 19.3, lng: 166.6 },

  // -- Bodies of water --
  'Mediterranean': { lat: 35.0, lng: 18.0 },
  'the Mediterranean': { lat: 35.0, lng: 18.0 },
  'Gulf of Mexico': { lat: 25.0, lng: -90.0 },
  'Pacific Ocean': { lat: 0.0, lng: -160.0 },
  'Atlantic Ocean': { lat: 30.0, lng: -40.0 },

  // -- Historical / alternative names --
  'Britain / British Commonwealth': { lat: 54.0, lng: -2.0 },
};

/**
 * Look up coordinates for a geographic place name. Tries exact match first,
 * then a case-insensitive match, then a partial match on the lookup keys.
 */
export function lookupCoordinates(name: string): GeoCoord | null {
  // Exact match
  const exact = GEO_LOOKUP[name];
  if (exact) return exact;

  // Case-insensitive match
  const lower = name.toLowerCase();
  for (const [key, coord] of Object.entries(GEO_LOOKUP)) {
    if (key.toLowerCase() === lower) return coord;
  }

  // Partial match: check if any lookup key is contained in the name or vice versa
  for (const [key, coord] of Object.entries(GEO_LOOKUP)) {
    const keyLower = key.toLowerCase();
    if (lower.includes(keyLower) || keyLower.includes(lower)) {
      return coord;
    }
  }

  return null;
}
