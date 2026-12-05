import { MOOD_MAP } from '../data/moods';

/**
 * Deterministic Recommendation Ranking Engine
 *
 * Computes a transparent, reproducible compatibility score (never random)
 * using weighted emotional vector distance, mood tag alignment, and genre affinity.
 */
export function rankMoviesForMood(movies, analysisResult) {
  if (!analysisResult) return [];

  const targetMood = analysisResult.primaryMood || 'romantic';
  const secondaryMood = analysisResult.secondaryMood || targetMood;
  const targetMetrics = analysisResult.metrics || MOOD_MAP[targetMood]?.defaultMetrics || {
    valence: 50,
    energy: 50,
    intensity: 70,
  };

  const targetGenres = MOOD_MAP[targetMood]?.genres || [];

  return movies
    .map((movie) => {
      // 1. Mood tag alignment (0 to 45 pts)
      let moodPoints = 10;
      if (movie.moodTags.includes(targetMood)) {
        moodPoints = movie.moodTags[0] === targetMood ? 45 : 38;
      } else if (movie.moodTags.includes(secondaryMood)) {
        moodPoints = 28;
      }

      // 2. Emotional vector proximity (0 to 35 pts)
      const dv = Math.abs((movie.vector?.valence ?? 50) - targetMetrics.valence);
      const de = Math.abs((movie.vector?.energy ?? 50) - targetMetrics.energy);
      const di = Math.abs((movie.vector?.intensity ?? 60) - targetMetrics.intensity);
      const avgDiff = (dv + de + di) / 3;
      const vectorPoints = Math.max(0, Math.round(35 * (1 - avgDiff / 100)));

      // 3. Genre affinity (0 to 15 pts)
      const matchingGenres = movie.genres.filter((g) => targetGenres.includes(g));
      const genrePoints = Math.min(15, matchingGenres.length * 7 + (matchingGenres.length > 0 ? 1 : 0));

      // 4. Quality tie-breaker from rating (0 to 4 pts)
      const ratingPoints = Math.min(4, Math.round(((movie.rating || 7.5) - 6.5) * 1.6));

      const rawScore = moodPoints + vectorPoints + genrePoints + ratingPoints;
      const matchScore = Math.max(58, Math.min(98, rawScore));

      const primaryMoodObj = MOOD_MAP[targetMood];
      const whyMatches = buildWhyExplanation(movie, analysisResult, primaryMoodObj, matchingGenres);

      return {
        ...movie,
        matchScore,
        scoreBreakdown: {
          moodAlignment: Math.round((moodPoints / 45) * 100),
          energySync: Math.max(45, 100 - de),
          emotionalDepth: Math.max(50, 100 - di),
        },
        whyMatches,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}

function buildWhyExplanation(movie, analysis, moodObj, matchingGenres) {
  const moodName = moodObj?.name || 'Emotional';
  const atmosphere = analysis.metrics?.atmosphere || 'immersive';
  const genreText =
    matchingGenres.length > 0 ? matchingGenres.slice(0, 2).join(' & ') : movie.genres.slice(0, 2).join(' & ');

  return `Your track’s ${atmosphere.toLowerCase()} ${moodName.toLowerCase()} profile (${analysis.metrics.energy}% energy, ${analysis.metrics.intensity}% intensity) aligns with "${movie.title}" through its ${genreText.toLowerCase()} tone and ${movie.theme.charAt(0).toLowerCase()}${movie.theme.slice(1)}`;
}
