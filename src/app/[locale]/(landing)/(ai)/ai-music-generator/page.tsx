import { setRequestLocale } from 'next-intl/server';
import { getMetadata } from '@/shared/lib/seo';
import { SimpleMusicGenerator } from '@/shared/blocks/generator/simple-music-generator';

export const revalidate = 3600;

export const generateMetadata = getMetadata({
  metadataKey: 'ai.music.metadata',
  canonicalUrl: '/ai-music-generator',
});

export default async function AiMusicGeneratorPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 py-20">
      <SimpleMusicGenerator />
    </div>
  );
}
