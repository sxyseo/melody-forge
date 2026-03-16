'use client';

import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle,
  Clock,
  CreditCard,
  Download,
  Loader2,
  Music,
  Pause,
  Play,
  User,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Link } from '@/core/i18n/navigation';
import { AISong, AITaskStatus } from '@/extensions/ai/types';
import { LazyImage } from '@/shared/blocks/common/lazy-image';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Progress } from '@/shared/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import { Switch } from '@/shared/components/ui/switch';
import { Textarea } from '@/shared/components/ui/textarea';
import { useAppContext } from '@/shared/contexts/app';
import { cn } from '@/shared/lib/utils';

interface GeneratedSong {
  id: string;
  title: string;
  duration: number;
  audioUrl: string;
  imageUrl?: string;
  artist: string;
  style: string;
  status: string;
  prompt?: string;
}

interface MusicGeneratorProps {
  srOnlyTitle?: string;
  className?: string;
}

// Music style tags
const MUSIC_STYLES = [
  'Pop', 'Rock', 'Hip Hop', 'R&B', 'Electronic', 'Jazz',
  'Classical', 'Country', 'Folk', 'Metal', 'Blues', 'Reggae',
  'Latin', 'World', 'Indie', 'Alternative', 'Punk', 'Soul'
];

// AI Model options
const AI_MODELS = [
  { value: 'suno-v5', label: 'Suno V5', provider: 'suno' },
  { value: 'suno-v4.5', label: 'Suno V4.5', provider: 'suno' },
  { value: 'udio', label: 'Udio', provider: 'udio' },
  { value: 'stability-ai', label: 'Stability AI', provider: 'stability' },
];

export function MusicGenerator({ className, srOnlyTitle }: MusicGeneratorProps) {
  const t = useTranslations('ai.music');
  const { user, isCheckSign, setIsShowSignModal, fetchUserCredits } =
    useAppContext();

  // Form state
  const [selectedModel, setSelectedModel] = useState('suno-v5');
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [customMode, setCustomMode] = useState(false);
  const [title, setTitle] = useState('');
  const [style, setStyle] = useState('');
  const [instrumental, setInstrumental] = useState(false);
  const [lyrics, setLyrics] = useState('');
  const [prompt, setPrompt] = useState('');

  // Generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [generatedSongs, setGeneratedSongs] = useState<GeneratedSong[]>([]);
  const [currentPlayingSong, setCurrentPlayingSong] =
    useState<GeneratedSong | null>(null);
  const [generationStartTime, setGenerationStartTime] = useState<number | null>(
    null
  );

  // Audio playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);

  // Cost credits
  const costCredits = 10;

  // Client-side mounting state to prevent hydration mismatch
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Toggle style tag
  const toggleStyle = (styleTag: string) => {
    setSelectedStyles(prev => 
      prev.includes(styleTag)
        ? prev.filter(s => s !== styleTag)
        : [...prev, styleTag]
    );
  };

  // Initialize waveform visualization
  const initWaveform = () => {
    if (!audioRef.current || !canvasRef.current) return;

    try {
      // Create audio context if not exists
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }

      // Create analyser if not exists
      if (!analyserRef.current) {
        analyserRef.current = audioContextRef.current.createAnalyser();
        analyserRef.current.fftSize = 256;
      }

      // Connect audio element to analyser if not connected
      if (!sourceRef.current && audioRef.current) {
        sourceRef.current = audioContextRef.current.createMediaElementSource(audioRef.current);
        sourceRef.current.connect(analyserRef.current);
        analyserRef.current.connect(audioContextRef.current.destination);
      }

      // Start visualization
      drawWaveform();
    } catch (error) {
      console.error('Failed to initialize waveform:', error);
    }
  };

  // Draw waveform
  const drawWaveform = () => {
    if (!canvasRef.current || !analyserRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const analyser = analyserRef.current;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);

      analyser.getByteFrequencyData(dataArray);

      const width = canvas.width;
      const height = canvas.height;

      ctx.fillStyle = 'rgb(15, 23, 42)';
      ctx.fillRect(0, 0, width, height);

      const barWidth = (width / bufferLength) * 2.5;
      let barHeight;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        barHeight = (dataArray[i] / 255) * height;

        // Create gradient
        const gradient = ctx.createLinearGradient(0, height - barHeight, 0, height);
        gradient.addColorStop(0, 'rgb(139, 92, 246)');
        gradient.addColorStop(1, 'rgb(79, 70, 229)');

        ctx.fillStyle = gradient;
        ctx.fillRect(x, height - barHeight, barWidth, barHeight);

        x += barWidth + 1;
      }
    };

    draw();
  };

  // Stop waveform visualization
  const stopWaveform = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
  };

  // Task polling
  const pollTaskStatus = async (taskId: string) => {
    try {
      // Check timeout (3 minutes = 180000ms)
      if (generationStartTime) {
        const elapsedTime = Date.now() - generationStartTime;
        if (elapsedTime > 180000) {
          setProgress(0);
          setIsGenerating(false);
          setGenerationStartTime(null);
          toast.error('Generate music timed out. Please try again.');
          return true;
        }
      }

      const resp = await fetch(`/api/music/status/${taskId}`);

      if (!resp.ok) {
        throw new Error(`request failed with status: ${resp.status}`);
      }

      const { code, message, data } = await resp.json();
      if (code !== 0) {
        throw new Error(message);
      }

      const { status, progress: taskProgress, songs } = data;

      // Update progress
      if (taskProgress) {
        setProgress(taskProgress);
      }

      // Update songs if available
      if (songs && songs.length > 0) {
        setGeneratedSongs(songs);
      }

      // Task completed
      if (status === 'success') {
        setProgress(100);
        setIsGenerating(false);
        setGenerationStartTime(null);
        return true;
      }

      // Task failed
      if (status === 'failed') {
        setProgress(0);
        setIsGenerating(false);
        setGenerationStartTime(null);
        toast.error('Generate music failed');
        fetchUserCredits();
        return true;
      }

      return false;
    } catch (error: any) {
      console.error('Error polling task:', error);
      setIsGenerating(false);
      setProgress(0);
      setGenerationStartTime(null);
      toast.error('Create song failed: ' + error.message);
      fetchUserCredits();
      return true;
    }
  };

  // Start task polling
  useEffect(() => {
    if (taskId && isGenerating) {
      const interval = setInterval(async () => {
        const completed = await pollTaskStatus(taskId);
        if (completed) {
          clearInterval(interval);
        }
      }, 5000); // Poll every 5 seconds

      return () => clearInterval(interval);
    }
  }, [taskId, isGenerating, generationStartTime]);

  // Handle audio time update
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => setDuration(audio.duration);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentPlayingSong(null);
      stopWaveform();
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
    };
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopWaveform();
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const handleGenerate = async () => {
    if (!user) {
      setIsShowSignModal(true);
      return;
    }

    if (!user.credits || user.credits.remainingCredits < costCredits) {
      toast.error('Insufficient credits');
      return;
    }

    if (!selectedModel) {
      toast.error('Please select a model');
      return;
    }

    if (customMode) {
      if (!title || !style) {
        toast.error('Please enter title and style');
        return;
      }
      if (!instrumental && !lyrics) {
        toast.error('Please enter lyrics');
        return;
      }
    } else {
      if (!prompt) {
        toast.error('Please enter prompt');
        return;
      }
    }

    const params: any = {
      model: selectedModel,
      prompt: customMode ? undefined : prompt,
      styles: selectedStyles,
      options: {
        customMode,
        style: customMode ? style : selectedStyles.join(', '),
        title,
        instrumental,
        lyrics: customMode && !instrumental ? lyrics : undefined,
      },
    };

    setIsGenerating(true);
    setProgress(10);
    setGeneratedSongs([]);
    setCurrentPlayingSong(null);
    setGenerationStartTime(Date.now());

    try {
      const resp = await fetch('/api/music/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(params),
      });

      if (!resp.ok) {
        throw new Error(`request failed with status: ${resp.status}`);
      }

      const { code, message, data } = await resp.json();
      if (code !== 0) {
        throw new Error(message || 'Failed to generate music');
      }

      const { taskId } = data;
      if (!taskId) {
        throw new Error('Failed to generate music');
      }

      await fetchUserCredits();
      setTaskId(taskId);
      setProgress(20);
    } catch (err: any) {
      toast.error('Failed to generate music: ' + err.message);
      setIsGenerating(false);
      setProgress(0);
      setGenerationStartTime(null);
    }
  };

  const togglePlay = async (song: GeneratedSong) => {
    if (!song?.audioUrl) return;

    setIsLoadingAudio(true);

    try {
      // Stop current audio if playing
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        stopWaveform();
      }

      // If clicking on currently playing song, just pause
      if (currentPlayingSong?.id === song.id && isPlaying) {
        setIsPlaying(false);
        setCurrentPlayingSong(null);
        setIsLoadingAudio(false);
        return;
      }

      // Create new audio for the selected song
      audioRef.current = new Audio(song.audioUrl);
      
      audioRef.current.addEventListener('error', (e) => {
        console.error('Audio playback error:', e);
        setIsLoadingAudio(false);
        setIsPlaying(false);
        setCurrentPlayingSong(null);
        stopWaveform();
      });

      // Play the selected song
      await audioRef.current.play();
      
      // Initialize waveform after playing starts
      setTimeout(() => {
        initWaveform();
      }, 100);

      setIsPlaying(true);
      setCurrentPlayingSong(song);
      setIsLoadingAudio(false);
    } catch (error) {
      console.error('Failed to play audio:', error);
      setIsLoadingAudio(false);
      setIsPlaying(false);
      setCurrentPlayingSong(null);
      stopWaveform();
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const downloadAudio = async (song: GeneratedSong) => {
    if (!song?.audioUrl) return;

    try {
      toast.info('Downloading...');

      const response = await fetch(
        `/api/proxy/file?url=${encodeURIComponent(song.audioUrl)}`
      );
      if (!response.ok) {
        throw new Error('Failed to fetch audio file');
      }

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${song.title}.mp3`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setTimeout(() => URL.revokeObjectURL(blobUrl), 100);
      toast.success('Download completed');
    } catch (error) {
      console.error('Failed to download audio:', error);
      toast.error('Download failed');
    }
  };

  return (
    <section id="create" className={cn('py-16 md:py-24', className)}>
      {srOnlyTitle && <h2 className="sr-only">{srOnlyTitle}</h2>}
      <div className="container">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {/* Left side - Form */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Music className="h-5 w-5" />
                  Create Your Music
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Model Selection */}
                <div className="space-y-2">
                  <Label className="text-slate-200">AI Model</Label>
                  <Select value={selectedModel} onValueChange={setSelectedModel}>
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      {AI_MODELS.map((model) => (
                        <SelectItem 
                          key={model.value} 
                          value={model.value}
                          className="text-white hover:bg-slate-700"
                        >
                          {model.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Custom Mode Toggle */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={customMode}
                      onCheckedChange={setCustomMode}
                    />
                    <Label className="text-slate-200">Custom Mode</Label>
                  </div>
                </div>

                {/* Custom Mode Fields */}
                {customMode && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="title" className="text-slate-200">Title</Label>
                      <Input
                        id="title"
                        placeholder="Enter song title..."
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="style" className="text-slate-200">Style</Label>
                      <Textarea
                        id="style"
                        placeholder="Describe the music style..."
                        value={style}
                        onChange={(e) => setStyle(e.target.value)}
                        className="min-h-24 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                      />
                    </div>
                  </>
                )}

                {/* Prompt (Non-custom mode) */}
                {!customMode && (
                  <div className="space-y-2">
                    <Label htmlFor="prompt" className="text-slate-200">Prompt</Label>
                    <Textarea
                      id="prompt"
                      placeholder="Describe the music you want to create..."
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      className="min-h-32 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                      required
                    />
                  </div>
                )}

                {/* Style Tags (Non-custom mode) */}
                {!customMode && (
                  <div className="space-y-2">
                    <Label className="text-slate-200">Music Style</Label>
                    <div className="flex flex-wrap gap-2">
                      {MUSIC_STYLES.map((styleTag) => (
                        <Badge
                          key={styleTag}
                          variant={selectedStyles.includes(styleTag) ? 'default' : 'outline'}
                          className={cn(
                            'cursor-pointer transition-all',
                            selectedStyles.includes(styleTag)
                              ? 'bg-violet-600 hover:bg-violet-700'
                              : 'border-slate-600 text-slate-300 hover:bg-slate-800'
                          )}
                          onClick={() => toggleStyle(styleTag)}
                        >
                          {styleTag}
                          {selectedStyles.includes(styleTag) && (
                            <X className="ml-1 h-3 w-3" />
                          )}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Instrumental Switch */}
                <div className="flex items-center space-x-2">
                  <Switch
                    id="instrumental"
                    checked={instrumental}
                    onCheckedChange={setInstrumental}
                  />
                  <Label htmlFor="instrumental" className="text-slate-200">
                    Instrumental Only
                  </Label>
                </div>

                {/* Lyrics (Custom mode, non-instrumental) */}
                {customMode && !instrumental && (
                  <div className="space-y-2">
                    <Label htmlFor="lyrics" className="text-slate-200">Lyrics</Label>
                    <Textarea
                      id="lyrics"
                      placeholder="Enter your lyrics..."
                      value={lyrics}
                      onChange={(e) => setLyrics(e.target.value)}
                      className="min-h-32 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                    />
                  </div>
                )}

                {/* Generate Button */}
                {!isMounted ? (
                  <Button className="w-full bg-violet-600 hover:bg-violet-700" size="lg" disabled>
                    <Music className="mr-2 h-4 w-4" />
                    Generate Music
                  </Button>
                ) : isCheckSign ? (
                  <Button className="w-full bg-violet-600 hover:bg-violet-700" size="lg" disabled>
                    <Loader2 className="size-4 animate-spin" /> Loading...
                  </Button>
                ) : user ? (
                  <Button
                    onClick={handleGenerate}
                    disabled={isGenerating}
                    className="w-full bg-violet-600 hover:bg-violet-700"
                    size="lg"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Music className="mr-2 h-4 w-4" />
                        Generate Music
                      </>
                    )}
                  </Button>
                ) : (
                  <Button
                    className="w-full bg-violet-600 hover:bg-violet-700"
                    size="lg"
                    onClick={() => setIsShowSignModal(true)}
                  >
                    <User className="mr-2 h-4 w-4" />
                    Sign In to Generate
                  </Button>
                )}

                {/* Credits Info */}
                {user && user.credits && user.credits.remainingCredits > 0 ? (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-violet-400">
                      Cost: {costCredits} credits
                    </span>
                    <span className="text-slate-300 font-medium">
                      Remaining: {user.credits.remainingCredits} credits
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-violet-400">
                      Cost: {costCredits} credits
                    </span>
                    <Link href="/pricing">
                      <Button size="sm" variant="outline" className="border-slate-700 text-slate-300">
                        <CreditCard className="mr-2 h-4 w-4" />
                        Buy Credits
                      </Button>
                    </Link>
                  </div>
                )}

                {/* Progress Bar */}
                {isGenerating && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-300">Generating...</span>
                      <span className="text-violet-400">{progress}%</span>
                    </div>
                    <Progress value={progress} className="w-full bg-slate-800" />
                    <p className="text-slate-500 text-center text-sm">
                      This may take 1-2 minutes
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Right side - Generated Song Display */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Music className="h-5 w-5" />
                  Generated Music
                </CardTitle>
              </CardHeader>
              <CardContent>
                {generatedSongs.length > 0 ? (
                  <div className="space-y-4">
                    {/* Waveform Visualization */}
                    {currentPlayingSong && (
                      <div className="mb-4">
                        <canvas
                          ref={canvasRef}
                          width={400}
                          height={100}
                          className="w-full rounded-lg bg-slate-950"
                        />
                        <div className="mt-2 flex justify-between text-sm text-slate-400">
                          <span>{formatDuration(currentTime)}</span>
                          <span>{formatDuration(duration)}</span>
                        </div>
                      </div>
                    )}

                    {generatedSongs.map((song, index) => {
                      const isCurrentlyPlaying =
                        currentPlayingSong?.id === song.id && isPlaying;
                      const isCurrentlyLoading =
                        currentPlayingSong?.id === song.id && isLoadingAudio;

                      return (
                        <div key={song.id} className="space-y-4">
                          <div className="flex gap-4">
                            <div className="relative flex-shrink-0">
                              <div className="bg-slate-800 relative h-20 w-20 overflow-hidden rounded-lg">
                                {song.imageUrl ? (
                                  <LazyImage
                                    src={song.imageUrl}
                                    alt={song.title}
                                    fill
                                    className="object-cover"
                                  />
                                ) : (
                                  <div className="from-violet-600/20 to-indigo-600/20 flex h-full w-full items-center justify-center bg-gradient-to-br">
                                    <Music className="text-slate-400 h-6 w-6" />
                                  </div>
                                )}
                              </div>
                              {song.audioUrl && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  className="absolute top-6 right-6 h-8 w-8 rounded-full p-0 shadow-lg bg-violet-600 hover:bg-violet-700"
                                  onClick={() => togglePlay(song)}
                                  disabled={isCurrentlyLoading}
                                >
                                  {isCurrentlyLoading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : isCurrentlyPlaying ? (
                                    <Pause className="h-3 w-3" />
                                  ) : (
                                    <Play className="h-3 w-3" />
                                  )}
                                </Button>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <h3 className="text-white mb-1 text-lg font-semibold">
                                {song.title}
                              </h3>
                              <div className="text-slate-400 mb-2 flex items-center gap-2 text-sm">
                                <User className="h-4 w-4" />
                                <span>{song.artist}</span>
                                <Clock className="ml-2 h-4 w-4" />
                                <span>{formatDuration(song.duration)}</span>
                              </div>
                              <div className="mb-2 line-clamp-1 flex flex-wrap gap-1">
                                {song.style &&
                                  song.style
                                    .split(',')
                                    .slice(0, 3)
                                    .map((tag, tagIndex) => (
                                      <Badge
                                        key={tagIndex}
                                        variant="outline"
                                        className="text-xs border-violet-600 text-violet-400"
                                      >
                                        {tag.trim()}
                                      </Badge>
                                    ))}
                              </div>
                              <div className="flex items-center gap-2 text-sm">
                                {song.audioUrl ? (
                                  <div className="flex items-center gap-2 text-green-400">
                                    <CheckCircle className="h-4 w-4" />
                                    <span>Ready to play</span>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2 text-yellow-400">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    <span>Generating audio...</span>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-col gap-2">
                              {song.audioUrl && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => downloadAudio(song)}
                                  className="border-slate-700 text-slate-300 hover:bg-slate-800"
                                >
                                  <Download className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                          {index < generatedSongs.length - 1 && (
                            <div className="border-t border-slate-800" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="bg-slate-800 mb-4 flex h-16 w-16 items-center justify-center rounded-full">
                      <Music className="text-slate-400 h-8 w-8" />
                    </div>
                    <p className="text-slate-400 mb-2">
                      {isGenerating
                        ? 'Generating your music...'
                        : 'No music generated yet'}
                    </p>
                    {!isGenerating && (
                      <p className="text-slate-500 text-sm">
                        Fill in the form and click generate to create music
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
