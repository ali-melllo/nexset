// The old global schedule and court pages are now per game, under /games.
export default {
  async redirects() {
    return [
      { source: "/schedule", destination: "/games", permanent: false },
      { source: "/court", destination: "/games", permanent: false },
    ];
  },
};
