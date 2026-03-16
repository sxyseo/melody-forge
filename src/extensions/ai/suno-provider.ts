import { nanoid } from 'nanoid';

import { getUuid } from '@/shared/lib/hash';

import { saveFiles } from '.';
import {
  AIConfigs,
  AIFile,
  AIGenerateParams,
  AIMediaType,
  AIProvider,
  AISong,
  AITaskResult,
  AITaskStatus,
} from './types';

/**
 * Suno API configs
 * @docs https://docs.suno.ai/
 */
export interface SunoConfigs extends AIConfigs {
  apiKey: string;
  baseUrl?: string;
  customStorage?: boolean;
}

/**
 * Suno API response types
 */
interface SunoGenerateResponse {
  taskId: string;
  status: string;
}

interface SunoTaskResponse {
  taskId: string;
  status: 'pending' | 'processing' | 'success' | 'failed';
  progress?: number;
  songs?: SunoSong[];
  error?: string;
}

interface SunoSong {
  id: string;
  title: string;
  audioUrl?: string;
  imageUrl?: string;
  duration: number;
  artist: string;
  style: string;
  prompt: string;
  tags?: string;
  createTime: number;
}

/**
 * Suno provider for music generation
 * @docs https://docs.suno.ai/
 */
export class SunoProvider implements AIProvider {
  readonly name = 'suno';
  configs: SunoConfigs;

  private baseUrl: string;

  constructor(configs: SunoConfigs) {
    this.configs = configs;
    this.baseUrl = configs.baseUrl || 'https://api.suno.ai/v1';
  }

  /**
   * Generate music
   */
  async generate({ params }: { params: AIGenerateParams }): Promise<AITaskResult> {
    const apiUrl = `${this.baseUrl}/generate`;
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.configs.apiKey}`,
    };

    // Determine model version
    const model = params.model || 'suno-v5';
    let modelVersion = 'v5';
    
    if (model.includes('v4.5')) {
      modelVersion = 'v4.5';
    } else if (model.includes('v4')) {
      modelVersion = 'v4';
    } else if (model.includes('v3.5')) {
      modelVersion = 'v3.5';
    }

    // Build request payload
    const payload: any = {
      model: modelVersion,
      prompt: params.prompt || '',
      callbackUrl: params.callbackUrl,
    };

    // Handle custom mode
    if (params.options?.customMode) {
      payload.customMode = true;
      payload.title = params.options.title || '';
      payload.style = params.options.style || '';
      payload.instrumental = params.options.instrumental || false;
      
      if (!params.options.instrumental && params.options.lyrics) {
        payload.lyrics = params.options.lyrics;
      }
    } else {
      payload.customMode = false;
      payload.instrumental = params.options?.instrumental || false;
    }

    // Add style tags if provided in options
    if (params.options?.styles && Array.isArray(params.options.styles)) {
      payload.tags = params.options.styles.join(', ');
    }

    try {
      const resp = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!resp.ok) {
        const errorText = await resp.text();
        throw new Error(`Suno API error (${resp.status}): ${errorText}`);
      }

      const data: SunoGenerateResponse = await resp.json();

      if (!data.taskId) {
        throw new Error('No task ID returned from Suno API');
      }

      return {
        taskStatus: AITaskStatus.PENDING,
        taskId: data.taskId,
        taskInfo: {},
        taskResult: data,
      };
    } catch (error: any) {
      console.error('Suno generate error:', error);
      throw new Error(`Failed to generate music: ${error.message}`);
    }
  }

  /**
   * Query task status
   */
  async query({
    taskId,
    mediaType,
  }: {
    taskId: string;
    mediaType?: AIMediaType;
  }): Promise<AITaskResult> {
    const apiUrl = `${this.baseUrl}/task/${taskId}`;
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.configs.apiKey}`,
    };

    try {
      const resp = await fetch(apiUrl, {
        method: 'GET',
        headers,
      });

      if (!resp.ok) {
        const errorText = await resp.text();
        throw new Error(`Suno API error (${resp.status}): ${errorText}`);
      }

      const data: SunoTaskResponse = await resp.json();

      // Map songs to AISong format
      const songs: AISong[] | undefined = data.songs?.map((song) => ({
        id: song.id,
        createTime: new Date(song.createTime),
        audioUrl: song.audioUrl || '',
        imageUrl: song.imageUrl || '',
        duration: song.duration,
        prompt: song.prompt,
        title: song.title,
        tags: song.tags || '',
        style: song.style,
        artist: song.artist,
      }));

      const taskStatus = this.mapStatus(data.status);

      // Save files if custom storage is enabled
      if (
        taskStatus === AITaskStatus.SUCCESS &&
        songs &&
        songs.length > 0 &&
        this.configs.customStorage
      ) {
        const filesToSave: AIFile[] = [];

        songs.forEach((song, index) => {
          if (song.audioUrl) {
            filesToSave.push({
              url: song.audioUrl,
              contentType: 'audio/mpeg',
              key: `suno/audio/${getUuid()}.mp3`,
              index,
              type: 'audio',
            });
          }
          if (song.imageUrl) {
            filesToSave.push({
              url: song.imageUrl,
              contentType: 'image/png',
              key: `suno/image/${getUuid()}.png`,
              index,
              type: 'image',
            });
          }
        });

        if (filesToSave.length > 0) {
          const uploadedFiles = await saveFiles(filesToSave);
          if (uploadedFiles) {
            uploadedFiles.forEach((file: AIFile) => {
              if (file && file.url && songs && file.index !== undefined) {
                const song = songs[file.index];
                if (song) {
                  if (file.type === 'audio') {
                    song.audioUrl = file.url;
                  } else if (file.type === 'image') {
                    song.imageUrl = file.url;
                  }
                }
              }
            });
          }
        }
      }

      return {
        taskId,
        taskStatus,
        taskInfo: {
          songs,
          status: data.status,
          errorMessage: data.error,
        },
        taskResult: data,
      };
    } catch (error: any) {
      console.error('Suno query error:', error);
      throw new Error(`Failed to query task: ${error.message}`);
    }
  }

  /**
   * Map Suno status to AITaskStatus
   */
  private mapStatus(status: string): AITaskStatus {
    switch (status) {
      case 'pending':
        return AITaskStatus.PENDING;
      case 'processing':
        return AITaskStatus.PROCESSING;
      case 'success':
        return AITaskStatus.SUCCESS;
      case 'failed':
        return AITaskStatus.FAILED;
      default:
        throw new Error(`Unknown status: ${status}`);
    }
  }
}
