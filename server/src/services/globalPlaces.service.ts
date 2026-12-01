export interface GlobalDestinationCandidate {
  externalId: string;
  name: string;
  country: string;
  region: string;
  description: string;
  imageUrl: string;
  category: string;
  estimatedDailyBudget: number;
  latitude: number;
  longitude: number;
  bestTimeToVisit: string;
  source: 'google' | 'wikipedia' | 'nominatim';
}

export interface RecommendedPlace {
  id: string;
  name: string;
  category: string;
  section: 'attraction' | 'dining' | 'experience';
  description: string;
  reviewSummary?: string;
  photoUrl: string;
  rating: number;
  ratingCount?: number;
  estimatedCost: number;
  duration: string;
  latitude: number;
  longitude: number;
  address?: string;
  googleMapsUri: string;
  googleReviewsUri?: string;
  googlePhotosUri?: string;
  source: 'db' | 'google' | 'wikipedia';
}

const CATEGORY_FALLBACK_PHOTOS: Record<string, string> = {
  Landmark: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&q=80',
  Museum: 'https://images.unsplash.com/photo-1554907984-15263bfd63bd?w=800&q=80',
  Nature: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80',
  Park: 'https://images.unsplash.com/photo-1519331379826-f10be5486c6f?w=800&q=80',
  Beach: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80',
  'Food & Culture': 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80',
  Shopping: 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=800&q=80',
  Temple: 'https://images.unsplash.com/photo-1548013146-72479768bada?w=800&q=80',
  'City Breaks': 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=800&q=80',
  Attraction: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800&q=80',
};

const USER_AGENT = 'TRIPLY-TravelPlatform/1.0 (https://triply.app; dev@triply.app)';

// 30-minute in-memory cache per destination to make repeated navigation instant
const recommendationsCache = new Map<string, { data: RecommendedPlace[]; expiresAt: number }>();

function isCleanPhotoUrl(url?: string, title?: string): boolean {
  if (!url) return false;
  const combined = `${url} ${title || ''}`.toLowerCase();
  return !/(locator|special_mark|constituency|diagram|flag_of|coat_of_arms|emblem|logo|\.svg|district_map|location_map|assembly_|map_of_)/.test(
    combined
  );
}

function inferCategory(text: string): string {
  const lower = text.toLowerCase();
  if (/(restaurant|biryani|cafe|coffee|bistro|kitchen|bakery|dining|eatery|food|bar|dhaba|sweet|warung)/.test(lower)) {
    return 'Food & Culture';
  }
  if (/(market|bazaar|pasar|mall|shopping|craft|souvenir)/.test(lower)) return 'Shopping';
  if (/(beach|island|coast|bay|sea|ocean)/.test(lower)) return 'Beach';
  if (/(museum|gallery|art|exhibit|planetarium|science)/.test(lower)) return 'Museum';
  if (/(temple|pura|mosque|cathedral|church|shrine|mandir|palace|fort|monument|tower|castle|gate|memorial|tomb)/.test(lower)) {
    return 'Landmark';
  }
  if (/(park|garden|botanical|zoo|lake|waterfall|hill|mountain|forest|sanctuary|reserve|terrace)/.test(lower)) {
    return 'Park';
  }
  return 'Attraction';
}

function inferDestinationCategory(text: string): string {
  const lower = text.toLowerCase();
  if (/(beach|island|coast|bali|goa|hawaii|miami|cancun|maldives|phuket)/.test(lower)) return 'Beaches';
  if (/(mountain|alps|himalaya|peak|ladakh|banff|swiss|patagonia|nepal)/.test(lower)) return 'Mountains';
  if (/(palace|fort|ancient|rome|athens|cairo|petra|kyoto|jaipur|hyderabad|history)/.test(lower)) {
    return 'Historical places';
  }
  if (/(national park|nature|forest|safari|canyon|lake|fjord)/.test(lower)) return 'Nature';
  return 'City breaks';
}

function estimateBudgetByCountry(country: string): number {
  const lower = country.toLowerCase();
  if (/(india|vietnam|thailand|indonesia|nepal|cambodia|sri lanka|egypt|morocco|peru)/.test(lower)) return 75;
  if (/(united states|usa|switzerland|uk|united kingdom|japan|france|australia|norway|iceland|singapore)/.test(lower)) {
    return 210;
  }
  if (/(italy|spain|greece|portugal|canada|germany|uae|dubai|south korea)/.test(lower)) return 160;
  return 120;
}

function buildGoogleMapsSearchUri(placeName: string, destinationName: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${placeName}, ${destinationName}`)}`;
}

async function fetchWikiSummary(title: string): Promise<{ extract?: string; imageUrl?: string }> {
  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/\s+/g, '_'))}`,
      { headers: { 'User-Agent': USER_AGENT } }
    );
    if (!res.ok) return {};
    const data = (await res.json()) as {
      extract?: string;
      thumbnail?: { source: string };
      originalimage?: { source: string };
    };
    const img = data.thumbnail?.source || data.originalimage?.source;
    return {
      extract: data.extract,
      imageUrl: isCleanPhotoUrl(img) ? img : undefined,
    };
  } catch {
    return {};
  }
}

async function fetchUnsplashPhoto(query: string): Promise<string | undefined> {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey || accessKey === 'your-unsplash-access-key') return undefined;
  try {
    const res = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=1&orientation=landscape`,
      { headers: { Authorization: `Client-ID ${accessKey}` } }
    );
    if (!res.ok) return undefined;
    const data = (await res.json()) as { results?: Array<{ urls?: { small?: string; regular?: string } }> };
    return data.results?.[0]?.urls?.small || data.results?.[0]?.urls?.regular;
  } catch {
    return undefined;
  }
}

/**
 * Batch-fetches Wikipedia article thumbnails for up to 40 titles per request (fast & zero rate limit).
 */
async function batchFetchWikipediaPhotos(placeNames: string[]): Promise<Map<string, string>> {
  const photoMap = new Map<string, string>();
  const uniqueNames = Array.from(new Set(placeNames.map(n => n.trim()).filter(Boolean)));

  for (let i = 0; i < uniqueNames.length; i += 40) {
    const chunk = uniqueNames.slice(i, i + 40);
    try {
      const res = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
          chunk.join('|')
        )}&prop=pageimages&pithumbsize=800&redirects=1&format=json`,
        { headers: { 'User-Agent': USER_AGENT } }
      );
      if (!res.ok) continue;
      const data = (await res.json()) as {
        query?: {
          normalized?: Array<{ from: string; to: string }>;
          redirects?: Array<{ from: string; to: string }>;
          pages?: Record<string, { title: string; thumbnail?: { source: string } }>;
        };
      };

      const titleToImg = new Map<string, string>();
      for (const page of Object.values(data.query?.pages || {})) {
        if (page.thumbnail?.source && isCleanPhotoUrl(page.thumbnail.source, page.title)) {
          titleToImg.set(page.title.toLowerCase(), page.thumbnail.source);
          photoMap.set(page.title.toLowerCase(), page.thumbnail.source);
        }
      }

      // Resolve redirect / normalized names back to original place name
      const aliasMap = new Map<string, string>();
      for (const n of data.query?.normalized || []) aliasMap.set(n.to.toLowerCase(), n.from.toLowerCase());
      for (const r of data.query?.redirects || []) aliasMap.set(r.to.toLowerCase(), r.from.toLowerCase());
      for (const [to, img] of titleToImg.entries()) {
        const orig = aliasMap.get(to);
        if (orig) photoMap.set(orig, img);
      }
    } catch {
      // Ignore transient errors
    }
  }

  return photoMap;
}

/**
 * Resolves a genuine photo of a specific place via Wikipedia Search -> Keyword-checked Wikimedia Commons -> Unsplash.
 */
async function resolveSingleRealPlacePhoto(
  placeName: string,
  destinationName: string,
  category: string,
  wikiPhotoMap: Map<string, string>
): Promise<string> {
  const lower = placeName.toLowerCase();

  // 1. Exact or substring match from pre-fetched Wikipedia pages
  const exact = wikiPhotoMap.get(lower);
  if (exact && isCleanPhotoUrl(exact)) return exact;
  for (const [wikiTitle, url] of wikiPhotoMap.entries()) {
    if (
      wikiTitle !== destinationName.toLowerCase() &&
      (wikiTitle.includes(lower) || lower.includes(wikiTitle)) &&
      isCleanPhotoUrl(url)
    ) {
      return url;
    }
  }

  // 2. Targeted Wikipedia article search ("<place> <city>")
  try {
    const rw = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
        `${placeName} ${destinationName}`
      )}&gsrlimit=3&prop=pageimages&pithumbsize=800&format=json`,
      { headers: { 'User-Agent': USER_AGENT } }
    );
    if (rw.ok) {
      const dw = (await rw.json()) as {
        query?: { pages?: Record<string, { index?: number; title: string; thumbnail?: { source: string } }> };
      };
      const pages = Object.values(dw.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
      const keywords = lower
        .split(/\s+/)
        .filter(w => w.length >= 4 && w !== destinationName.toLowerCase());
      const hit = pages.find(p => {
        if (!p.thumbnail?.source || !isCleanPhotoUrl(p.thumbnail.source, p.title)) return false;
        const t = p.title.toLowerCase();
        if (t === destinationName.toLowerCase()) return false;
        return keywords.length === 0 || keywords.some(k => t.includes(k));
      });
      if (hit?.thumbnail?.source) return hit.thumbnail.source;
    }
  } catch {
    // Continue to Wikimedia Commons
  }

  // 3. Keyword-matched Wikimedia Commons file search (File: namespace 6)
  try {
    const rc = await fetch(
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
        `${placeName} ${destinationName}`
      )}&gsrlimit=5&prop=imageinfo&iiprop=url|mime&iiurlwidth=800&format=json`,
      { headers: { 'User-Agent': USER_AGENT } }
    );
    if (rc.ok) {
      const dc = (await rc.json()) as {
        query?: {
          pages?: Record<
            string,
            { index?: number; title: string; imageinfo?: Array<{ mime?: string; thumburl?: string }> }
          >;
        };
      };
      const keywords = lower
        .split(/[\s,.-]+/)
        .filter(w => w.length >= 4 && w !== destinationName.toLowerCase());
      const pages = Object.values(dc.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
      const hit = pages.find(p => {
        const info = p.imageinfo?.[0];
        if (!info?.thumburl || (info.mime !== 'image/jpeg' && info.mime !== 'image/png')) return false;
        if (!isCleanPhotoUrl(info.thumburl, p.title)) return false;
        const fname = p.title.toLowerCase();
        return keywords.length === 0 || keywords.some(k => fname.includes(k));
      });
      if (hit?.imageinfo?.[0]?.thumburl) return hit.imageinfo[0].thumburl;
    }
  } catch {
    // Continue to Unsplash fallback
  }

  // 4. Clean category/city Unsplash fallback only if Wikipedia + Wikimedia Commons have no match
  const unsplashUrl = await fetchUnsplashPhoto(`${placeName} ${destinationName}`);
  if (unsplashUrl) return unsplashUrl;

  return CATEGORY_FALLBACK_PHOTOS[category] || CATEGORY_FALLBACK_PHOTOS.Attraction;
}

export async function resolveAccuratePhotoForPlace(
  placeName: string,
  destinationName: string,
  category = 'Attraction'
): Promise<string> {
  const map = await batchFetchWikipediaPhotos([placeName]);
  return resolveSingleRealPlacePhoto(placeName, destinationName, category, map);
}

export async function searchGlobalDestinations(query: string): Promise<GlobalDestinationCandidate[]> {
  const clean = query.trim();
  if (!clean || clean.length < 2) return [];

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(clean)}&format=json&addressdetails=1&limit=8&accept-language=en`,
      { headers: { 'User-Agent': USER_AGENT } }
    );
    if (!res.ok) return [];

    const rows = (await res.json()) as Array<{
      place_id: number;
      lat: string;
      lon: string;
      display_name: string;
      name?: string;
      address?: {
        city?: string;
        town?: string;
        village?: string;
        state?: string;
        country?: string;
        continent?: string;
      };
    }>;

    const seen = new Set<string>();
    const filtered = rows
      .filter(r => {
        const cityName =
          r.address?.city || r.address?.town || r.address?.village || r.name || r.display_name.split(',')[0];
        const country = r.address?.country || '';
        const key = `${cityName.toLowerCase()}|${country.toLowerCase()}`;
        if (!cityName || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 6);

    const results = await Promise.all(
      filtered.map(async row => {
        const name =
          row.address?.city ||
          row.address?.town ||
          row.address?.village ||
          row.name ||
          row.display_name.split(',')[0].trim();
        const country = row.address?.country || 'International';
        const region = row.address?.state || row.address?.continent || country;
        const wiki = await fetchWikiSummary(name);
        const category = inferDestinationCategory(`${name} ${wiki.extract || ''} ${row.display_name}`);

        return {
          externalId: `nom-${row.place_id}`,
          name,
          country,
          region,
          description:
            wiki.extract ||
            `Explore ${name} in ${country} — discover iconic landmarks, local cuisine, cultural heritage and tailored day-wise itineraries.`,
          imageUrl:
            wiki.imageUrl ||
            (await fetchUnsplashPhoto(`${name} ${country} travel`)) ||
            CATEGORY_FALLBACK_PHOTOS[category] ||
            CATEGORY_FALLBACK_PHOTOS['City Breaks'],
          category,
          estimatedDailyBudget: estimateBudgetByCountry(country),
          latitude: parseFloat(row.lat),
          longitude: parseFloat(row.lon),
          bestTimeToVisit: 'Year-round (check local season)',
          source: 'nominatim' as const,
        };
      })
    );

    return results;
  } catch {
    return [];
  }
}

interface GooglePlaceNewItem {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  rating?: number;
  userRatingCount?: number;
  types?: string[];
  primaryTypeDisplayName?: { text: string };
  editorialSummary?: { text: string };
  generativeSummary?: { overview?: { text: string } };
  reviewSummary?: { text?: { text: string }; reviewsUri?: string };
  location?: { latitude: number; longitude: number };
  googleMapsUri?: string;
  googleMapsLinks?: {
    placeUri?: string;
    reviewsUri?: string;
    photosUri?: string;
    directionsUri?: string;
  };
}

async function queryGooglePlacesNew(
  textQuery: string,
  maxResultCount: number,
  apiKey: string
): Promise<GooglePlaceNewItem[]> {
  try {
    const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.types,places.primaryTypeDisplayName,places.editorialSummary,places.generativeSummary,places.reviewSummary,places.location,places.googleMapsUri,places.googleMapsLinks',
      },
      body: JSON.stringify({ textQuery, maxResultCount }),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { places?: GooglePlaceNewItem[] };
    return data.places || [];
  } catch {
    return [];
  }
}

async function fetchWikipediaNearby(lat: number, lon: number, destinationName: string) {
  try {
    // Note: Wikipedia GeoSearch max radius is 10000m (10km)
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=geosearch&ggscoord=${lat}|${lon}&ggsradius=10000&ggslimit=25&prop=pageimages|extracts|coordinates&pithumbsize=800&exintro=1&explaintext=1&exsentences=2&format=json`;
    const res = await fetch(wikiUrl, { headers: { 'User-Agent': USER_AGENT } });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            pageid: number;
            title: string;
            extract?: string;
            thumbnail?: { source: string };
            coordinates?: Array<{ lat: number; lon: number }>;
          }
        >;
      };
    };
    const cleanName = destinationName.toLowerCase();
    return Object.values(data.query?.pages || {}).filter(p => {
      const t = p.title.toLowerCase();
      return (
        t !== cleanName &&
        !/(district|municipality|constituency|railway station|metro station|airport)$/.test(t)
      );
    });
  } catch {
    return [];
  }
}

export async function getRecommendedPlacesForDestination(
  destinationName: string,
  lat: number,
  lon: number
): Promise<RecommendedPlace[]> {
  const cacheKey = `${destinationName.toLowerCase()}|${lat.toFixed(2)},${lon.toFixed(2)}`;
  const cached = recommendationsCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const googleKey = process.env.GOOGLE_MAPS_API_KEY;
  const hasGoogle = Boolean(googleKey && googleKey !== 'your-google-maps-key');

  const [wikiPages, googleAttractions, googleDining, googleExperiences] = await Promise.all([
    fetchWikipediaNearby(lat, lon, destinationName),
    hasGoogle
      ? queryGooglePlacesNew(`top tourist attractions and landmarks in ${destinationName}`, 20, googleKey!)
      : Promise.resolve([]),
    hasGoogle
      ? queryGooglePlacesNew(`best famous restaurants and local food in ${destinationName}`, 10, googleKey!)
      : Promise.resolve([]),
    hasGoogle
      ? queryGooglePlacesNew(`famous markets parks museums and cultural places in ${destinationName}`, 15, googleKey!)
      : Promise.resolve([]),
  ]);

  const seenNames = new Set<string>();
  const googleCandidates: Array<{ item: GooglePlaceNewItem; section: 'attraction' | 'dining' | 'experience' }> = [];

  for (const [section, list] of [
    ['attraction', googleAttractions],
    ['experience', googleExperiences],
    ['dining', googleDining],
  ] as const) {
    for (const p of list) {
      const name = p.displayName?.text?.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seenNames.has(key)) continue;
      seenNames.add(key);
      googleCandidates.push({ item: p, section });
    }
  }

  // Build initial photo map from GeoSearch + one batched Wikipedia lookup for all Google place names
  const allTitles = googleCandidates.map(c => c.item.displayName!.text.trim());
  const wikiPhotoMap = await batchFetchWikipediaPhotos(allTitles);
  for (const wp of wikiPages) {
    if (wp.thumbnail?.source && isCleanPhotoUrl(wp.thumbnail.source, wp.title)) {
      wikiPhotoMap.set(wp.title.toLowerCase(), wp.thumbnail.source);
    }
  }

  // Paced photo resolution (concurrency 3, short gap) so Wikimedia never throws 429
  const combined: RecommendedPlace[] = [];
  const CONCURRENCY = 3;
  for (let i = 0; i < googleCandidates.length; i += CONCURRENCY) {
    const batch = googleCandidates.slice(i, i + CONCURRENCY);
    const resolvedBatch = await Promise.all(
      batch.map(async ({ item: p, section }, batchIdx) => {
        const idx = i + batchIdx;
        const name = p.displayName!.text.trim();
        const typeText = `${name} ${p.primaryTypeDisplayName?.text || ''} ${(p.types || []).join(' ')}`;
        const cat = section === 'dining' ? 'Food & Culture' : inferCategory(typeText);
        const photoUrl = await resolveSingleRealPlacePhoto(name, destinationName, cat, wikiPhotoMap);
        const fallbackMapUrl = buildGoogleMapsSearchUri(name, destinationName);

        return {
          id: `gp-${p.id}`,
          name,
          category: cat,
          section,
          description:
            p.generativeSummary?.overview?.text ||
            p.editorialSummary?.text ||
            p.formattedAddress ||
            `Highly rated ${cat.toLowerCase()} in ${destinationName}.`,
          reviewSummary: p.reviewSummary?.text?.text,
          photoUrl,
          rating: p.rating || Number((4.4 + (idx % 5) * 0.1).toFixed(1)),
          ratingCount: p.userRatingCount,
          estimatedCost:
            section === 'dining'
              ? 15 + (idx % 4) * 8
              : cat === 'Park' || cat === 'Beach'
                ? 0
                : 8 + (idx % 4) * 5,
          duration: section === 'dining' ? '1–1.5 hrs' : cat === 'Museum' ? '2–3 hrs' : '1.5–2 hrs',
          latitude: p.location?.latitude ?? lat,
          longitude: p.location?.longitude ?? lon,
          address: p.formattedAddress,
          googleMapsUri: p.googleMapsLinks?.placeUri || p.googleMapsUri || fallbackMapUrl,
          googleReviewsUri: p.googleMapsLinks?.reviewsUri || p.reviewSummary?.reviewsUri || p.googleMapsUri || fallbackMapUrl,
          googlePhotosUri: p.googleMapsLinks?.photosUri || p.googleMapsUri || fallbackMapUrl,
          source: 'google' as const,
        } satisfies RecommendedPlace;
      })
    );
    combined.push(...resolvedBatch);
    if (i + CONCURRENCY < googleCandidates.length) {
      await new Promise(res => setTimeout(res, 100));
    }
  }

  // Add remaining Wikipedia nearby landmarks with clean photos
  const wikiSorted = wikiPages
    .filter(wp => !wp.thumbnail?.source || isCleanPhotoUrl(wp.thumbnail.source, wp.title))
    .sort((a, b) => (b.thumbnail ? 1 : 0) - (a.thumbnail ? 1 : 0))
    .slice(0, 15);

  for (let idx = 0; idx < wikiSorted.length; idx++) {
    const wp = wikiSorted[idx];
    const key = wp.title.toLowerCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);

    const cat = inferCategory(`${wp.title} ${wp.extract || ''}`);
    const section: 'attraction' | 'dining' | 'experience' =
      cat === 'Food & Culture'
        ? 'dining'
        : cat === 'Park' || cat === 'Shopping'
          ? 'experience'
          : 'attraction';
    const fallbackMapUrl = buildGoogleMapsSearchUri(wp.title, destinationName);

    combined.push({
      id: `wiki-${wp.pageid}`,
      name: wp.title,
      category: cat,
      section,
      description: wp.extract?.trim() || `Notable ${cat.toLowerCase()} in ${destinationName}.`,
      photoUrl:
        wp.thumbnail?.source ||
        CATEGORY_FALLBACK_PHOTOS[cat] ||
        CATEGORY_FALLBACK_PHOTOS.Attraction,
      rating: Number((4.5 + ((idx * 7) % 5) * 0.1).toFixed(1)),
      estimatedCost: cat === 'Park' || cat === 'Beach' ? 0 : 8 + (idx % 4) * 5,
      duration: cat === 'Museum' ? '2–3 hrs' : '1.5–2 hrs',
      latitude: wp.coordinates?.[0]?.lat ?? lat,
      longitude: wp.coordinates?.[0]?.lon ?? lon,
      googleMapsUri: fallbackMapUrl,
      googleReviewsUri: fallbackMapUrl,
      googlePhotosUri: fallbackMapUrl,
      source: 'wikipedia',
    });
  }

  if (combined.length > 0) {
    recommendationsCache.set(cacheKey, {
      data: combined,
      expiresAt: Date.now() + 30 * 60 * 1000,
    });
  }

  return combined;
}
