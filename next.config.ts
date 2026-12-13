import type { NextConfig } from 'next';

const devOrigins = [
  '**.run.app',
  '*.run.app',
  '**.googleusercontent.com',
  'aistudio.google.com',
  '**.aistudio.google.com',
  '**.google.com',
  'localhost',
  '127.0.0.1',
];

if (process.env.APP_URL) {
  try {
    const appHost = new URL(process.env.APP_URL).hostname;
    if (appHost && !devOrigins.includes(appHost)) {
      devOrigins.push(appHost);
    }
  } catch {
    // Ignore invalid APP_URL values
  }
}

const nextConfig: NextConfig = {
  allowedDevOrigins: devOrigins,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
