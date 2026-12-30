import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    // Keep external CDN covers unoptimized in MVP to avoid Vercel optimization quotas
    unoptimized: true,
  },
};

export default nextConfig;
