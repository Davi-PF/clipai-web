export interface LandingClipData {
  id: string;
  thumbnail: string;
  selectorLabel: string;
  game: string;
  title: string;
  shortTitle: string;
  mapContext: string;
  authorDisplayName: string;
  authorUsername: string;
  discordHandle: string;
  duration: string;
  currentTime: string;
  progressWidthClass: string;
  views: string;
  likes: number;
  privacy: 'Público' | 'Amigos' | 'Privado';
  tag: string;
  shortPath: string;
}

export const HERO_REEL_ROWS: readonly (readonly string[])[] = [
  [
    '/landing/clip-5.jpg',
    '/landing/clip-1.jpg',
    '/landing/clip-7.jpg',
    '/landing/clip-9.jpg',
    '/landing/clip-2.jpg',
    '/landing/clip-8.jpg',
    '/landing/clip-10.jpg',
    '/landing/clip-3.jpg',
    '/landing/clip-4.jpg',
    '/landing/clip-6.jpg',
  ],
  [
    '/landing/clip-7.jpg',
    '/landing/clip-10.jpg',
    '/landing/clip-3.jpg',
    '/landing/clip-8.jpg',
    '/landing/clip-5.jpg',
    '/landing/clip-6.jpg',
    '/landing/clip-9.jpg',
    '/landing/clip-4.jpg',
    '/landing/clip-1.jpg',
    '/landing/clip-2.jpg',
  ],
  [
    '/landing/clip-9.jpg',
    '/landing/clip-4.jpg',
    '/landing/clip-6.jpg',
    '/landing/clip-1.jpg',
    '/landing/clip-10.jpg',
    '/landing/clip-5.jpg',
    '/landing/clip-2.jpg',
    '/landing/clip-7.jpg',
    '/landing/clip-8.jpg',
    '/landing/clip-3.jpg',
  ],
] as const;

export const LANDING_CLIPS: readonly LandingClipData[] = [
  {
    id: 'clip-5',
    thumbnail: '/landing/clip-5.jpg',
    selectorLabel: 'CS2 • Dust II',
    game: 'CS2',
    title: 'AWP SEGURANDO A PORTA DO MEIO',
    shortTitle: 'AWP NA PORTA DO MEIO',
    mapContext: 'Dust II • Meio',
    authorDisplayName: 'Gabriel',
    authorUsername: 'fallen_br',
    discordHandle: 'fallen_br',
    duration: '00:24',
    currentTime: '00:14',
    progressWidthClass: 'w-3/5',
    views: '2.1k',
    likes: 384,
    privacy: 'Público',
    tag: '#awp',
    shortPath: 'clipai.com.br/c/cs2-awp5',
  },
  {
    id: 'clip-1',
    thumbnail: '/landing/clip-1.jpg',
    selectorLabel: 'Valorant • Lotus',
    game: 'Valorant',
    title: 'ULT DA JETT FECHANDO O PONTO B',
    shortTitle: 'ULT DA JETT NO PONTO B',
    mapContext: 'Lotus • Ponto B • 12 × 9',
    authorDisplayName: 'TeJogoNoLobby',
    authorUsername: 'tejogonolobby',
    discordHandle: 'tejogonolobby',
    duration: '00:28',
    currentTime: '00:19',
    progressWidthClass: 'w-2/3',
    views: '1.8k',
    likes: 312,
    privacy: 'Amigos',
    tag: '#jett',
    shortPath: 'clipai.com.br/c/val-jtt1',
  },
  {
    id: 'clip-7',
    thumbnail: '/landing/clip-7.jpg',
    selectorLabel: 'Rocket League',
    game: 'Rocket League',
    title: 'AÉREO NO ÂNGULO NA PRORROGAÇÃO',
    shortTitle: 'AÉREO NO ÂNGULO',
    mapContext: 'DFH Stadium • Overtime',
    authorDisplayName: 'Rafa',
    authorUsername: 'rafa_aerial',
    discordHandle: 'rafa_aerial',
    duration: '00:18',
    currentTime: '00:12',
    progressWidthClass: 'w-2/3',
    views: '1.5k',
    likes: 274,
    privacy: 'Público',
    tag: '#aerial',
    shortPath: 'clipai.com.br/c/rl-aer7',
  },
  {
    id: 'clip-10',
    thumbnail: '/landing/clip-10.jpg',
    selectorLabel: 'PoE 2 • Boss',
    game: 'Path of Exile 2',
    title: 'MIGHTY SILVERFIST SEM TOMAR HIT',
    shortTitle: 'MIGHTY SILVERFIST',
    mapContext: 'Selva • Boss',
    authorDisplayName: 'Vini',
    authorUsername: 'vini_arpg',
    discordHandle: 'vini_arpg',
    duration: '00:42',
    currentTime: '00:26',
    progressWidthClass: 'w-3/5',
    views: '840',
    likes: 149,
    privacy: 'Privado',
    tag: '#boss',
    shortPath: 'clipai.com.br/c/poe-bs10',
  },
] as const;

export const GALLERY_CLIPS: readonly LandingClipData[] = [
  {
    id: 'clip-2',
    thumbnail: '/landing/clip-2.jpg',
    selectorLabel: 'Valorant • Bind',
    game: 'Valorant',
    title: 'CLUTCH NO BOMBSITE A NO LIMITE DO TEMPO',
    shortTitle: 'CLUTCH NO BOMBSITE A',
    mapContext: 'Bind • Ponto A • 0:06',
    authorDisplayName: 'Jappa',
    authorUsername: 'jappacamaras',
    discordHandle: 'jappacamaras',
    duration: '00:22',
    currentTime: '00:15',
    progressWidthClass: 'w-3/4',
    views: '2.4k',
    likes: 485,
    privacy: 'Público',
    tag: '#clutch',
    shortPath: 'clipai.com.br/c/val-bnd2',
  },
  {
    id: 'clip-6',
    thumbnail: '/landing/clip-6.jpg',
    selectorLabel: 'Valorant • Eco',
    game: 'Valorant',
    title: 'ROUND ECONÔMICO NO DEFUSE',
    shortTitle: 'ECONÔMICO NO DEFUSE',
    mapContext: 'Defensores • 2 × 1',
    authorDisplayName: 'Nego Melancia',
    authorUsername: 'nego_melancia',
    discordHandle: 'nego_melancia',
    duration: '00:25',
    currentTime: '00:16',
    progressWidthClass: 'w-2/3',
    views: '1.1k',
    likes: 194,
    privacy: 'Amigos',
    tag: '#eco',
    shortPath: 'clipai.com.br/c/val-eco6',
  },
  LANDING_CLIPS[2]!,
  LANDING_CLIPS[3]!,
] as const;
