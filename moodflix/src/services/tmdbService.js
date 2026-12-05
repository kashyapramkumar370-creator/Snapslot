import { DEMO_MOVIES } from '../data/movies';

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG_BASE = 'https://image.tmdb.org/t/p/w500';

export function hasTmdbCredentials() {
  return Boolean(import.meta.env.VITE_TMDB_API_KEY && import.meta.env.VITE_TMDB_API_KEY.trim());
}

/**
 * Fetches movies & watch providers from TMDB when VITE_TMDB_API_KEY is configured.
 * Falls back cleanly to clearly labeled Demo Catalog Data when no key is available.
 */
export async function fetchMovieCatalog() {
  const apiKey = import.meta.env.VITE_TMDB_API_KEY?.trim();
  const region = import.meta.env.VITE_TMDB_REGION?.trim() || 'IN';

  if (!apiKey) {
    return {
      movies: DEMO_MOVIES,
      isDemoCatalog: true,
      region,
    };
  }

  try {
    // Enrich demo catalog titles with live TMDB posters, ratings, and watch providers
    const enriched = await Promise.all(
      DEMO_MOVIES.map(async (item) => {
        try {
          const endpoint = item.type === 'Series' ? 'tv' : 'movie';
          const searchRes = await fetch(
            `${TMDB_BASE}/search/${endpoint}?api_key=${encodeURIComponent(apiKey)}&query=${encodeURIComponent(item.title)}&year=${item.year}`
          );
          if (!searchRes.ok) return item;
          const searchData = await searchRes.json();
          const hit = searchData.results?.[0];
          if (!hit) return item;

          const providersRes = await fetch(
            `${TMDB_BASE}/${endpoint}/${hit.id}/watch/providers?api_key=${encodeURIComponent(apiKey)}`
          );
          let livePlatforms = item.platforms;
          let verifiedWatchLink = null;

          if (providersRes.ok) {
            const pData = await providersRes.json();
            const regional = pData.results?.[region] || pData.results?.US;
            if (regional) {
              verifiedWatchLink = regional.link || null;
              const flatrate = regional.flatrate || [];
              if (flatrate.length > 0) {
                livePlatforms = flatrate.map((p) => normalizeProviderName(p.provider_name));
              }
            }
          }

          return {
            ...item,
            posterUrl: hit.poster_path ? `${TMDB_IMG_BASE}${hit.poster_path}` : null,
            rating: hit.vote_average ? Number(hit.vote_average.toFixed(1)) : item.rating,
            synopsis: hit.overview || item.synopsis,
            platforms: Array.from(new Set(livePlatforms)),
            verifiedWatchLink,
            isLiveTmdb: true,
          };
        } catch {
          return item;
        }
      })
    );

    return {
      movies: enriched,
      isDemoCatalog: false,
      region,
    };
  } catch {
    return {
      movies: DEMO_MOVIES,
      isDemoCatalog: true,
      region,
    };
  }
}

function normalizeProviderName(name) {
  const lower = name.toLowerCase();
  if (lower.includes('netflix')) return 'Netflix';
  if (lower.includes('amazon') || lower.includes('prime')) return 'Amazon Prime Video';
  if (lower.includes('hotstar') || lower.includes('jio')) return 'JioHotstar';
  if (lower.includes('apple')) return 'Apple TV+';
  if (lower.includes('mubi')) return 'MUBI';
  return name;
}
