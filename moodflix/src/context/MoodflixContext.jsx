import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { DEMO_TRACKS } from '../data/tracks';
import { getDemoTrackAudioUrl } from '../utils/audioGenerator';
import { analyzeDemoTrack, analyzeManualMood, analyzeUploadedAudioFile } from '../services/moodEngine';
import { rankMoviesForMood } from '../services/recommendationEngine';
import { fetchMovieCatalog } from '../services/tmdbService';

const WATCHLIST_KEY = 'moodflix_watchlist_v1';
const HISTORY_KEY = 'moodflix_history_v1';

const MoodflixContext = createContext(null);

export function MoodflixProvider({ children }) {
  const audioRef = useRef(null);
  const analyserRef = useRef(null);
  const audioCtxRef = useRef(null);
  const sourceNodeRef = useRef(null);

  const [tracks, setTracks] = useState(DEMO_TRACKS);
  const [currentTrack, setCurrentTrack] = useState(DEMO_TRACKS[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(DEMO_TRACKS[0].duration);
  const [volume, setVolume] = useState(0.75);

  const [analysisResult, setAnalysisResult] = useState(() => analyzeDemoTrack(DEMO_TRACKS[0]));
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [catalog, setCatalog] = useState([]);
  const [isDemoCatalog, setIsDemoCatalog] = useState(true);
  const [catalogRegion, setCatalogRegion] = useState('IN');
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);

  const [selectedPlatform, setSelectedPlatform] = useState('all');
  const [whyModalMovie, setWhyModalMovie] = useState(null);
  const [surpriseMovie, setSurpriseMovie] = useState(null);

  const [watchlist, setWatchlist] = useState(() => {
    try {
      const raw = localStorage.getItem(WATCHLIST_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [moodHistory, setMoodHistory] = useState(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [analyzeDemoTrack(DEMO_TRACKS[0])];
    } catch {
      return [];
    }
  });

  // Load movie catalog (TMDB if configured, otherwise honest Demo Catalog)
  useEffect(() => {
    let active = true;
    setIsLoadingCatalog(true);
    fetchMovieCatalog().then((res) => {
      if (!active) return;
      setCatalog(res.movies);
      setIsDemoCatalog(res.isDemoCatalog);
      setCatalogRegion(res.region);
      setIsLoadingCatalog(false);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist watchlist
  useEffect(() => {
    try {
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [watchlist]);

  // Persist mood history (keep latest 15 entries)
  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(moodHistory.slice(0, 15)));
    } catch {
      // Ignore storage quota errors
    }
  }, [moodHistory]);

  const recordHistory = useCallback((entry) => {
    setMoodHistory((prev) => {
      const filtered = prev.filter((item) => item.id !== entry.id);
      return [entry, ...filtered].slice(0, 15);
    });
  }, []);

  // Initialize HTML Audio element once
  useEffect(() => {
    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    audio.volume = volume;
    audioRef.current = audio;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onLoadedMetadata = () => {
      if (audio.duration && Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };
    const onEnded = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    // Prepare initial track source
    audio.src = getDemoTrackAudioUrl(DEMO_TRACKS[0]);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  const ensureAnalyser = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || sourceNodeRef.current) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(audio);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      sourceNodeRef.current = source;
      analyserRef.current = analyser;
    } catch {
      // Fallback gracefully if Web Audio graph cannot attach
    }
  }, []);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    ensureAnalyser();
    if (audioCtxRef.current?.state === 'suspended') {
      await audioCtxRef.current.resume().catch(() => {});
    }
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  }, [isPlaying, ensureAnalyser]);

  const seekTo = useCallback((seconds) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = seconds;
    setCurrentTime(seconds);
  }, []);

  const selectTrack = useCallback(
    async (track, autoPlay = true) => {
      const audio = audioRef.current;
      setCurrentTrack(track);
      setIsAnalyzing(true);

      const src = track.isUploaded ? track.audioUrl : getDemoTrackAudioUrl(track);
      if (audio) {
        audio.pause();
        audio.src = src;
        audio.currentTime = 0;
        setCurrentTime(0);
        setDuration(track.duration || 24);
      }

      const result = track.analysisOverride || analyzeDemoTrack(track);
      setTimeout(() => {
        setAnalysisResult(result);
        recordHistory(result);
        setIsAnalyzing(false);
      }, 450);

      if (autoPlay && audio) {
        ensureAnalyser();
        if (audioCtxRef.current?.state === 'suspended') {
          await audioCtxRef.current.resume().catch(() => {});
        }
        try {
          await audio.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
      } else {
        setIsPlaying(false);
      }
    },
    [ensureAnalyser, recordHistory]
  );

  const uploadAudioFile = useCallback(
    async (file) => {
      if (!file) return null;
      setIsAnalyzing(true);
      const objectUrl = URL.createObjectURL(file);
      const analysis = await analyzeUploadedAudioFile(file);

      const uploadedTrack = {
        id: analysis.trackId,
        title: analysis.trackTitle,
        artist: 'Your Upload',
        album: 'Local Audio File',
        duration: 0,
        genre: 'Uploaded Audio',
        primaryMood: analysis.primaryMood,
        secondaryMood: analysis.secondaryMood,
        classifiedLabel: analysis.classifiedLabel,
        metrics: analysis.metrics,
        coverGradient: 'from-purple-600 via-pink-600 to-blue-700',
        audioUrl: objectUrl,
        isUploaded: true,
        analysisOverride: analysis,
      };

      setTracks((prev) => [uploadedTrack, ...prev]);
      await selectTrack(uploadedTrack, true);
      return analysis;
    },
    [selectTrack]
  );

  const selectManualMood = useCallback(
    (moodId) => {
      const result = analyzeManualMood(moodId);
      setAnalysisResult(result);
      recordHistory(result);
      return result;
    },
    [recordHistory]
  );

  const restoreHistoryEntry = useCallback((entry) => {
    setAnalysisResult(entry);
  }, []);

  const clearHistory = useCallback(() => {
    setMoodHistory([]);
  }, []);

  const toggleWatchlist = useCallback((movie) => {
    setWatchlist((prev) => {
      const exists = prev.some((m) => m.id === movie.id);
      if (exists) {
        return prev.filter((m) => m.id !== movie.id);
      }
      return [{ ...movie, savedAt: new Date().toISOString() }, ...prev];
    });
  }, []);

  const isInWatchlist = useCallback(
    (movieId) => watchlist.some((m) => m.id === movieId),
    [watchlist]
  );

  const rankedRecommendations = useMemo(
    () => rankMoviesForMood(catalog, analysisResult),
    [catalog, analysisResult]
  );

  const filteredRecommendations = useMemo(() => {
    if (selectedPlatform === 'all') return rankedRecommendations;
    return rankedRecommendations.filter((m) => m.platforms.includes(selectedPlatform));
  }, [rankedRecommendations, selectedPlatform]);

  const triggerSurpriseMe = useCallback(() => {
    const pool = filteredRecommendations.length > 0 ? filteredRecommendations : rankedRecommendations;
    if (pool.length === 0) return;
    // Pick from top 6 best-matching movies for the current mood
    const topPool = pool.slice(0, Math.min(6, pool.length));
    const pick = topPool[Math.floor(Math.random() * topPool.length)];
    setSurpriseMovie(pick);
  }, [filteredRecommendations, rankedRecommendations]);

  const value = {
    tracks,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    setVolume,
    togglePlay,
    seekTo,
    selectTrack,
    uploadAudioFile,
    analyserRef,
    analysisResult,
    isAnalyzing,
    selectManualMood,
    catalog,
    isDemoCatalog,
    catalogRegion,
    isLoadingCatalog,
    rankedRecommendations,
    filteredRecommendations,
    selectedPlatform,
    setSelectedPlatform,
    watchlist,
    toggleWatchlist,
    isInWatchlist,
    moodHistory,
    restoreHistoryEntry,
    clearHistory,
    whyModalMovie,
    setWhyModalMovie,
    surpriseMovie,
    setSurpriseMovie,
    triggerSurpriseMe,
  };

  return <MoodflixContext.Provider value={value}>{children}</MoodflixContext.Provider>;
}

export function useMoodflix() {
  const ctx = useContext(MoodflixContext);
  if (!ctx) throw new Error('useMoodflix must be used inside MoodflixProvider');
  return ctx;
}
