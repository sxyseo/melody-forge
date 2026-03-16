import { setRequestLocale } from 'next-intl/server';
import { getThemePage } from '@/core/theme';
import { MusicGenerator } from '@/shared/blocks/generator';
import { getMetadata } from '@/shared/lib/seo';
import { DynamicPage } from '@/shared/types/blocks/landing';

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

  const page: DynamicPage = {
    sections: {
      hero: {
        title: 'AI 音乐生成器',
        description: '使用 AI 模型生成专业音乐，支持多种风格和模型。',
        background_image: {
          src: '/imgs/bg/music-studio.jpg',
          alt: 'music background',
        },
      },
      generator: {
        component: <MusicGenerator srOnlyTitle="音乐生成器" />,
      },
    },
  };

  const Page = await getThemePage('dynamic-page');
  return <Page locale={locale} page={page} />;
}
