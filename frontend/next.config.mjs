/** @type {import('next').NextConfig} */
const nextConfig = {
  // TypeScript errors will fail the build in CI — remove this block when type errors are fixed
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: '/',
        destination: '/tenders',
        permanent: true,
      },
    ]
  },
}

export default nextConfig
