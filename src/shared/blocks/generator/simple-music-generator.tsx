'use client';

import { useState, useRef, useEffect } from 'react';
import { Music, Sparkles, Play, Pause, Download, Heart, MoreHorizontal, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { useAppContext } from '@/shared/contexts/app';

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
}

export function SimpleMusicGenerator() {
  const { user, isCheckSign, setIsShowSignModal } = useAppContext();
  
  // Form state
  const [prompt, setPrompt] = useState('');
  const [isInstrumental, setIsInstrumental] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  
  // Generated songs
  const [songs, setSongs] = useState<GeneratedSong[]>([]);
  
  // Audio playback
  const [currentPlayingId, setCurrentPlayingId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Sample prompts for inspiration
  const samplePrompts = [
    "一首轻松愉快的夏日流行歌曲",
    "深情的钢琴独奏，适合冥想",
    "摇滚风格的励志歌曲",
    "电子音乐，节奏感强，适合运动",
  ];

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error('请描述你想要的音乐');
      return;
    }

    // Check auth
    if (isCheckSign && !user) {
      setIsShowSignModal(true);
      return;
    }

    setIsGenerating(true);
    setProgress(0);

    // Simulate generation progress
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + Math.random() * 10;
      });
    }, 500);

    // Simulate API call
    setTimeout(() => {
      clearInterval(progressInterval);
      setProgress(100);
      
      // Mock generated song
      const newSong: GeneratedSong = {
        id: `song-${Date.now()}`,
        title: `${prompt.slice(0, 20)}...`,
        duration: 180,
        audioUrl: '/audio/sample.mp3',
        imageUrl: '/imgs/music-cover.jpg',
        artist: 'MelodyForge AI',
        style: isInstrumental ? '纯音乐' : '流行',
        prompt: prompt,
        createdAt: new Date(),
      };

      setSongs(prev => [newSong, ...prev]);
      setPrompt('');
      setIsGenerating(false);
      setProgress(0);
      
      toast.success('音乐生成完成！');
    }, 3000);
  };

  const handlePlay = (song: GeneratedSong) => {
    if (currentPlayingId === song.id && isPlaying) {
      // Pause
      audioRef.current?.pause();
      setIsPlaying(false);
    } else {
      // Play new song
      if (audioRef.current) {
        audioRef.current.src = song.audioUrl;
        audioRef.current.play();
      }
      setCurrentPlayingId(song.id);
      setIsPlaying(true);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4">
      {/* Hero Section */}
      <div className="text-center mb-12">
        <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-purple-400 via-pink-500 to-orange-400 bg-clip-text text-transparent">
          创作你的音乐
        </h1>
        <p className="text-gray-400 text-lg">
          用AI生成专业音乐，3步完成
        </p>
      </div>

      {/* Main Generator Card */}
      <div className="bg-gradient-to-br from-gray-900/90 to-gray-800/90 backdrop-blur-xl rounded-3xl p-8 md:p-12 shadow-2xl border border-gray-700/50">
        {/* Input Section */}
        <div className="mb-6">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="描述你想要的音乐... 例如：一首轻松愉快的夏日流行歌曲，节奏明快，适合海边度假"
            className="w-full h-32 bg-gray-800/50 border-2 border-gray-700 rounded-2xl p-6 text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none transition-all resize-none text-lg"
            disabled={isGenerating}
          />
        </div>

        {/* Options */}
        <div className="flex flex-wrap gap-4 mb-8">
          <button
            onClick={() => setIsInstrumental(false)}
            className={cn(
              "px-6 py-3 rounded-full font-medium transition-all",
              !isInstrumental 
                ? "bg-purple-600 text-white shadow-lg shadow-purple-600/30" 
                : "bg-gray-800 text-gray-400 hover:bg-gray-700"
            )}
            disabled={isGenerating}
          >
            🎤 带歌词
          </button>
          <button
            onClick={() => setIsInstrumental(true)}
            className={cn(
              "px-6 py-3 rounded-full font-medium transition-all",
              isInstrumental 
                ? "bg-purple-600 text-white shadow-lg shadow-purple-600/30" 
                : "bg-gray-800 text-gray-400 hover:bg-gray-700"
            )}
            disabled={isGenerating}
          >
            🎵 纯音乐
          </button>
        </div>

        {/* Generate Button */}
        <button
          onClick={handleGenerate}
          disabled={isGenerating || !prompt.trim()}
          className={cn(
            "w-full py-5 rounded-2xl font-bold text-xl transition-all",
            "bg-gradient-to-r from-purple-600 to-pink-600",
            "hover:from-purple-700 hover:to-pink-700",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            "shadow-xl shadow-purple-600/30",
            "flex items-center justify-center gap-3"
          )}
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin" />
              <span>生成中... {Math.round(progress)}%</span>
            </>
          ) : (
            <>
              <Sparkles className="w-6 h-6" />
              <span>生成音乐</span>
            </>
          )}
        </button>

        {/* Progress Bar */}
        {isGenerating && (
          <div className="mt-6 h-2 bg-gray-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-purple-600 to-pink-600 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {/* Sample Prompts */}
        {songs.length === 0 && !isGenerating && (
          <div className="mt-8">
            <p className="text-gray-500 text-sm mb-3">试试这些：</p>
            <div className="flex flex-wrap gap-2">
              {samplePrompts.map((sample, idx) => (
                <button
                  key={idx}
                  onClick={() => setPrompt(sample)}
                  className="px-4 py-2 bg-gray-800/50 text-gray-400 rounded-full text-sm hover:bg-gray-700 hover:text-white transition-all"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Generated Songs Grid */}
      {songs.length > 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-white mb-6">你的创作</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {songs.map((song) => (
              <div
                key={song.id}
                className="group bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl overflow-hidden border border-gray-700/50 hover:border-purple-500/50 transition-all hover:shadow-xl hover:shadow-purple-600/20"
              >
                {/* Album Art */}
                <div className="relative aspect-square bg-gradient-to-br from-purple-600/20 to-pink-600/20">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Music className="w-20 h-20 text-gray-600" />
                  </div>
                  
                  {/* Play Button Overlay */}
                  <button
                    onClick={() => handlePlay(song)}
                    className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <div className="w-16 h-16 rounded-full bg-purple-600 flex items-center justify-center shadow-xl">
                      {currentPlayingId === song.id && isPlaying ? (
                        <Pause className="w-8 h-8 text-white" />
                      ) : (
                        <Play className="w-8 h-8 text-white ml-1" />
                      )}
                    </div>
                  </button>

                  {/* Duration Badge */}
                  <div className="absolute bottom-3 right-3 bg-black/60 px-2 py-1 rounded text-xs text-white">
                    {formatDuration(song.duration)}
                  </div>
                </div>

                {/* Song Info */}
                <div className="p-5">
                  <h3 className="font-bold text-white text-lg mb-1 truncate">
                    {song.title}
                  </h3>
                  <p className="text-gray-400 text-sm mb-3">{song.artist}</p>
                  
                  {/* Tags */}
                  <div className="flex gap-2 mb-4">
                    <span className="px-3 py-1 bg-purple-600/20 text-purple-400 rounded-full text-xs">
                      {song.style}
                    </span>
                    <span className="px-3 py-1 bg-pink-600/20 text-pink-400 rounded-full text-xs">
                      AI生成
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between">
                    <div className="flex gap-3">
                      <button className="text-gray-400 hover:text-white transition-colors">
                        <Heart className="w-5 h-5" />
                      </button>
                      <button className="text-gray-400 hover:text-white transition-colors">
                        <Download className="w-5 h-5" />
                      </button>
                      <button className="text-gray-400 hover:text-white transition-colors">
                        <MoreHorizontal className="w-5 h-5" />
                      </button>
                    </div>
                    <span className="text-gray-500 text-xs">
                      {song.createdAt.toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Audio Element */}
      <audio ref={audioRef} className="hidden" />

      {/* Footer */}
      <div className="mt-16 text-center text-gray-600 text-sm">
        <p>由 MelodyForge AI 驱动 • 参考 Suno & Udio 设计</p>
      </div>
    </div>
  );
}
