export interface CampaignTemplate {
  id: string;
  name: string;
  description: string;
  requirements: string;
  defaultBudget: number;
  icon: string;
  platform: 'TikTok' | 'Instagram' | 'YouTube' | 'Blog' | 'Other';
  deliverables: string[];
  estimatedTurnaround: string;
  category: 'Awareness' | 'Conversion' | 'Engagement';
}

export const CAMPAIGN_TEMPLATES: CampaignTemplate[] = [
  {
    id: 'ugc-video',
    name: 'UGC Video Review',
    description: 'A high-quality 15-30 second vertical video reviewing your product or service in an authentic way.',
    requirements: 'Vertical format (9:16), 1080p, natural lighting, clear audio, mention 3 key benefits.',
    defaultBudget: 150,
    icon: 'Video',
    platform: 'TikTok',
    deliverables: ['1x Vertical Video (9:16)', 'Raw footage (optional)'],
    estimatedTurnaround: '5-7 days',
    category: 'Conversion'
  },
  {
    id: 'instagram-post',
    name: 'Instagram Photo Post',
    description: 'A high-quality photo featuring your product with a compelling caption and relevant hashtags.',
    requirements: 'High resolution, aesthetic background, tag the brand, include 5-10 relevant hashtags.',
    defaultBudget: 75,
    icon: 'Image',
    platform: 'Instagram',
    deliverables: ['1x High-res Photo', '1x Caption set'],
    estimatedTurnaround: '3-5 days',
    category: 'Awareness'
  },
  {
    id: 'tiktok-challenge',
    name: 'TikTok Trend/Challenge',
    description: 'Participate in a trending TikTok challenge or sound while featuring your brand.',
    requirements: 'Use trending audio, creative execution, clear brand visibility, 15-60 seconds.',
    defaultBudget: 200,
    icon: 'Music',
    platform: 'TikTok',
    deliverables: ['1x TikTok Video', 'Engagement with comments'],
    estimatedTurnaround: '4-6 days',
    category: 'Engagement'
  },
  {
    id: 'blog-feature',
    name: 'Blog/Article Feature',
    description: 'A detailed blog post or article reviewing your business or a specific product.',
    requirements: 'Minimum 500 words, 3+ high-quality images, SEO optimized, link to website.',
    defaultBudget: 300,
    icon: 'FileText',
    platform: 'Blog',
    deliverables: ['1x Blog Post (500+ words)', '3x High-res Images'],
    estimatedTurnaround: '10-14 days',
    category: 'Awareness'
  },
  {
    id: 'youtube-shoutout',
    name: 'YouTube Shoutout',
    description: 'A 30-60 second integrated shoutout in a relevant YouTube video.',
    requirements: 'Natural integration, clear CTA, link in description, pinned comment.',
    defaultBudget: 450,
    icon: 'Youtube',
    platform: 'YouTube',
    deliverables: ['1x Integrated Shoutout', 'Link in Description'],
    estimatedTurnaround: '14-21 days',
    category: 'Conversion'
  },
  {
    id: 'instagram-reels',
    name: 'Instagram Reels Demo',
    description: 'A fast-paced, engaging product demonstration using Instagram Reels features.',
    requirements: 'Use trending audio, text overlays, 15-30 seconds, clear CTA.',
    defaultBudget: 180,
    icon: 'Film',
    platform: 'Instagram',
    deliverables: ['1x Instagram Reel', 'Story share'],
    estimatedTurnaround: '5-7 days',
    category: 'Engagement'
  }
];
