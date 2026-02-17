
import React from 'react';
import { ArtisticStyle, AspectRatio } from './types';

export const ARTISTIC_STYLES: { label: string; value: ArtisticStyle }[] = [
  { label: 'Photorealistic', value: 'photorealistic' },
  { label: 'Anime & Manga', value: 'anime' },
  { label: 'Cinematic Masterpiece', value: 'cinematic' },
  { label: 'Surrealist Dreams', value: 'surreal' },
  { label: 'Ethereal Watercolor', value: 'watercolor' },
  { label: 'Moebius Sci-Fi', value: 'Moebius' },
  { label: 'Hyper-Realistic', value: 'hyper-realistic' },
  { label: 'Neon Cyberpunk', value: 'cyberpunk' },
  { label: 'Clean Minimalist', value: 'minimalist' },
  { label: 'Detailed 3D Render', value: '3d-render' },
];

export const ASPECT_RATIOS: { label: string; value: AspectRatio }[] = [
  { label: '1:1 Square', value: '1:1' },
  { label: '3:4 Portrait', value: '3:4' },
  { label: '4:3 Landscape', value: '4:3' },
  { label: '9:16 Vertical', value: '9:16' },
  { label: '16:9 Widescreen', value: '16:9' },
];
