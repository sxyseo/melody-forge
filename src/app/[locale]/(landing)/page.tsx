import { setRequestLocale } from 'next-intl/server';
import { MusicGeneratorV2 } from '@/shared/blocks/generator/music-generator-v2';
import { getMetadata } from '@/shared/lib/seo';

export const revalidate = 3600;

export const generateMetadata = getMetadata({
  metadataKey: 'ai.music.metadata',
  canonicalUrl: '/',
});

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <MusicGeneratorV2 />;
}
