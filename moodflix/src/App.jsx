import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MoodflixProvider } from './context/MoodflixContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import MiniPlayer from './components/MiniPlayer';
import WhyMovieModal from './components/WhyMovieModal';
import SurpriseModal from './components/SurpriseModal';
import HomePage from './pages/HomePage';
import DiscoverMusicPage from './pages/DiscoverMusicPage';
import MoodAnalysisPage from './pages/MoodAnalysisPage';
import RecommendationsPage from './pages/RecommendationsPage';
import ExploreMoodPage from './pages/ExploreMoodPage';
import WatchlistPage from './pages/WatchlistPage';
import AboutPage from './pages/AboutPage';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.main
        key={location.pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.22 }}
        className="flex-1"
      >
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/discover" element={<DiscoverMusicPage />} />
          <Route path="/analysis" element={<MoodAnalysisPage />} />
          <Route path="/recommendations" element={<RecommendationsPage />} />
          <Route path="/explore" element={<ExploreMoodPage />} />
          <Route path="/watchlist" element={<WatchlistPage />} />
          <Route path="/about" element={<AboutPage />} />
        </Routes>
      </motion.main>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <MoodflixProvider>
        <div className="flex min-h-screen flex-col bg-[#06070d] text-slate-100">
          <Navbar />
          <AnimatedRoutes />
          <Footer />
          <MiniPlayer />
          <WhyMovieModal />
          <SurpriseModal />
        </div>
      </MoodflixProvider>
    </BrowserRouter>
  );
}
