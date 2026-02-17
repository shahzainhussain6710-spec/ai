
export type ArtisticStyle = 
  | 'photorealistic'
  | 'anime'
  | 'cinematic'
  | 'surreal'
  | 'watercolor'
  | 'Moebius'
  | 'hyper-realistic'
  | 'cyberpunk'
  | 'minimalist'
  | '3d-render';

export type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';

export interface GenerationRequest {
  prompt: string;
  style: ArtisticStyle;
  aspectRatio: AspectRatio;
  sourceImage?: {
    data: string; // Base64
    mimeType: string;
  };
}

export interface GeneratedImage {
  url: string;
  prompt: string;
  timestamp: number;
}

export interface User {
  email: string;
  history: GeneratedImage[];
}
