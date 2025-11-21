// ISO 3166-1 alpha-2 country codes for iTunes API
export const COUNTRY_CODES: Record<string, string> = {
  'UK': 'GB',
  'USA': 'US',
  'Japan': 'JP',
  'France': 'FR',
  'Germany': 'DE',
  'Switzerland': 'CH',
  'Spain': 'ES',
  'Norway': 'NO',
  'Italy': 'IT',
  'Portugal': 'PT',
  'Canada': 'CA',
  'Brazil': 'BR',
  'Argentina': 'AR',
  'Colombia': 'CO',
  'South Korea': 'KR',
  'India': 'IN',
  'China': 'CN', // iTunes might be limited in CN
  'Thailand': 'TH',
  'Singapore': 'SG',
  'Australia': 'AU',
  'New Zealand': 'NZ',
  'South Africa': 'ZA',
  'Kenya': 'KE',
  'Egypt': 'EG',
  'Israel': 'IL',
  'UAE': 'AE',
  'Morocco': 'MA',
  'Nigeria': 'NG',
  'Dominican Republic': 'DO',
  'Puerto Rico': 'US', // Uses US store usually
  'Cuba': 'US', // Fallback as Cuba is restricted
  'Belgium': 'BE'
};

export async function fetchTopSongs(countryName: string, genre?: string): Promise<Array<{ title: string; artist: string }>> {
  const countryCode = COUNTRY_CODES[countryName] || 'US';
  const term = genre ? `${genre} top songs` : 'top songs';
  
  try {
    // Fetch from iTunes
    // limit=10 to get a variety of top hits
    const response = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=${countryCode}&media=music&entity=song&limit=10`);
    
    if (!response.ok) throw new Error('iTunes API failed');
    
    const data = await response.json();
    
    if (data.results && data.results.length > 0) {
      return data.results.map((track: any) => ({
        title: track.trackName,
        artist: track.artistName
      }));
    }
    
    return [];
  } catch (error) {
    console.error("Failed to fetch real songs:", error);
    return []; // Fallback to empty array (UI will handle this)
  }
}

