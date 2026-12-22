// Curated Top Picks & Popular Songs matching the ADIKREASI PLAY mockup aesthetic.
// Every default track uses a verified official YouTube video ID so full-song playback works immediately.

export const DEFAULT_SONGS = [
  {
    id: 'ak-midnight-city',
    title: 'Midnight City',
    artist: 'M83',
    album: 'Hurry Up, We\'re Dreaming',
    artwork: './assets/song-midnight.jpg',
    youtubeId: 'dX3k_QDnzHE',
    durationMs: 243000,
    previewUrl: '',
    source: 'curated'
  },
  {
    id: 'ak-kesempurnaan-cinta',
    title: 'Kesempurnaan Cinta',
    artist: 'Rizky Febian',
    album: 'Jejak',
    artwork: './assets/song-ocean.jpg',
    youtubeId: 'XyHhr2XbaGc',
    durationMs: 229000,
    previewUrl: '',
    source: 'curated'
  },
  {
    id: 'ak-usai',
    title: 'Usai',
    artist: 'Tiara Andini',
    album: 'Tiara Andini',
    artwork: './assets/song-flower.jpg',
    youtubeId: '83ntBBDC8Xs',
    durationMs: 215000,
    previewUrl: '',
    source: 'curated'
  },
  {
    id: 'ak-secukupnya',
    title: 'Secukupnya',
    artist: 'Hindia',
    album: 'Menari dengan Bayangan',
    artwork: './assets/chill-vibes.jpg',
    youtubeId: 'wnAKxtEi78c',
    durationMs: 205000,
    previewUrl: '',
    source: 'curated'
  },
  {
    id: 'ak-to-the-bone',
    title: 'To The Bone',
    artist: 'Pamungkas',
    album: 'Flying Solo',
    artwork: './assets/daily-mix.jpg',
    youtubeId: 'oIYWenB637c',
    durationMs: 344000,
    previewUrl: '',
    source: 'curated'
  }
];

export const TOP_PICKS = [
  {
    id: 'pick-daily-mix',
    title: 'Daily Mix',
    subtitle: 'Your perfect vibes',
    cover: './assets/daily-mix.jpg',
    showPlay: true,
    songIds: ['ak-midnight-city', 'ak-kesempurnaan-cinta', 'ak-to-the-bone', 'ak-usai']
  },
  {
    id: 'pick-chill-vibes',
    title: 'Chill Vibes',
    subtitle: 'Relax & Unwind',
    cover: './assets/chill-vibes.jpg',
    showPlay: false,
    songIds: ['ak-secukupnya', 'ak-to-the-bone', 'ak-usai']
  },
  {
    id: 'pick-top-hits',
    title: 'Top Hits',
    subtitle: 'Trending Now',
    cover: './assets/top-hits.jpg',
    showPlay: false,
    songIds: ['ak-kesempurnaan-cinta', 'ak-usai', 'ak-midnight-city', 'ak-secukupnya']
  }
];
