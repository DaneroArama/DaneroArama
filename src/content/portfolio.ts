export interface ServiceItem {
  id: string;
  index: string;
  discipline: string;
  title: string;
  description: string;
  focus: string;
}

export interface ExperienceItem {
  id: string;
  period: string;
  role: string;
  company: string;
  mode: string;
  summary: string;
}

export interface ProjectItem {
  id: string;
  index: string;
  roman: string;
  title: string;
  company: string;
  roleTitle: string;
  sigilKind: 'vanguard' | 'artisan' | 'architect';
  year: string;
  category: string;
  summary: string;
  lore: string;
  details: string;
  highlights: string[];
  stack: string[];
  image: string;
  imageAlt: string;
  liveUrl?: string;
  isPlaceholder?: boolean;
}

export interface SocialLink {
  id: string;
  label: string;
  href: string;
}

/**
 * Single editable content source synced from https://danero-arama.vercel.app/.
 * All 9 shipped projects, services, experience, education, and contact links
 * reflect Danero's current live portfolio.
 */
export const CONTENT = {
  brand: 'Danero Arama',
  location: 'Yangon, Myanmar',
  email: 'aungphonemyat2323@gmail.com',
  role: 'Frontend Developer & Full-Stack Capable',
  heroEyebrow: 'Yangon, Myanmar · Frontend Developer',
  heroHeadline: 'Danero Arama',
  heroSubline:
    'Frontend developer & full-stack capable — crafting pixel-perfect web applications with React, Next.js, TypeScript, and Tailwind CSS.',
  coreStack: [
    'React',
    'Next.js',
    'Astro',
    'Vite',
    'TypeScript',
    'Tailwind CSS',
    'Three.js',
    'GSAP',
  ],
  backendStack: ['REST API', 'GraphQL', 'Convex DB', 'Supabase', 'Git', 'Figma'],
  quote: '"The goal is not to be better than the other man, but yourself."',
  stats: [
    { value: '1+', label: 'Years Experience' },
    { value: '9', label: 'Projects Shipped' },
    { value: '3', label: 'Roles Active' },
    { value: '3', label: 'Languages' },
  ],
  servicesFootnote: 'Performance Optimization · Cross-Browser Compatibility · SEO',
  services: [
    {
      id: 'frontend-development',
      index: '01',
      discipline: 'Frontend',
      title: 'Frontend Development',
      description:
        'Building responsive and performant web applications using modern frameworks and technologies.',
      focus: 'React · Next.js · TypeScript · Tailwind CSS',
    },
    {
      id: 'ui-ux-implementation',
      index: '02',
      discipline: 'Precision',
      title: 'UI/UX Implementation',
      description:
        'Converting designs into pixel-perfect, production-ready code with focus on usability and aesthetics.',
      focus: 'Figma to Code · Responsive Design · Design Systems',
    },
    {
      id: 'api-integration',
      index: '03',
      discipline: 'Systems',
      title: 'API Integration',
      description:
        'Seamless integration of RESTful APIs and GraphQL services for dynamic, data-driven applications.',
      focus: 'REST API · GraphQL · Real-time Data',
    },
  ] as ServiceItem[],
  experience: [
    {
      id: 'myjobs',
      period: 'Ongoing',
      role: 'Front End Developer',
      company: 'MyJobs.com.mm',
      mode: 'Full-Time',
      summary:
        'Building and optimizing Myanmar’s recruitment platform with React, TypeScript, Next.js, Tailwind CSS, and RESTful APIs.',
    },
    {
      id: 'ezyproduct',
      period: '08/2025 – 07/2026',
      role: 'Front End Developer',
      company: 'EzyProduct',
      mode: 'Project Based',
      summary:
        'Engineered the Admin Dashboard and Merchant Web App from Figma using reusable UI components, REST APIs, and GraphQL.',
    },
    {
      id: 'uxmm-volunteer',
      period: '02/2025 – 10/2026',
      role: 'Development Specialist',
      company: 'UXMM',
      mode: 'Volunteer',
      summary:
        'Shipped multiple community web platforms, educational sites, and interactive event apps alongside UI/UX designers.',
    },
  ] as ExperienceItem[],
  education: {
    school: 'Dagon University',
    degree: 'Computer Science · Dagon, Yangon',
    expected: 'Expected 08/2026',
  },
  languages: [
    { name: 'Myanmar', level: 'Native' },
    { name: 'English', level: 'Professional Working Proficiency' },
    { name: 'Japanese', level: 'JLPT N4' },
  ],
  projects: [
    {
      id: 'myjobs-myanmar',
      index: '01',
      roman: 'I',
      title: 'MyJobs Myanmar',
      company: 'MyJobs.com.mm',
      roleTitle: 'Front-End Developer',
      sigilKind: 'vanguard',
      year: 'Ongoing',
      category: 'MyJobs.com.mm · Recruitment Platform',
      summary:
        'Job search and recruitment platform connecting job seekers with employers across Myanmar.',
      lore: 'The Best Place to Find your Dream Job.',
      details:
        'Job search and recruitment platform connecting job seekers with employers across Myanmar. Built with modern web technologies for optimal performance, responsiveness, and cross-browser consistency.',
      highlights: [
        'Developed and maintained responsive modules in React, Next.js, TypeScript, and Tailwind CSS',
        'Managed state cleanly with Redux across search, filtering, and account workflows',
        'Integrated RESTful APIs for dynamic, data-driven recruitment experiences',
      ],
      stack: ['React', 'Redux', 'TypeScript', 'Next.js', 'Tailwind CSS', 'REST API'],
      image: '/src/assets/images/projects/myjobs.webp',
      imageAlt: 'MyJobs Myanmar job search and recruitment platform homepage',
      liveUrl: 'https://myjobs.com.mm/',
      isPlaceholder: false,
    },
    {
      id: 'ezystamp',
      index: '02',
      roman: 'II',
      title: 'EzyStamp',
      company: 'EzyProduct',
      roleTitle: 'Front-End Developer',
      sigilKind: 'artisan',
      year: '2025',
      category: 'EzyProduct · Product Landing',
      summary: 'A landing page for the EzyStamp products.',
      lore: 'Easy to Start, Pro to Grow with Ezypro',
      details:
        'Public-facing landing experience crafted for EzyStamp products to transform business loyalty programs from paper to digital.',
      highlights: [
        'Built with Astro, TypeScript, and Tailwind CSS for fast static delivery',
        'Translated Figma designs directly into responsive, pixel-perfect sections',
        'Clear product positioning and mobile-friendly conversion flows',
      ],
      stack: ['Astro', 'TypeScript', 'Tailwind CSS'],
      image: '/src/assets/images/projects/ezystamp.webp',
      imageAlt: 'EzyStamp landing page showcasing EzyPro digital transformation products',
      liveUrl: 'https://ezystamp.ezypro.site/',
      isPlaceholder: false,
    },
    {
      id: 'ezystamp-merchant-admin',
      index: '03',
      roman: 'III',
      title: 'EzyStamp Admin + Client',
      company: 'EzyProduct',
      roleTitle: 'Front-End Developer',
      sigilKind: 'architect',
      year: '2025',
      category: 'EzyProduct · Merchant & Admin App',
      summary:
        'Merchant web application for business management, product listings, and customer engagement.',
      lore: 'Easy to Start, Pro to Grow with Ezypro',
      details:
        'Merchant and Admin web application for business management, product listings, and customer engagement. Integrated with GraphQL for real-time data synchronization and reusable UI components.',
      highlights: [
        'Built both the Admin Dashboard and Merchant Web Application from Figma specs',
        'Integrated GraphQL and RESTful APIs for auth, analytics, and merchant workflows',
        'Authored reusable UI components shared across both dashboards',
      ],
      stack: ['Vite', 'Next.js'],
      image: '/src/assets/images/uxmm_showcase_1798533608089.jpg',
      imageAlt: 'EzyStamp Merchant and Admin dashboard interface showcase',
      isPlaceholder: false,
    },
    {
      id: 'uxmm-platform',
      index: '04',
      roman: 'IV',
      title: 'UXMM Platform',
      company: 'UXMM',
      roleTitle: 'Development Specialist',
      sigilKind: 'architect',
      year: '2025',
      category: 'UXMM · Community Platform',
      summary:
        "Main platform for Myanmar's UX community, featuring event management, member profiles, and community resources.",
      lore: 'Home ground for Myanmar’s design and digital product community.',
      details:
        "Main platform for Myanmar's UX community, featuring event management, member profiles, and community resources powered by Next.js and Supabase.",
      highlights: [
        'Shipped responsive community pages collaborating closely with UI/UX designers',
        'Integrated Supabase for member records, events, and live updates',
        'Structured reusable components for rapid community campaign launches',
      ],
      stack: ['React', 'Next.js', 'Tailwind CSS', 'Supabase'],
      image: '/src/assets/images/projects/uxmm.webp',
      imageAlt: 'UXMM Platform hero displaying Myanmar design and digital product community',
      liveUrl: 'https://uxmm.org/',
      isPlaceholder: false,
    },
    {
      id: 'uxmm-bootcamp',
      index: '05',
      roman: 'V',
      title: 'UXMM Bootcamp',
      company: 'UXMM',
      roleTitle: 'Development Specialist',
      sigilKind: 'vanguard',
      year: '2025',
      category: 'UXMM · Event Landing Page',
      summary: 'Landing page for the UXMM Think, Sprint, Design event.',
      lore: 'Design your Future with real word experience',
      details:
        'Dedicated event landing page for the UXMM Think, Sprint, Design bootcamp, highlighting schedule, speakers, and registration.',
      highlights: [
        'Implemented clean responsive sections in React, Next.js, and Tailwind CSS',
        'Built clear visual hierarchy for event tracks and registration CTAs',
        'Optimized assets and layout stability across desktop and mobile devices',
      ],
      stack: ['React', 'Next.js', 'Tailwind CSS'],
      image: '/src/assets/images/projects/bootcamp.webp',
      imageAlt: 'UXMM Bootcamp Think Sprint Design event landing page',
      liveUrl: 'https://bootcamp.uxmm.org/',
      isPlaceholder: false,
    },
    {
      id: 'bridgex',
      index: '06',
      roman: 'VI',
      title: 'BridgeX',
      company: 'UXMM',
      roleTitle: 'Development Specialist',
      sigilKind: 'architect',
      year: '2025',
      category: 'UXMM · Networking Platform',
      summary:
        'Networking platform connecting designers and developers across Myanmar.',
      lore: 'Where vision meets action — linking MSMEs, strategy, creativity, and builders.',
      details:
        'Networking platform connecting designers and developers across Myanmar, facilitating collaboration, events, and knowledge sharing.',
      highlights: [
        'High-contrast dark interface with connected node pathways and starfield framing',
        'Responsive React and Tailwind CSS layout tailored for event discovery',
        'Collaborated directly with UX designers from concept to live deployment',
      ],
      stack: ['React', 'Tailwind CSS'],
      image: '/src/assets/images/projects/bridgex.webp',
      imageAlt: 'BridgeX networking platform dark interface connecting designers and developers',
      liveUrl: 'https://bridgex.uxmm.org/',
      isPlaceholder: false,
    },
    {
      id: 'escape-the-room',
      index: '07',
      roman: 'VII',
      title: 'Escape the Room',
      company: 'UXMM',
      roleTitle: 'Development Specialist',
      sigilKind: 'vanguard',
      year: '2025',
      category: 'UXMM · Interactive Event',
      summary:
        'Interactive event website featuring reward claiming for community engagement.',
      lore: 'Unlock your Skills, Careers, Opportunities, and Connections with UXMM.',
      details:
        "UXMM's first multi-week interactive event website featuring room progression and reward claiming backed by Supabase and animated with GSAP.",
      highlights: [
        'Choreographed playful room reveals and interactive states with GSAP',
        'Wired live item and reward claiming flows directly through Supabase',
        'Delivered responsive event navigation across rooms, rewards, and partners',
      ],
      stack: ['React', 'Next.js', 'Tailwind CSS', 'Supabase', 'GSAP'],
      image: '/src/assets/images/projects/escape-room.webp',
      imageAlt: 'Escape the Room interactive UXMM multi-week event website',
      liveUrl: 'https://hub.uxmm.org/',
      isPlaceholder: false,
    },
    {
      id: 'uxmm-hub',
      index: '08',
      roman: 'VIII',
      title: 'UXMM Hub',
      company: 'UXMM',
      roleTitle: 'Development Specialist',
      sigilKind: 'artisan',
      year: '2025',
      category: 'UXMM · Resource Hub',
      summary:
        'Central resource hub for design tools, templates, and community contributions.',
      lore: 'Learn Together, Grow Together, Your LearningJournaey Starts from here',
      details:
        'Central resource hub for design tools, templates, and community contributions. Features a searchable content library, courses, and user contributions powered by Supabase.',
      highlights: [
        'Built searchable resource browsing and course discovery UI in Next.js and React',
        'Backed content submissions and libraries with Supabase',
        'Designed reusable Tailwind CSS layout primitives for ongoing hub expansion',
      ],
      stack: ['Next.js', 'React', 'Tailwind CSS', 'Supabase'],
      image: '/src/assets/images/projects/uxmm-hub.webp',
      imageAlt: 'UXMM Hub central resource and learning library interface',
      isPlaceholder: false,
    },
    {
      id: 'aiocean',
      index: '09',
      roman: 'IX',
      title: 'AI OCEAN',
      company: 'UXMM',
      roleTitle: 'Development Specialist',
      sigilKind: 'artisan',
      year: '2026',
      category: 'UXMM · AI Hackathon Platform',
      summary:
        'Hackathon platform with team management, participant project showcases, attendance tracking, a bilingual Ocean personality test, and an interactive comic.',
      lore: 'The AI wave is here — how will you ride it?',
      details:
        'AI OCEAN is a hackathon platform for UXMM where admins manage teams, curate and showcase participant projects, track attendance, and run the bilingual English/Myanmar Ocean personality test. It also features an interactive scroll-driven comic at /comic that brings the AI Ocean story to life.',
      highlights: [
        'Built admin workflows for team management, participant project showcases, and attendance tracking',
        'Implemented the bilingual English/Myanmar Ocean personality test with archetype-based results',
        'Created the interactive scroll-driven comic at /comic with animated scenes, characters, and dialogue',
      ],
      stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Convex DB'],
      image: '/src/assets/images/projects/aiocean.png',
      imageAlt: 'AI OCEAN personality buildathon hackathon platform landing page',
      liveUrl: 'https://aiocean.uxmm.org/',
      isPlaceholder: false,
    },
  ] as ProjectItem[],
  about: {
    heading: 'The Maker Behind the Deck',
    bio: 'Front-End Developer with 1+ year of professional experience building responsive web applications using React, Next.js, TypeScript, and Tailwind CSS. Experienced in integrating RESTful APIs and GraphQL, creating reusable UI components, and collaborating with cross-functional teams to deliver scalable, user-focused applications.',
    image: '/src/assets/images/danero_studio_desk_1798533609049.jpg',
    imageAlt: 'Desk with laptop, brass pen, and linen sketchbook overlooking a sunlit garden',
  },
  contact: {
    heading: 'Summon me',
    lead: "Have a project in mind? Let's talk.",
    nameLabel: 'Your Name',
    namePlaceholder: 'NAME',
    emailLabel: 'Email Address',
    emailPlaceholder: 'EMAIL',
    messageLabel: 'Tell me about your project',
    messagePlaceholder: 'YOUR MESSAGE',
    submitLabel: 'Dispatch Message',
    successMessage:
      'Received locally. Email aungphonemyat2323@gmail.com or connect on LinkedIn for an immediate reply.',
  },
  socials: [
    {
      id: 'github',
      label: 'GitHub',
      href: 'https://github.com/DaneroArama',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/aung-phone-myat-dev2323/',
    },
    {
      id: 'email',
      label: 'Email',
      href: 'mailto:aungphonemyat2323@gmail.com',
    },
  ] as SocialLink[],
  copyright: '© 2026 Danero Arama. All rights reserved.',
};
