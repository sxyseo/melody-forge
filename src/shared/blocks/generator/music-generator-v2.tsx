'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Music, Play, Pause, Download, Heart, Share2, 
  Settings, ChevronDown, Sparkles, Loader2, 
  Volume2, VolumeX, SkipBack, SkipForward, Repeat
} from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Progress } from '@/shared/components/ui/progress';
import { Textarea } from '@/shared/components/ui/textarea';
import { Badge } from '@/shared/components/ui/badge';
import { Switch } from '@/shared/components/ui/switch';
import { Label } from '@/shared/components/ui/label';
import { toast } from 'sonner';

// 音乐风格标签
const MUSIC_STYLES = [
  { id: 'pop', name: '流行', emoji: '🎤' },
  { id: 'rock', name: '摇滚', emoji: '🎸' },
  { id: 'electronic', name: '电子', emoji: '🎹' },
  { id: 'hiphop', name: '嘻哈', emoji: '🎧' },
  { id: 'classical', name: '古典', emoji: '🎻' },
  { id: 'jazz', name: '爵士', emoji: '🎷' },
  { id: 'country', name: '乡村', emoji: '🤠' },
  { id: 'rnb', name: 'R&B', emoji: '🎵' },
  { id: 'folk', name: '民谣', emoji: '🎼' },
  { id: 'metal', name: '金属', emoji: '🤘' },
  { id: 'blues', name: '蓝调', emoji: '🎺' },
  { id: 'reggae', name: '雷鬼', emoji: '🌴' },
];

// AI模型选项
const AI_MODELS = [
  { id: 'suno-v5', name: 'Suno V5', badge: '最新', recommended: true },
  { id: 'suno-v4.5', name: 'Suno V4.5', badge: '稳定' },
  { id: 'udio', name: 'Udio', badge: '专业' },
  { id: 'stability', name: 'Stability AI', badge: '创意' },
];

export function MusicGeneratorV2() {
  // 状态管理
  const [prompt, setPrompt] = useState('');
  const [selectedStyles, setSelectedStyles] = useState<string[]>(['pop']);
  const [selectedModel, setSelectedModel] = useState('suno-v5');
  const [isInstrumental, setIsInstrumental] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generatedMusic, setGeneratedMusic] = useState<any>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const analyserRef = useRef<any>(null);

  // 切换风格选择
  const toggleStyle = (styleId: string) => {
    setSelectedStyles(prev => 
      prev.includes(styleId) 
        ? prev.filter(s => s !== styleId)
        : [...prev, styleId].slice(0, 3) // 最多选3个
    );
  };

  // 生成音乐
  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error('请输入音乐描述');
      return;
    }

    setIsGenerating(true);
    setProgress(0);

    try {
      // 调用API生成音乐
      const response = await fetch('/api/music/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: selectedModel,
          prompt: prompt.trim(),
          styles: selectedStyles,
          options: { instrumental: isInstrumental }
        })
      });

      if (!response.ok) throw new Error('生成失败');

      const { taskId } = await response.json();

      // 轮询查询状态
      const pollInterval = setInterval(async () => {
        try {
          const statusRes = await fetch(`/api/music/status/${taskId}`);
          const statusData = await statusRes.json();

          setProgress(statusData.progress);

          if (statusData.status === 'success') {
            clearInterval(pollInterval);
            setGeneratedMusic(statusData.result);
            setIsGenerating(false);
            setProgress(100);
            toast.success('音乐生成成功！');
          } else if (statusData.status === 'failed') {
            clearInterval(pollInterval);
            setIsGenerating(false);
            toast.error('音乐生成失败，请重试');
          }
        } catch (error) {
          clearInterval(pollInterval);
          setIsGenerating(false);
          toast.error('查询状态失败');
        }
      }, 2000);

    } catch (error) {
      setIsGenerating(false);
      toast.error('生成失败，请重试');
    }
  };

  // 播放/暂停
  const togglePlay = () => {
    if (!audioRef.current || !generatedMusic?.audioUrl) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  // 音频可视化
  useEffect(() => {
    if (!audioRef.current || !canvasRef.current || !isPlaying) return;

    const audioContext = new AudioContext();
    const analyser = audioContext.createAnalyser();
    const source = audioContext.createMediaElementSource(audioRef.current);
    
    source.connect(analyser);
    analyser.connect(audioContext.destination);
    analyser.fftSize = 256;

    analyserRef.current = analyser;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d')!;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      if (!isPlaying) return;

      requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      const width = canvas.width;
      const height = canvas.height;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.fillRect(0, 0, width, height);

      const barWidth = (width / bufferLength) * 2.5;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * height;

        const gradient = ctx.createLinearGradient(0, height - barHeight, 0, height);
        gradient.addColorStop(0, 'rgb(139, 92, 246)');
        gradient.addColorStop(1, 'rgb(99, 102, 241)');

        ctx.fillStyle = gradient;
        ctx.fillRect(x, height - barHeight, barWidth, barHeight);

        x += barWidth + 1;
      }
    };

    draw();

    return () => {
      audioContext.close();
    };
  }, [isPlaying, generatedMusic]);

  // 更新播放进度
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateProgress = () => {
      setCurrentTime(audio.currentTime);
      setDuration(audio.duration);
    };

    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('loadedmetadata', updateProgress);

    return () => {
      audio.removeEventListener('timeupdate', updateProgress);
      audio.removeEventListener('loadedmetadata', updateProgress);
    };
  }, [generatedMusic]);

  // 格式化时间
  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950 text-white">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        
        {/* 标题区 */}
        <div className="text-center mb-12">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 mb-4 px-4 py-2 bg-purple-500/10 rounded-full border border-purple-500/20"
          >
            <Sparkles className="w-5 h-5 text-purple-400" />
            <span className="text-purple-300 text-sm">AI驱动的音乐创作</span>
          </motion.div>
          
          <h1 className="text-5xl md:text-7xl font-bold mb-4 bg-gradient-to-r from-purple-400 via-pink-400 to-purple-400 bg-clip-text text-transparent">
            MelodyForge
          </h1>
          
          <p className="text-xl text-slate-400 max-w-2xl mx-auto">
            用文字描述你的音乐想象，AI将为你创造独一无二的旋律
          </p>
        </div>

        {/* 主要输入区 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-900/50 backdrop-blur-xl rounded-3xl p-8 border border-purple-500/20 shadow-2xl"
        >
          {/* 描述输入 */}
          <div className="mb-6">
            <label className="block text-lg font-medium mb-3 text-slate-300">
              🎵 描述你想要的音乐
            </label>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="例如：一首轻快的流行歌曲，关于夏天的海边，充满阳光和快乐..."
              className="min-h-[120px] text-lg bg-slate-800/50 border-purple-500/30 focus:border-purple-500 text-white placeholder:text-slate-500 rounded-2xl"
              disabled={isGenerating}
            />
          </div>

          {/* 风格选择 */}
          <div className="mb-6">
            <label className="block text-lg font-medium mb-3 text-slate-300">
              🎨 选择音乐风格（最多3个）
            </label>
            <div className="flex flex-wrap gap-3">
              {MUSIC_STYLES.map((style) => (
                <motion.button
                  key={style.id}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => toggleStyle(style.id)}
                  disabled={isGenerating}
                  className={`
                    px-6 py-3 rounded-2xl text-lg font-medium transition-all
                    ${selectedStyles.includes(style.id)
                      ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/50'
                      : 'bg-slate-800/50 text-slate-300 hover:bg-slate-700/50'
                    }
                    disabled:opacity-50 disabled:cursor-not-allowed
                  `}
                >
                  {style.emoji} {style.name}
                </motion.button>
              ))}
            </div>
          </div>

          {/* 高级选项 */}
          <div className="mb-6">
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-2 text-slate-400 hover:text-slate-300 transition-colors"
              disabled={isGenerating}
            >
              <Settings className="w-5 h-5" />
              <span>高级选项</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {showAdvanced && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mt-4 space-y-4 overflow-hidden"
                >
                  {/* AI模型选择 */}
                  <div>
                    <label className="block text-base font-medium mb-2 text-slate-300">
                      AI模型
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {AI_MODELS.map((model) => (
                        <button
                          key={model.id}
                          onClick={() => setSelectedModel(model.id)}
                          disabled={isGenerating}
                          className={`
                            relative p-4 rounded-xl border-2 transition-all
                            ${selectedModel === model.id
                              ? 'border-purple-500 bg-purple-500/10'
                              : 'border-slate-700 hover:border-slate-600'
                            }
                            disabled:opacity-50
                          `}
                        >
                          <div className="font-medium text-white">{model.name}</div>
                          <Badge variant="secondary" className="mt-2">
                            {model.badge}
                          </Badge>
                          {model.recommended && (
                            <div className="absolute -top-2 -right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                              推荐
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 纯乐器开关 */}
                  <div className="flex items-center justify-between p-4 bg-slate-800/30 rounded-xl">
                    <div>
                      <Label htmlFor="instrumental" className="text-base font-medium text-slate-300">
                        🎹 纯乐器模式
                      </Label>
                      <p className="text-sm text-slate-500 mt-1">不生成人声演唱</p>
                    </div>
                    <Switch
                      id="instrumental"
                      checked={isInstrumental}
                      onCheckedChange={setIsInstrumental}
                      disabled={isGenerating}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 生成按钮 */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
            className="w-full py-5 rounded-2xl text-xl font-bold bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 disabled:from-slate-700 disabled:to-slate-700 disabled:cursor-not-allowed transition-all shadow-lg shadow-purple-500/50 disabled:shadow-none"
          >
            {isGenerating ? (
              <span className="flex items-center justify-center gap-3">
                <Loader2 className="w-6 h-6 animate-spin" />
                生成中... {progress}%
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <Sparkles className="w-6 h-6" />
                开始创作
              </span>
            )}
          </motion.button>

          {/* 进度条 */}
          {isGenerating && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-4"
            >
              <Progress value={progress} className="h-2" />
            </motion.div>
          )}
        </motion.div>

        {/* 生成的音乐播放器 */}
        <AnimatePresence>
          {generatedMusic && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mt-8 bg-slate-900/50 backdrop-blur-xl rounded-3xl p-8 border border-purple-500/20 shadow-2xl"
            >
              <h2 className="text-2xl font-bold mb-6 text-center">🎉 你的音乐已生成</h2>
              
              {/* 波形可视化 */}
              <div className="mb-6 relative rounded-2xl overflow-hidden bg-slate-800/50 p-4">
                <canvas
                  ref={canvasRef}
                  width={800}
                  height={200}
                  className="w-full h-48 rounded-xl"
                />
              </div>

              {/* 播放器控制 */}
              <div className="space-y-4">
                {/* 进度条 */}
                <div className="flex items-center gap-4">
                  <span className="text-sm text-slate-400 w-12">{formatTime(currentTime)}</span>
                  <div 
                    className="flex-1 h-2 bg-slate-700 rounded-full cursor-pointer"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = e.clientX - rect.left;
                      const percentage = x / rect.width;
                      if (audioRef.current) {
                        audioRef.current.currentTime = percentage * duration;
                      }
                    }}
                  >
                    <div 
                      className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full relative"
                      style={{ width: `${(currentTime / duration) * 100}%` }}
                    >
                      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-lg" />
                    </div>
                  </div>
                  <span className="text-sm text-slate-400 w-12">{formatTime(duration)}</span>
                </div>

                {/* 控制按钮 */}
                <div className="flex items-center justify-center gap-6">
                  <button className="text-slate-400 hover:text-white transition-colors">
                    <SkipBack className="w-8 h-8" />
                  </button>
                  
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={togglePlay}
                    className="w-16 h-16 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/50"
                  >
                    {isPlaying ? (
                      <Pause className="w-8 h-8" />
                    ) : (
                      <Play className="w-8 h-8 ml-1" />
                    )}
                  </motion.button>
                  
                  <button className="text-slate-400 hover:text-white transition-colors">
                    <SkipForward className="w-8 h-8" />
                  </button>
                </div>

                {/* 音量和其他控制 */}
                <div className="flex items-center justify-between pt-4">
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => setIsMuted(!isMuted)}
                      className="text-slate-400 hover:text-white transition-colors"
                    >
                      {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
                    </button>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={isMuted ? 0 : volume}
                      onChange={(e) => {
                        const newVolume = parseFloat(e.target.value);
                        setVolume(newVolume);
                        if (audioRef.current) {
                          audioRef.current.volume = newVolume;
                        }
                        setIsMuted(newVolume === 0);
                      }}
                      className="w-24 h-1 bg-slate-700 rounded-full appearance-none cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <button className="p-2 text-slate-400 hover:text-white transition-colors">
                      <Repeat className="w-5 h-5" />
                    </button>
                    <button className="p-2 text-slate-400 hover:text-white transition-colors">
                      <Heart className="w-5 h-5" />
                    </button>
                    <button className="p-2 text-slate-400 hover:text-white transition-colors">
                      <Share2 className="w-5 h-5" />
                    </button>
                    <button className="p-2 text-slate-400 hover:text-white transition-colors">
                      <Download className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* 隐藏的音频元素 */}
              <audio
                ref={audioRef}
                src={generatedMusic.audioUrl}
                onEnded={() => setIsPlaying(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* 使用提示 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-12 text-center text-slate-500 text-sm"
        >
          <p>💡 提示：越详细的描述，生成的音乐越符合你的想象</p>
          <p className="mt-2">支持中英文描述 | 每次生成消耗10积分</p>
        </motion.div>
      </div>
    </div>
  );
}
