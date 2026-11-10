/**
 * Single source of truth for portfolio content.
 * Images live in /public/images (placeholders until Joel adds his own photos).
 */

export const site = {
  name: 'Joel Godinez',
  role: 'Creative Web Developer',
  location: 'Bern, Switzerland',
  coords: '(46.9480° N, 7.4474° E)',
  email: 'hello@joelz.ch',
  status: 'Available for freelance',
  socials: [
    { label: 'GitHub', href: 'https://github.com/' },
    { label: 'Instagram', href: 'https://instagram.com/' },
    { label: 'LinkedIn', href: 'https://linkedin.com/' },
  ],
}

export const projects = [
  {
    id: '01',
    title: 'Gym Tracker',
    kind: 'Web App',
    year: '2025',
    stack: ['React', 'Node', 'PostgreSQL'],
    summary:
      'A training log built for the gym floor: one-thumb input, progressive overload charts and zero friction between sets.',
    coords: '(46.9480° N, 7.4474° E)',
    image: '/images/project-01.jpg',
    accent: 'orange',
  },
  {
    id: '02',
    title: 'Anime Hub',
    kind: 'Streaming App',
    year: '2025',
    stack: ['React', 'TypeScript', 'REST API'],
    summary:
      'A fast, distraction-free place to discover and watch anime. Built, used daily, and refined release after release.',
    coords: '(47.3769° N, 8.5417° E)',
    image: '/images/project-02.jpg',
    accent: 'cobalt',
  },
  {
    id: '03',
    title: 'Landing Pages',
    kind: 'Freelance',
    year: '2026',
    stack: ['Motion', 'GSAP', 'Design'],
    summary:
      'Small brands, sharp first impressions. Landing pages and motion pieces designed and built end to end.',
    coords: '(46.0207° N, 7.7491° E)',
    image: '/images/project-03.jpg',
    accent: 'orange',
  },
]
