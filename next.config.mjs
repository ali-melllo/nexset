// The old global schedule and court pages are now per game, under /games.
export default {
  reactStrictMode: false,
  eslint: { ignoreDuringBuilds: true }, // run "npm run lint" to see lint findings
  async redirects() {
    return [
      { source: "/schedule", destination: "/games", permanent: false },
      { source: "/court", destination: "/games", permanent: false },
    ];
  },
};
