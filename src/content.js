/**
 * Single source of truth for portfolio content.
 * Images live in /public/images.
 */

export const site = {
  name: 'Joel Godinez',
  brandName: 'joelz.ch',
  role: 'Full Stack Developer',
  location: 'Bern, Switzerland',
  coords: '(46.5900° N, 7.4600° E)',
  email: 'godinezjoel@icloud.com',
  // Shown once, next to the Contact button.
  status: 'Open to projects',
  socials: [
    { label: 'GitHub', href: 'https://github.com/godinezjoel' },
    { label: 'Instagram', href: 'https://www.instagram.com/joel_gxd/' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/feed/' },
  ],
  /**
   * Paper-cutout portrait for About (WaterPortrait).
   * Both files share the same size and paper shape so the faces line up.
   */
  aboutPortrait: {
    gearImage: '/images/portrait-gear.webp?v=3',
    faceImage: '/images/portrait-face.webp?v=3',
    alt: 'Paper cutout of Joel in a helmet, goggles and face mask. Underneath, the same cutout of him in just a beanie with the goggles pushed up.',
  },
}

export const projects = [
  {
    id: '01',
    title: 'Gym Tracker',
    kind: 'Web App',
    year: '2026',
    stack: ['Next.js', 'TypeScript', 'Supabase'],
    summary:
      'My own training log, made for the gym floor. Log a set with one thumb, see your lifts climb, get back to training.',
    details:
      'The big fitness apps felt cluttered, so I built the tracker I actually wanted. It installs on your phone like a native app, saves every set to your account and shows how each exercise progresses over time. It’s finished, and I use it every session.',
    highlights: [
      'Installs on your phone as a web app, with push notifications',
      'Progress charts for every exercise',
      'Accounts and synced training data through Supabase',
    ],
    liveUrl: 'https://gymapp-akazukis.vercel.app',
    repoUrl: 'https://github.com/godinezjoel/gymapp',
    coords: '(46.6249° N, 8.0310° E)',
    image: '/images/project-01.jpg',
    accent: 'orange',
  },
  {
    id: '02',
    title: 'Life-OS Dashboard',
    kind: 'Productivity App',
    year: '2026',
    stack: ['React', 'Tailwind', 'Supabase'],
    summary:
      'A to-do list with a pet to keep alive. Finish tasks, earn XP and coins, and spend them on new looks.',
    details:
      'I wanted a to-do app that makes you want to come back. Every finished task earns XP and coins and feeds a virtual pet that slowly loses health if you slack off. Once a week, a short journal asks a few questions and tracks your mood.',
    highlights: [
      'Levels, coins and a shop for new pet sprites and themes',
      'Weekly journal with a mood rating and history',
      'Login and private data with Supabase row-level security',
    ],
    repoUrl: 'https://github.com/godinezjoel/Dashboard',
    coords: '(46.9481° N, 7.4474° E)',
    image: '/images/project-02.jpg',
    accent: 'cobalt',
  },
  {
    id: '03',
    title: 'Bazario',
    kind: 'Web Shop',
    year: '2025',
    stack: ['HTML', 'CSS', 'JavaScript'],
    summary:
      'A complete online shop in plain HTML, CSS and JavaScript, no frameworks. Built with friends during our apprenticeship.',
    details:
      'A team project from our apprenticeship. We built a working web shop from scratch without any frameworks, so everything from the layout to the shop logic is our own plain JavaScript.',
    liveUrl: 'https://bazario.oulei.ch/',
    coords: '(46.8730° N, 7.5610° E)',
    // full screenshot, header included: the frame takes the image's own shape and never crops it
    image: '/images/project-03.png',
    ratio: '1024 / 465',
    fit: 'contain',
    accent: 'orange',
  },
]
