// OpenStreetMap Nominatim geocoding (free, no API key required)

export interface GeocodingResult {
  lat: number;
  lng: number;
  displayName: string;
}

export async function geocodeAddress(
  address: string,
): Promise<GeocodingResult | null> {
  try {
    const encoded = encodeURIComponent(address);
    const url = `https://nominatim.openstreetmap.org/search?q=${encoded}&format=json&limit=1&addressdetails=1&countrycodes=fr`;

    const response = await fetch(url, {
      headers: {
        "User-Agent": "DiagAuto/1.0 (contact@diagauto.fr)",
        "Accept-Language": "fr",
      },
    });

    if (!response.ok) {
      return null;
    }

    interface NominatimResult {
      lat: string;
      lon: string;
      display_name: string;
    }

    const results = (await response.json()) as NominatimResult[];
    if (!Array.isArray(results) || results.length === 0) {
      return null;
    }

    const result = results[0];
    return {
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
      displayName: result.display_name,
    };
  } catch {
    return null;
  }
}
