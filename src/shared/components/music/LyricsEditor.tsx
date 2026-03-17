'use client';

import { useState } from 'react';
import { Download, Upload, Copy, Check } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Textarea } from '@/shared/components/ui/textarea';
import { toast } from 'sonner';

interface LyricsEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function LyricsEditor({ value, onChange, placeholder }: LyricsEditorProps) {
  const [copied, setCopied] = useState(false);

  const handleExport = () => {
    const blob = new Blob([value], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lyrics.txt';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Lyrics exported!');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        onChange(text);
        toast.success('Lyrics imported!');
      };
      reader.readAsText(file);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    toast.success('Copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const wordCount = value.trim().split(/\s+/).filter(Boolean).length;
  const lineCount = value.split('\n').filter(Boolean).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleCopy}
            disabled={!value}
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handleExport}
            disabled={!value}
          >
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          <label>
            <Button
              size="sm"
              variant="outline"
              asChild
            >
              <span>
                <Upload className="w-4 h-4 mr-2" />
                Import
              </span>
            </Button>
            <input
              type="file"
              accept=".txt"
              onChange={handleImport}
              className="hidden"
            />
          </label>
        </div>
        <div className="text-sm text-gray-500">
          {lineCount} lines • {wordCount} words
        </div>
      </div>
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-h-[200px] font-mono text-sm"
      />
    </div>
  );
}
