import { envConfigs } from '@/config';
import { AIMediaType } from '@/extensions/ai';
import { SunoProvider } from '@/extensions/ai/suno-provider';
import { getUuid } from '@/shared/lib/hash';
import { respData, respErr } from '@/shared/lib/resp';
import { createAITask, NewAITask } from '@/shared/models/ai_task';
import { getRemainingCredits } from '@/shared/models/credit';
import { getUserInfo } from '@/shared/models/user';

/**
 * POST /api/music/generate
 * Generate music using AI
 */
export async function POST(request: Request) {
  try {
    const { model, prompt, styles, options } = await request.json();

    // Validate parameters
    if (!model) {
      throw new Error('Model is required');
    }

    if (!prompt && !options?.customMode) {
      throw new Error('Prompt is required for non-custom mode');
    }

    if (options?.customMode) {
      if (!options.title || !options.style) {
        throw new Error('Title and style are required for custom mode');
      }
      if (!options.instrumental && !options.lyrics) {
        throw new Error('Lyrics are required for non-instrumental custom mode');
      }
    }

    // Get current user
    const user = await getUserInfo();
    if (!user) {
      throw new Error('Authentication required. Please sign in.');
    }

    // Check credits
    const costCredits = 10;
    const remainingCredits = await getRemainingCredits(user.id);
    if (remainingCredits < costCredits) {
      throw new Error('Insufficient credits');
    }

    // Determine provider based on model
    let provider = 'suno';
    let apiKey = envConfigs.suno_api_key;
    
    if (model.includes('udio')) {
      provider = 'udio';
      apiKey = envConfigs.udio_api_key;
    } else if (model.includes('stability')) {
      provider = 'stability';
      apiKey = envConfigs.stability_api_key;
    }

    if (!apiKey) {
      throw new Error(`API key not configured for provider: ${provider}`);
    }

    // Create provider instance
    const sunoProvider = new SunoProvider({
      apiKey,
      customStorage: true,
    });

    // Build callback URL
    const callbackUrl = `${envConfigs.app_url}/api/ai/notify/${provider}`;

    // Build generation params
    const params = {
      mediaType: AIMediaType.MUSIC,
      model,
      prompt,
      styles,
      callbackUrl,
      options,
    };

    // Generate music
    const result = await sunoProvider.generate({ params });
    if (!result?.taskId) {
      throw new Error(`Failed to generate music with ${provider}`);
    }

    // Create AI task record
    const newAITask: NewAITask = {
      id: getUuid(),
      userId: user.id,
      mediaType: AIMediaType.MUSIC,
      provider,
      model,
      prompt: prompt || '',
      scene: 'text-to-music',
      options: options ? JSON.stringify(options) : null,
      status: result.taskStatus,
      costCredits,
      taskId: result.taskId,
      taskInfo: result.taskInfo ? JSON.stringify(result.taskInfo) : null,
      taskResult: result.taskResult ? JSON.stringify(result.taskResult) : null,
    };

    await createAITask(newAITask);

    return respData({
      taskId: newAITask.id,
      providerTaskId: result.taskId,
      status: result.taskStatus,
    });
  } catch (e: any) {
    console.error('Music generation failed:', e);
    return respErr(e.message);
  }
}
