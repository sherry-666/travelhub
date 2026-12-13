import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Pages are generated from the site's MongoDB (MONGODB_URI) at build time and revalidated hourly.
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
