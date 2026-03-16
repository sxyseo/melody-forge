import { setRequestLocale } from 'next-intl/server';

import { MusicGenerator } from '@/shared/blocks/generator/music-generator';
import { getMetadata } from '@/shared/lib/seo';

export const revalidate = 3600;

export const generateMetadata = getMetadata({
  metadataKey: 'ai.music.metadata',
  canonicalUrl: '/create',
});

export default async function CreateMusicPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Create AI Music
          </h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto">
            Transform your ideas into professional music using AI. 
            Choose from multiple AI models and create unique tracks in minutes.
          </p>
        </div>

        {/* Music Generator Component */}
        <MusicGenerator />
      </div>
    </div>
  );
}
