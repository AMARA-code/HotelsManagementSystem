import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    dangerouslyAllowSVG: true,
  },
  async redirects() {
    return [{ source: '/hotels', destination: '/', permanent: false }]
  },
}

export default nextConfig
