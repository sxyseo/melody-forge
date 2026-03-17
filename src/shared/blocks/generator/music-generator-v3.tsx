'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Music,
  Play,
  Pause,
  Download,
  Loader2,
  Heart,
  Share2,
  MoreVertical,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/shared/components/ui/button';
import { Textarea } from '@/shared/components/ui/textarea';
import { Badge } from '@/shared/components/ui/badge';
import { Progress } from '@/shared/components/ui/progress';
import { cn } from '@/shared/lib/utils';
import { toast } from 'sonner';

interface GeneratedSong {
  id: string;
  title: string;
  duration: number;
  audioUrl: string;
  imageUrl?: string;
  artist: string;
  style: string;
  prompt: string;
  createdAt: Date;
  isFavorite: boolean;
}

/**
 * MelodyForge Music Generator V3
 * 
 * Design Principles:
 * - Universal accessibility (6-year-olds to 80-year-olds)
 * - Mobile-first responsive design
 * - World-class UI/UX
 * - 3-step creation process
 */
export function MusicGeneratorV3() {
  // Simple state
  const [step, setStep] = useState(1); // 1: Describe, 2: Generating, 3: Listen
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('Pop');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSong, setCurrentSong] = useState<GeneratedSong | null>(null);
  const [songs, setSongs] = useState<GeneratedSong[]>([]);
  const [progress, setProgress] = useState(0);

  const audioRef = useRef<HTMLAudioElement>(null);

  // Music styles (simplified for kids and seniors)
  const MUSIC_STYLES = [
    { id: 'pop', name: 'Pop', emoji: '🎤', color: 'from-pink-500 to-rose-500' },
    { id: 'rock', name: 'Rock', emoji: '🎸', color: 'from-red-500 to-orange-500' },
    { id: 'electronic', name: 'Electronic', emoji: '🎹', color: 'from-blue-500 to-cyan-500' },
    { id: 'jazz', name: 'Jazz', emoji: '🎷', color: 'from-purple-500 to-indigo-500' },
    { id: 'classical', name: 'Classical', emoji: '🎻', color: 'from-amber-500 to-yellow-500' },
    { id: 'folk', name: 'Folk', emoji: '🪕', color: 'from-green-500 to-emerald-500' },
    { id: 'hiphop', name: 'Hip Hop', emoji: '🎤', color: 'from-violet-500 to-purple-500' },
    { id: 'country', name: 'Country', emoji: '🤠', color: 'from-orange-500 to-amber-500' },
  ];

  // Example prompts for inspiration
  const EXAMPLE_PROMPTS = [
    "A happy birthday song for my grandma",
    "A relaxing piano melody for studying",
    "An energetic workout song",
    "A gentle lullaby for babies",
    "A fun song about friendship",
    "Background music for a cozy cafe",
  ];

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error('Please describe your music first');
      return;
    }

    setStep(2);
    setProgress(0);

    // Simulate generation progress
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 95) {
          clearInterval(interval);
          return prev;
        }
        return prev + Math.random() * 15;
      });
    }, 500);

    // TODO: Call actual API
    setTimeout(() => {
      clearInterval(interval);
      setProgress(100);
      
      // Mock generated song
      const newSong: GeneratedSong = {
        id: Date.now().toString(),
        title: 'My Generated Song',
        duration: 180,
        audioUrl: '/demo-music.mp3',
        artist: 'MelodyForge AI',
        style: selectedStyle,
        prompt,
        createdAt: new Date(),
        isFavorite: false,
      };

      setSongs([newSong, ...songs]);
      setCurrentSong(newSong);
      setStep(3);
    }, 3000);
  };

  const togglePlay = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const toggleFavorite = (songId: string) => {
    setSongs(songs.map(song =>
      song.id === songId ? { ...song, isFavorite: !song.isFavorite } : song
    ));
    toast.success('Updated favorites');
  };

  const handleShare = async (song: GeneratedSong) => {
    if (navigator.share) {
      await navigator.share({
        title: song.title,
        text: `Check out this AI-generated song: ${song.title}`,
        url: window.location.href,
      });
    } else {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard');
    }
  };

  const handleDownload = (song: GeneratedSong) => {
    // TODO: Implement actual download
    toast.success('Download started');
  };

  const resetCreator = () => {
    setStep(1);
    setPrompt('');
    setProgress(0);
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 md:py-12">
      {/* Header */}
      <div className="text-center mb-8 md:mb-12">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="inline-flex items-center justify-center w-20 h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 mb-4 md:mb-6"
        >
          <Music className="w-10 h-10 md:w-12 md:h-12 text-white" />
        </motion.div>
        <h1 className="text-3xl md:text-5xl font-bold mb-3 md:mb-4 bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 bg-clip-text text-transparent">
          Create Your Music
        </h1>
        <p className="text-base md:text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
          Describe the music you want, and our AI will create it for you in seconds
        </p>
      </div>

      <AnimatePresence mode="wait">
        {/* Step 1: Describe Your Music */}
        {step === 1 && (
          <motion.div
            key="step1"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6 md:space-y-8"
          >
            {/* Prompt Input */}
            <div>
              <label className="block text-sm font-medium mb-2 md:mb-3 text-gray-700 dark:text-gray-200">
                What kind of music do you want? ✨
              </label>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Example: A happy birthday song for my grandma with piano and soft vocals"
                className="min-h-[120px] md:min-h-[150px] text-base md:text-lg rounded-2xl border-2 focus:border-purple-500 transition-all resize-none"
              />
            </div>

            {/* Example Prompts */}
            <div>
              <p className="text-sm font-medium mb-2 md:mb-3 text-gray-600 dark:text-gray-400">
                Need inspiration? Try these:
              </p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_PROMPTS.map((example, index) => (
                  <button
                    key={index}
                    onClick={() => setPrompt(example)}
                    className="px-3 md:px-4 py-2 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-purple-100 dark:hover:bg-purple-900/30 text-sm transition-all text-left"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>

            {/* Music Style Selection */}
            <div>
              <label className="block text-sm font-medium mb-3 md:mb-4 text-gray-700 dark:text-gray-200">
                Choose a music style 🎵
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {MUSIC_STYLES.map((style) => (
                  <button
                    key={style.id}
                    onClick={() => setSelectedStyle(style.name)}
                    className={cn(
                      "relative p-4 md:p-6 rounded-2xl border-2 transition-all overflow-hidden group",
                      selectedStyle === style.name
                        ? "border-purple-500 bg-purple-50 dark:bg-purple-900/20"
                        : "border-gray-200 dark:border-gray-700 hover:border-purple-300"
                    )}
                  >
                    <div className="relative z-10">
                      <div className="text-3xl md:text-4xl mb-2">{style.emoji}</div>
                      <div className="font-medium text-sm md:text-base">{style.name}</div>
                    </div>
                    {selectedStyle === style.name && (
                      <div className={cn(
                        "absolute inset-0 bg-gradient-to-br opacity-10",
                        style.color
                      )} />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              disabled={!prompt.trim()}
              className="w-full h-14 md:h-16 text-lg md:text-xl font-semibold rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              size="lg"
            >
              <Sparkles className="w-5 h-5 md:w-6 md:h-6 mr-2" />
              Create My Music
            </Button>
          </motion.div>
        )}

        {/* Step 2: Generating */}
        {step === 2 && (
          <motion.div
            key="step2"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="text-center py-12 md:py-20"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="inline-block mb-6 md:mb-8"
            >
              <div className="w-20 h-20 md:w-24 md:h-24 rounded-full border-4 border-purple-200 border-t-purple-600" />
            </motion.div>
            <h2 className="text-2xl md:text-3xl font-bold mb-3 md:mb-4">Creating Your Music...</h2>
            <p className="text-gray-600 dark:text-gray-300 mb-6 md:mb-8">
              Our AI is composing something special for you
            </p>
            <div className="max-w-md mx-auto px-4">
              <Progress value={progress} className="h-3 rounded-full" />
              <p className="text-sm text-gray-500 mt-2">{Math.round(progress)}% complete</p>
            </div>
          </motion.div>
        )}

        {/* Step 3: Listen & Download */}
        {step === 3 && currentSong && (
          <motion.div
            key="step3"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6 md:space-y-8"
          >
            {/* Current Song Player */}
            <div className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-3xl p-6 md:p-8 text-white">
              <div className="flex items-center justify-between mb-4 md:mb-6">
                <div>
                  <h3 className="text-xl md:text-2xl font-bold mb-1">{currentSong.title}</h3>
                  <p className="text-white/80 text-sm md:text-base">by {currentSong.artist}</p>
                </div>
                <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
                  {currentSong.style}
                </Badge>
              </div>

              {/* Play Button */}
              <div className="flex items-center justify-center gap-4 mb-6">
                <button
                  onClick={togglePlay}
                  className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-white flex items-center justify-center hover:scale-105 transition-transform shadow-xl"
                >
                  {isPlaying ? (
                    <Pause className="w-8 h-8 md:w-10 md:h-10 text-purple-600" />
                  ) : (
                    <Play className="w-8 h-8 md:w-10 md:h-10 text-purple-600 ml-1" />
                  )}
                </button>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-center gap-3 md:gap-4">
                <Button
                  onClick={() => toggleFavorite(currentSong.id)}
                  variant="ghost"
                  size="lg"
                  className="text-white hover:bg-white/20"
                >
                  <Heart className={cn("w-5 h-5 md:w-6 md:h-6", currentSong.isFavorite && "fill-current")} />
                </Button>
                <Button
                  onClick={() => handleShare(currentSong)}
                  variant="ghost"
                  size="lg"
                  className="text-white hover:bg-white/20"
                >
                  <Share2 className="w-5 h-5 md:w-6 md:h-6" />
                </Button>
                <Button
                  onClick={() => handleDownload(currentSong)}
                  variant="ghost"
                  size="lg"
                  className="text-white hover:bg-white/20"
                >
                  <Download className="w-5 h-5 md:w-6 md:h-6" />
                </Button>
              </div>
            </div>

            {/* Create Another */}
            <Button
              onClick={resetCreator}
              variant="outline"
              className="w-full h-12 md:h-14 text-base md:text-lg rounded-2xl"
              size="lg"
            >
              <Sparkles className="w-5 h-5 mr-2" />
              Create Another Song
            </Button>

            {/* Song History */}
            {songs.length > 1 && (
              <div>
                <h3 className="text-lg font-semibold mb-3 md:mb-4">Your Recent Creations</h3>
                <div className="space-y-3">
                  {songs.slice(1).map((song) => (
                    <div
                      key={song.id}
                      className="flex items-center justify-between p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0">
                          <Music className="w-6 h-6 text-white" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium truncate">{song.title}</p>
                          <p className="text-sm text-gray-500 truncate">{song.prompt}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                        <Button
                          onClick={() => setCurrentSong(song)}
                          variant="ghost"
                          size="sm"
                          className="rounded-full"
                        >
                          <Play className="w-4 h-4" />
                        </Button>
                        <Button
                          onClick={() => toggleFavorite(song.id)}
                          variant="ghost"
                          size="sm"
                          className="rounded-full"
                        >
                          <Heart className={cn("w-4 h-4", song.isFavorite && "fill-current text-red-500")} />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hidden Audio Element */}
      <audio ref={audioRef} src={currentSong?.audioUrl} onEnded={() => setIsPlaying(false)} />
    </div>
  );
}
