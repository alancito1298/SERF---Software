import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SERF Panel',
    short_name: 'SERF',
    description: 'Panel de pedidos y gestión para tu local',
    start_url: '/panel/orders',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
  };
}
