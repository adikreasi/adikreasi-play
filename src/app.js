import { DEFAULT_SONGS, TOP_PICKS } from './data.js';

const STORAGE_KEYS = {
  liked: 'akp_liked_v1',
  recentSongs: 'akp_recent_songs_v1',
  recentSearches: 'akp_recent_searches_v1',
  playlists: 'akp_playlists_v1',
  ytMap: 'akp_yt_map_v1',
  ytApiKey: 'akp_yt_api_key_v1',
  playbackPref: 'akp_playback_pref_v1'
};

// State
const state = {
  songsCatalog: [...DEFAULT_SONGS],
  queue: [...DEFAULT_SONGS],
  currentIndex: 0,
  currentSong: DEFAULT_SONGS[0],
  isPlaying: false,
  shuffle: false,
  repeat: 'off', // 'off' | 'all' | 'one'
  activeTab: 'home',
  activeCategory: 'all',
  activeLibTab: 'liked',
  playerMode: 'youtube', // 'youtube' | 'audio'
  activeEngine: 'none', // 'youtube' | 'audio' | 'none'
  ytReady: false,
  ytPlayer: null,
  pendingYtId: null,
  seekTimer: null,
  isSeeking: false,
  liked: loadJson(STORAGE_KEYS.liked, ['ak-midnight-city']),
  recentSongs: loadJson(STORAGE_KEYS.recentSongs, []),
  recentSearches: loadJson(STORAGE_KEYS.recentSearches, ['Rizky Febian', 'Hindia', 'Pamungkas']),
  playlists: loadJson(STORAGE_KEYS.playlists, []),
  ytMap: loadJson(STORAGE_KEYS.ytMap, {}),
  ytApiKey: localStorage.getItem(STORAGE_KEYS.ytApiKey) || '',
  playbackPref: localStorage.getItem(STORAGE_KEYS.playbackPref) || 'youtube'
};

// SVG icons
const ICONS = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6a.9.9 0 0 0 1.38.76l10.6-6.8a.9.9 0 0 0 0-1.52L9.38 4.44A.9.9 0 0 0 8 5.2z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="4" height="14" rx="1.4"/><rect x="13.5" y="5" width="4" height="14" rx="1.4"/></svg>',
  dots: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>'
};

// Safe helpers
function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota exceeded or unavailable
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

function extractYoutubeId(input) {
  if (!input) return null;
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace('/', '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = url.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const match = url.pathname.match(/\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

function getEffectiveYtId(song) {
  if (!song) return null;
  return state.ytMap[song.id] || song.youtubeId || null;
}

function registerSong(song) {
  if (!song || !song.id) return;
  const idx = state.songsCatalog.findIndex((s) => s.id === song.id);
  if (idx === -1) state.songsCatalog.push(song);
  else state.songsCatalog[idx] = { ...state.songsCatalog[idx], ...song };
}

function getSongById(id) {
  return (
    state.songsCatalog.find((s) => s.id === id) ||
    state.recentSongs.find((s) => s.id === id) ||
    DEFAULT_SONGS.find((s) => s.id === id) ||
    null
  );
}

// DOM Refs
const el = {
  audio: document.getElementById('audioEngine'),
  brandHomeBtn: document.getElementById('brandHomeBtn'),
  notifBtn: document.getElementById('notifBtn'),
  notifDot: document.getElementById('notifDot'),
  headerProfileBtn: document.getElementById('headerProfileBtn'),
  homeSearchInput: document.getElementById('homeSearchInput'),
  filterBtn: document.getElementById('filterBtn'),
  categoryStrip: document.getElementById('categoryStrip'),
  homeSearchResultsWrap: document.getElementById('homeSearchResultsWrap'),
  homeSearchHeading: document.getElementById('homeSearchHeading'),
  homeSearchStatus: document.getElementById('homeSearchStatus'),
  homeSearchResults: document.getElementById('homeSearchResults'),
  clearHomeSearchBtn: document.getElementById('clearHomeSearchBtn'),
  topPicksSection: document.getElementById('topPicksSection'),
  picksCarousel: document.getElementById('picksCarousel'),
  seeAllPicksBtn: document.getElementById('seeAllPicksBtn'),
  categoryContentSection: document.getElementById('categoryContentSection'),
  categoryContentTitle: document.getElementById('categoryContentTitle'),
  categoryStatus: document.getElementById('categoryStatus'),
  categoryContentGrid: document.getElementById('categoryContentGrid'),
  resetCategoryBtn: document.getElementById('resetCategoryBtn'),
  popularSongsSection: document.getElementById('popularSongsSection'),
  popularHeading: document.getElementById('popularHeading'),
  popularSongList: document.getElementById('popularSongList'),
  seeAllSongsBtn: document.getElementById('seeAllSongsBtn'),
  // Search View
  searchViewInput: document.getElementById('searchViewInput'),
  searchViewGoBtn: document.getElementById('searchViewGoBtn'),
  quickSearchTags: document.getElementById('quickSearchTags'),
  searchViewStatus: document.getElementById('searchViewStatus'),
  recentSearchesWrap: document.getElementById('recentSearchesWrap'),
  recentSearchesList: document.getElementById('recentSearchesList'),
  clearRecentBtn: document.getElementById('clearRecentBtn'),
  searchViewResults: document.getElementById('searchViewResults'),
  // Library View
  createPlaylistBtn: document.getElementById('createPlaylistBtn'),
  likedSongList: document.getElementById('likedSongList'),
  userPlaylistGrid: document.getElementById('userPlaylistGrid'),
  recentSongList: document.getElementById('recentSongList'),
  libraryLikedPane: document.getElementById('libraryLikedPane'),
  libraryPlaylistsPane: document.getElementById('libraryPlaylistsPane'),
  libraryRecentPane: document.getElementById('libraryRecentPane'),
  // Profile
  statLiked: document.getElementById('statLiked'),
  statPlaylists: document.getElementById('statPlaylists'),
  statPlayed: document.getElementById('statPlayed'),
  ytApiKeyInput: document.getElementById('ytApiKeyInput'),
  saveYtKeyBtn: document.getElementById('saveYtKeyBtn'),
  ytKeyStatus: document.getElementById('ytKeyStatus'),
  playbackPrefSelect: document.getElementById('playbackPrefSelect'),
  clearLocalDataBtn: document.getElementById('clearLocalDataBtn'),
  // Mini player
  miniArtwork: document.getElementById('miniArtwork'),
  miniTitle: document.getElementById('miniTitle'),
  miniArtist: document.getElementById('miniArtist'),
  miniProgressFill: document.getElementById('miniProgressFill'),
  miniLikeBtn: document.getElementById('miniLikeBtn'),
  miniShuffleBtn: document.getElementById('miniShuffleBtn'),
  miniPrevBtn: document.getElementById('miniPrevBtn'),
  miniPlayBtn: document.getElementById('miniPlayBtn'),
  miniPlayIcon: document.getElementById('miniPlayIcon'),
  miniNextBtn: document.getElementById('miniNextBtn'),
  miniRepeatBtn: document.getElementById('miniRepeatBtn'),
  miniRepeatOne: document.getElementById('miniRepeatOne'),
  openNowPlayingBtn: document.getElementById('openNowPlayingBtn'),
  // Now Playing modal
  nowPlayingModal: document.getElementById('nowPlayingModal'),
  npBackdrop: document.getElementById('npBackdrop'),
  closeNowPlayingBtn: document.getElementById('closeNowPlayingBtn'),
  modeYoutubeBtn: document.getElementById('modeYoutubeBtn'),
  modeAudioBtn: document.getElementById('modeAudioBtn'),
  npMenuBtn: document.getElementById('npMenuBtn'),
  ytWrap: document.getElementById('ytWrap'),
  ytPlaceholder: document.getElementById('ytPlaceholder'),
  ytPhTitle: document.getElementById('ytPhTitle'),
  openYoutubeSearchBtn: document.getElementById('openYoutubeSearchBtn'),
  switchToPreviewBtn: document.getElementById('switchToPreviewBtn'),
  artworkWrap: document.getElementById('artworkWrap'),
  npArtwork: document.getElementById('npArtwork'),
  npSourceBadge: document.getElementById('npSourceBadge'),
  ytLinkInput: document.getElementById('ytLinkInput'),
  attachYtBtn: document.getElementById('attachYtBtn'),
  npTitle: document.getElementById('npTitle'),
  npArtist: document.getElementById('npArtist'),
  npLikeBtn: document.getElementById('npLikeBtn'),
  npSeekBar: document.getElementById('npSeekBar'),
  npCurrentTime: document.getElementById('npCurrentTime'),
  npDuration: document.getElementById('npDuration'),
  npShuffleBtn: document.getElementById('npShuffleBtn'),
  npPrevBtn: document.getElementById('npPrevBtn'),
  npPlayBtn: document.getElementById('npPlayBtn'),
  npPlayIcon: document.getElementById('npPlayIcon'),
  npNextBtn: document.getElementById('npNextBtn'),
  npRepeatBtn: document.getElementById('npRepeatBtn'),
  npRepeatOne: document.getElementById('npRepeatOne'),
  npQueueCount: document.getElementById('npQueueCount'),
  npQueueList: document.getElementById('npQueueList'),
  // Action sheet & toast
  actionSheetModal: document.getElementById('actionSheetModal'),
  actionSheetBackdrop: document.getElementById('actionSheetBackdrop'),
  actionSheetContent: document.getElementById('actionSheetContent'),
  toast: document.getElementById('toast')
};

// Toast
let toastTimer = null;
function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 2600);
}

// =========================================================================
// iTunes Search API
// =========================================================================
async function searchItunes(term, entity = 'song', limit = 20) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=${entity}&country=ID&limit=${limit}`;
  const fallbackUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=${entity}&limit=${limit}`;
  const target = entity === 'podcast' ? fallbackUrl : url;
  const res = await fetch(target);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return Array.isArray(data.results) ? data.results : [];
}

function mapItunesSong(item) {
  const art = (item.artworkUrl100 || item.artworkUrl60 || './assets/song-midnight.jpg')
    .replace('100x100bb', '600x600bb');
  return {
    id: `it-${item.trackId}`,
    title: item.trackName || 'Untitled',
    artist: item.artistName || 'Unknown Artist',
    album: item.collectionName || '',
    artwork: art,
    previewUrl: item.previewUrl || '',
    durationMs: item.trackTimeMillis || 30000,
    youtubeId: null,
    source: 'itunes'
  };
}

// Optional YouTube Data API v3 auto-lookup when user saves a key in Profile
async function lookupYoutubeId(song) {
  const existing = getEffectiveYtId(song);
  if (existing) return existing;
  if (!state.ytApiKey) return null;
  try {
    const q = `${song.title} ${song.artist} official audio`;
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=1&videoEmbeddable=true&q=${encodeURIComponent(q)}&key=${encodeURIComponent(state.ytApiKey)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const vid = data?.items?.[0]?.id?.videoId || null;
    if (vid) {
      state.ytMap[song.id] = vid;
      saveJson(STORAGE_KEYS.ytMap, state.ytMap);
      song.youtubeId = vid;
      registerSong(song);
    }
    return vid;
  } catch {
    return null;
  }
}

// =========================================================================
// YouTube IFrame API Loader & Engine
// =========================================================================
function loadYouTubeApi() {
  if (window.YT && window.YT.Player) {
    initYouTubePlayer();
    return;
  }
  const prevCallback = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => {
    if (typeof prevCallback === 'function') prevCallback();
    initYouTubePlayer();
  };
  if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    document.head.appendChild(tag);
  }
}

function initYouTubePlayer() {
  if (state.ytPlayer || !document.getElementById('ytPlayerMount')) return;
  const startId = state.pendingYtId || getEffectiveYtId(state.currentSong) || 'dX3k_QDnzHE';
  state.ytPlayer = new window.YT.Player('ytPlayerMount', {
    videoId: startId,
    host: 'https://www.youtube-nocookie.com',
    playerVars: {
      autoplay: 0,
      controls: 1,
      modestbranding: 1,
      rel: 0,
      playsinline: 1
    },
    events: {
      onReady: () => {
        state.ytReady = true;
        if (state.pendingYtId) {
          const target = state.pendingYtId;
          state.pendingYtId = null;
          state.ytPlayer.loadVideoById(target);
        }
      },
      onStateChange: (ev) => {
        if (!window.YT) return;
        if (state.activeEngine !== 'youtube') return;
        if (ev.data === window.YT.PlayerState.PLAYING) {
          state.isPlaying = true;
          updatePlaybackUI();
        } else if (ev.data === window.YT.PlayerState.PAUSED) {
          state.isPlaying = false;
          updatePlaybackUI();
        } else if (ev.data === window.YT.PlayerState.ENDED) {
          handleTrackEnded();
        }
      },
      onError: () => {
        showToast('Video tidak tersedia untuk embed. Coba tautan YouTube lain.');
        state.isPlaying = false;
        updatePlaybackUI();
      }
    }
  });
}

function pauseYouTube() {
  if (state.ytReady && state.ytPlayer?.pauseVideo) {
    try { state.ytPlayer.pauseVideo(); } catch {}
  }
}

function pauseAudio() {
  try { el.audio.pause(); } catch {}
}

function stopSeekTimer() {
  if (state.seekTimer) {
    clearInterval(state.seekTimer);
    state.seekTimer = null;
  }
}

function startSeekTimer() {
  stopSeekTimer();
  state.seekTimer = setInterval(() => {
    if (state.isSeeking) return;
    let cur = 0;
    let dur = 0;
    if (state.activeEngine === 'youtube' && state.ytReady && state.ytPlayer?.getCurrentTime) {
      cur = state.ytPlayer.getCurrentTime() || 0;
      dur = state.ytPlayer.getDuration() || (state.currentSong?.durationMs || 0) / 1000;
    } else if (state.activeEngine === 'audio') {
      cur = el.audio.currentTime || 0;
      dur = el.audio.duration || 0;
    }
    if (dur > 0) {
      const pct = Math.min(100, (cur / dur) * 100);
      el.npSeekBar.value = pct.toFixed(2);
      el.miniProgressFill.style.width = `${pct.toFixed(2)}%`;
      el.npCurrentTime.textContent = formatTime(cur);
      el.npDuration.textContent = formatTime(dur);
    }
  }, 400);
}

// =========================================================================
// Core Playback Controller
// =========================================================================
async function playSong(song, queueList = null, { openSheet = false } = {}) {
  if (!song) return;
  registerSong(song);
  if (Array.isArray(queueList) && queueList.length) {
    state.queue = queueList.map((s) => {
      registerSong(s);
      return s;
    });
  }
  const qIdx = state.queue.findIndex((s) => s.id === song.id);
  state.currentIndex = qIdx >= 0 ? qIdx : 0;
  state.currentSong = song;

  // Save to recently played
  state.recentSongs = [song, ...state.recentSongs.filter((s) => s.id !== song.id)].slice(0, 25);
  saveJson(STORAGE_KEYS.recentSongs, state.recentSongs);

  updateTrackMetaUI();
  renderAllLists();
  updateProfileStats();

  if (openSheet) openNowPlaying();

  // Check if we have or can resolve YouTube ID
  let ytId = getEffectiveYtId(song);
  if (!ytId && state.ytApiKey && state.playbackPref === 'youtube') {
    showToast('Mencari lagu penuh di YouTube...');
    ytId = await lookupYoutubeId(song);
  }

  const preferYoutube = state.playbackPref === 'youtube' || !song.previewUrl;

  if (ytId && preferYoutube) {
    startYouTubePlayback(ytId);
  } else if (song.previewUrl) {
    startAudioPreviewPlayback(song.previewUrl);
  } else if (ytId) {
    startYouTubePlayback(ytId);
  } else {
    pauseAudio();
    pauseYouTube();
    state.activeEngine = 'none';
    state.isPlaying = false;
    setPlayerMode('youtube');
    el.ytPlaceholder.classList.remove('hidden');
    el.ytPhTitle.textContent = `Tautkan YouTube untuk "${song.title}"`;
    updatePlaybackUI();
    openNowPlaying();
  }
}

function startYouTubePlayback(ytId) {
  pauseAudio();
  state.activeEngine = 'youtube';
  state.isPlaying = true;
  setPlayerMode('youtube');
  el.ytPlaceholder.classList.add('hidden');
  el.npSourceBadge.textContent = 'YouTube Full';
  loadYouTubeApi();

  if (state.ytReady && state.ytPlayer?.loadVideoById) {
    state.ytPlayer.loadVideoById(ytId);
  } else {
    state.pendingYtId = ytId;
  }
  updatePlaybackUI();
  startSeekTimer();
}

function startAudioPreviewPlayback(url) {
  pauseYouTube();
  state.activeEngine = 'audio';
  el.npSourceBadge.textContent = 'Audio Preview';
  el.audio.src = url;
  el.audio.play()
    .then(() => {
      state.isPlaying = true;
      updatePlaybackUI();
      startSeekTimer();
    })
    .catch(() => {
      state.isPlaying = false;
      updatePlaybackUI();
      showToast('Ketuk tombol Play untuk memulai audio.');
    });
}

function togglePlayPause() {
  if (!state.currentSong) return;

  if (state.activeEngine === 'none') {
    playSong(state.currentSong, state.queue);
    return;
  }

  if (state.activeEngine === 'youtube') {
    if (!state.ytReady || !state.ytPlayer) {
      const ytId = getEffectiveYtId(state.currentSong);
      if (ytId) startYouTubePlayback(ytId);
      return;
    }
    if (state.isPlaying) {
      state.ytPlayer.pauseVideo();
      state.isPlaying = false;
    } else {
      state.ytPlayer.playVideo();
      state.isPlaying = true;
    }
  } else if (state.activeEngine === 'audio') {
    if (state.isPlaying) {
      el.audio.pause();
      state.isPlaying = false;
    } else {
      el.audio.play().catch(() => showToast('Gagal memutar audio.'));
      state.isPlaying = true;
    }
  }
  updatePlaybackUI();
}

function handleTrackEnded() {
  if (state.repeat === 'one') {
    if (state.activeEngine === 'youtube' && state.ytPlayer?.seekTo) {
      state.ytPlayer.seekTo(0, true);
      state.ytPlayer.playVideo();
    } else if (state.activeEngine === 'audio') {
      el.audio.currentTime = 0;
      el.audio.play().catch(() => {});
    }
    return;
  }
  playNext(state.repeat === 'all');
}

function playNext(allowWrap = true) {
  if (!state.queue.length) return;
  let nextIdx;
  if (state.shuffle && state.queue.length > 1) {
    do {
      nextIdx = Math.floor(Math.random() * state.queue.length);
    } while (nextIdx === state.currentIndex);
  } else {
    nextIdx = state.currentIndex + 1;
    if (nextIdx >= state.queue.length) {
      if (!allowWrap) {
        state.isPlaying = false;
        updatePlaybackUI();
        return;
      }
      nextIdx = 0;
    }
  }
  playSong(state.queue[nextIdx], state.queue);
}

function playPrev() {
  if (!state.queue.length) return;
  const prevIdx = (state.currentIndex - 1 + state.queue.length) % state.queue.length;
  playSong(state.queue[prevIdx], state.queue);
}

function toggleLike(songId = state.currentSong?.id) {
  if (!songId) return;
  const exists = state.liked.includes(songId);
  if (exists) {
    state.liked = state.liked.filter((id) => id !== songId);
    showToast('Dihapus dari Liked Songs');
  } else {
    state.liked.unshift(songId);
    showToast('Ditambahkan ke Liked Songs');
  }
  saveJson(STORAGE_KEYS.liked, state.liked);
  updatePlaybackUI();
  renderLibrary();
  updateProfileStats();
}

function toggleShuffle() {
  state.shuffle = !state.shuffle;
  showToast(state.shuffle ? 'Shuffle aktif' : 'Shuffle nonaktif');
  updatePlaybackUI();
}

function cycleRepeat() {
  const order = ['off', 'all', 'one'];
  state.repeat = order[(order.indexOf(state.repeat) + 1) % order.length];
  const labels = { off: 'Repeat nonaktif', all: 'Repeat semua lagu', one: 'Repeat 1 lagu' };
  showToast(labels[state.repeat]);
  updatePlaybackUI();
}

function setPlayerMode(mode) {
  state.playerMode = mode;
  const isYt = mode === 'youtube';
  el.modeYoutubeBtn.classList.toggle('active', isYt);
  el.modeAudioBtn.classList.toggle('active', !isYt);
  el.ytWrap.classList.toggle('hidden', !isYt);
  el.artworkWrap.classList.toggle('hidden', isYt);

  if (isYt && !getEffectiveYtId(state.currentSong)) {
    el.ytPlaceholder.classList.remove('hidden');
  } else if (isYt) {
    el.ytPlaceholder.classList.add('hidden');
  }
}

function openNowPlaying() {
  el.nowPlayingModal.classList.remove('hidden');
  renderQueue();
  if (state.playerMode === 'youtube' && getEffectiveYtId(state.currentSong)) {
    loadYouTubeApi();
  }
}

function closeNowPlaying() {
  el.nowPlayingModal.classList.add('hidden');
}

// =========================================================================
// Rendering
// =========================================================================
function updateTrackMetaUI() {
  const song = state.currentSong;
  if (!song) return;
  el.miniArtwork.src = song.artwork;
  el.miniTitle.textContent = song.title;
  el.miniArtist.textContent = song.artist;
  el.npArtwork.src = song.artwork;
  el.npTitle.textContent = song.title;
  el.npArtist.textContent = song.artist;
  el.npDuration.textContent = formatTime((song.durationMs || 0) / 1000);
  const ytId = getEffectiveYtId(song);
  el.npSourceBadge.textContent = state.activeEngine === 'audio' ? 'Audio Preview' : (ytId ? 'YouTube Full' : 'Belum Tertaut');
  updatePlaybackUI();
}

function updatePlaybackUI() {
  const icon = state.isPlaying ? ICONS.pause : ICONS.play;
  el.miniPlayIcon.outerHTML = icon.replace('<svg ', '<svg id="miniPlayIcon" ');
  el.miniPlayIcon = document.getElementById('miniPlayIcon');
  el.npPlayIcon.outerHTML = icon.replace('<svg ', '<svg id="npPlayIcon" ');
  el.npPlayIcon = document.getElementById('npPlayIcon');

  const isLiked = state.currentSong && state.liked.includes(state.currentSong.id);
  el.miniLikeBtn.classList.toggle('active', Boolean(isLiked));
  el.npLikeBtn.classList.toggle('active', Boolean(isLiked));

  el.miniShuffleBtn.classList.toggle('active', state.shuffle);
  el.npShuffleBtn.classList.toggle('active', state.shuffle);

  const repActive = state.repeat !== 'off';
  el.miniRepeatBtn.classList.toggle('active', repActive);
  el.npRepeatBtn.classList.toggle('active', repActive);
  el.miniRepeatOne.classList.toggle('hidden', state.repeat !== 'one');
  el.npRepeatOne.classList.toggle('hidden', state.repeat !== 'one');

  // Update active equalizer animation in visible lists
  document.querySelectorAll('.song-row').forEach((row) => {
    const isCurrent = row.dataset.songId === state.currentSong?.id;
    row.classList.toggle('active', isCurrent);
    const eq = row.querySelector('.eq-bars');
    if (eq) eq.classList.toggle('paused', !state.isPlaying);
    const ppBtn = row.querySelector('.row-play-pause');
    if (ppBtn) ppBtn.innerHTML = state.isPlaying ? ICONS.pause : ICONS.play;
  });
}

function renderTopPicks() {
  el.picksCarousel.innerHTML = TOP_PICKS.map((pick) => `
    <article class="pick-card ${pick.showPlay ? '' : 'no-play'}" data-pick-id="${pick.id}">
      <img src="${escapeHtml(pick.cover)}" alt="${escapeHtml(pick.title)}" loading="lazy" />
      <div class="pick-info">
        <h3 class="pick-title">${escapeHtml(pick.title)}</h3>
        <p class="pick-sub">${escapeHtml(pick.subtitle)}</p>
      </div>
      ${pick.showPlay ? `<button class="pick-play" data-pick-play="${pick.id}" aria-label="Putar ${escapeHtml(pick.title)}">${ICONS.play}</button>` : ''}
    </article>
  `).join('');

  el.picksCarousel.querySelectorAll('.pick-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      const pickId = card.dataset.pickId;
      const pick = TOP_PICKS.find((p) => p.id === pickId);
      if (!pick) return;
      const songs = pick.songIds.map(getSongById).filter(Boolean);
      if (e.target.closest('[data-pick-play]')) {
        e.stopPropagation();
        if (songs.length) playSong(songs[0], songs);
        showToast(`Memutar ${pick.title}`);
        return;
      }
      openPlaylistSheet(pick.title, pick.subtitle, songs);
    });
  });
}

function renderSongList(container, songs, queueContext = songs) {
  if (!songs.length) {
    container.innerHTML = '<div class="empty-state">Belum ada lagu di sini.</div>';
    return;
  }
  container.innerHTML = songs.map((song) => {
    const isActive = state.currentSong?.id === song.id;
    const hasYt = Boolean(getEffectiveYtId(song));
    return `
      <div class="song-row ${isActive ? 'active' : ''}" data-song-id="${escapeHtml(song.id)}">
        <img class="song-thumb" src="${escapeHtml(song.artwork)}" alt="${escapeHtml(song.title)}" loading="lazy" onerror="this.src='./assets/song-midnight.jpg'" />
        <div class="song-meta">
          <div class="song-title">${escapeHtml(song.title)}</div>
          <div class="song-artist">${escapeHtml(song.artist)}</div>
        </div>
        <div class="song-right">
          ${isActive
            ? `<div class="eq-bars ${state.isPlaying ? '' : 'paused'}" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
               <button class="row-play-pause" data-toggle-row aria-label="Play/Pause">${state.isPlaying ? ICONS.pause : ICONS.play}</button>`
            : `${hasYt ? '' : '<span class="row-yt-dot">iTunes</span>'}
               <button class="row-more-btn" data-more-id="${escapeHtml(song.id)}" aria-label="Opsi lagu">${ICONS.dots}</button>`
          }
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.song-row').forEach((row) => {
    row.addEventListener('click', (e) => {
      const songId = row.dataset.songId;
      const song = songs.find((s) => s.id === songId) || getSongById(songId);
      if (!song) return;

      if (e.target.closest('[data-more-id]')) {
        e.stopPropagation();
        openSongMenu(song);
        return;
      }
      if (e.target.closest('[data-toggle-row]') && state.currentSong?.id === song.id) {
        e.stopPropagation();
        togglePlayPause();
        return;
      }
      if (state.currentSong?.id === song.id && state.activeEngine !== 'none') {
        openNowPlaying();
      } else {
        playSong(song, queueContext);
      }
    });
  });
}

function renderQueue() {
  el.npQueueCount.textContent = `${state.queue.length} lagu`;
  renderSongList(el.npQueueList, state.queue, state.queue);
}

function renderAllLists() {
  renderSongList(el.popularSongList, DEFAULT_SONGS, DEFAULT_SONGS);
  renderLibrary();
}

function renderLibrary() {
  const likedSongs = state.liked.map(getSongById).filter(Boolean);
  renderSongList(el.likedSongList, likedSongs, likedSongs);

  const allPlaylists = [
    ...TOP_PICKS.map((p) => ({
      id: p.id,
      title: p.title,
      subtitle: `${p.songIds.length} lagu · Top Pick`,
      cover: p.cover,
      songs: p.songIds.map(getSongById).filter(Boolean),
      custom: false
    })),
    ...state.playlists.map((p) => ({
      id: p.id,
      title: p.name,
      subtitle: `${p.songIds.length} lagu · Custom`,
      cover: p.cover || './assets/top-hits.jpg',
      songs: p.songIds.map(getSongById).filter(Boolean),
      custom: true
    }))
  ];

  el.userPlaylistGrid.innerHTML = allPlaylists.map((p) => `
    <div class="grid-card" data-pl-id="${escapeHtml(p.id)}">
      <img src="${escapeHtml(p.cover)}" alt="${escapeHtml(p.title)}" loading="lazy" />
      <div class="grid-card-title">${escapeHtml(p.title)}</div>
      <div class="grid-card-sub">${escapeHtml(p.subtitle)}</div>
    </div>
  `).join('');

  el.userPlaylistGrid.querySelectorAll('.grid-card').forEach((card) => {
    card.addEventListener('click', () => {
      const pl = allPlaylists.find((x) => x.id === card.dataset.plId);
      if (pl) openPlaylistSheet(pl.title, pl.subtitle, pl.songs);
    });
  });

  renderSongList(el.recentSongList, state.recentSongs, state.recentSongs);
}

function renderRecentSearches() {
  if (!state.recentSearches.length) {
    el.recentSearchesWrap.classList.add('hidden');
    return;
  }
  el.recentSearchesWrap.classList.remove('hidden');
  el.recentSearchesList.innerHTML = state.recentSearches
    .map((q) => `<button class="tag-pill" data-q="${escapeHtml(q)}">${escapeHtml(q)}</button>`)
    .join('');
  el.recentSearchesList.querySelectorAll('.tag-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      el.searchViewInput.value = btn.dataset.q;
      runSearchView(btn.dataset.q);
    });
  });
}

function updateProfileStats() {
  el.statLiked.textContent = state.liked.length;
  el.statPlaylists.textContent = TOP_PICKS.length + state.playlists.length;
  el.statPlayed.textContent = state.recentSongs.length;
  el.ytApiKeyInput.value = state.ytApiKey;
  el.ytKeyStatus.textContent = state.ytApiKey
    ? 'API key tersimpan — pencarian YouTube penuh otomatis aktif.'
    : 'Belum diisi — mode tempel link / cari di YouTube + audio preview aktif.';
  el.playbackPrefSelect.value = state.playbackPref;
}

// =========================================================================
// Navigation & Category Switching
// =========================================================================
function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  const targetMap = {
    home: 'viewHome',
    search: 'viewSearch',
    library: 'viewLibrary',
    profile: 'viewProfile'
  };
  document.getElementById(targetMap[tab])?.classList.add('active');
  if (tab === 'library') renderLibrary();
  if (tab === 'profile') updateProfileStats();
  if (tab === 'search') {
    renderRecentSearches();
    setTimeout(() => el.searchViewInput.focus(), 120);
  }
}

async function handleCategoryChange(cat) {
  state.activeCategory = cat;
  document.querySelectorAll('#categoryStrip .chip').forEach((c) => {
    const active = c.dataset.category === cat;
    c.classList.toggle('active', active);
    c.setAttribute('aria-selected', String(active));
  });

  if (cat === 'all') {
    el.topPicksSection.classList.remove('hidden');
    el.popularSongsSection.classList.remove('hidden');
    el.categoryContentSection.classList.add('hidden');
    return;
  }

  if (cat === 'songs') {
    el.topPicksSection.classList.add('hidden');
    el.popularSongsSection.classList.remove('hidden');
    el.categoryContentSection.classList.add('hidden');
    return;
  }

  el.topPicksSection.classList.add('hidden');
  el.popularSongsSection.classList.add('hidden');
  el.categoryContentSection.classList.remove('hidden');
  el.categoryContentGrid.innerHTML = '';

  const labelMap = {
    playlists: 'Playlists',
    artists: 'Popular Artists',
    albums: 'Featured Albums',
    podcasts: 'Podcasts'
  };
  el.categoryContentTitle.textContent = labelMap[cat] || cat;

  if (cat === 'playlists') {
    el.categoryStatus.classList.add('hidden');
    const items = [
      ...TOP_PICKS.map((p) => ({ title: p.title, sub: p.subtitle, cover: p.cover, songs: p.songIds.map(getSongById).filter(Boolean) })),
      ...state.playlists.map((p) => ({ title: p.name, sub: `${p.songIds.length} lagu`, cover: './assets/top-hits.jpg', songs: p.songIds.map(getSongById).filter(Boolean) }))
    ];
    el.categoryContentGrid.innerHTML = items.map((it, i) => `
      <div class="grid-card" data-cat-pl="${i}">
        <img src="${escapeHtml(it.cover)}" alt="${escapeHtml(it.title)}" />
        <div class="grid-card-title">${escapeHtml(it.title)}</div>
        <div class="grid-card-sub">${escapeHtml(it.sub)}</div>
      </div>
    `).join('');
    el.categoryContentGrid.querySelectorAll('.grid-card').forEach((card, i) => {
      card.addEventListener('click', () => openPlaylistSheet(items[i].title, items[i].sub, items[i].songs));
    });
    return;
  }

  // Fetch Artists / Albums / Podcasts from iTunes Search API
  el.categoryStatus.textContent = 'Memuat data dari iTunes Search API...';
  el.categoryStatus.classList.remove('hidden');
  try {
    const queryMap = { artists: 'indonesia pop', albums: 'indonesia hits', podcasts: 'kreatif musik indonesia' };
    const entityMap = { artists: 'musicArtist', albums: 'album', podcasts: 'podcast' };
    const results = await searchItunes(queryMap[cat], entityMap[cat], 10);
    el.categoryStatus.classList.add('hidden');

    if (!results.length) {
      el.categoryContentGrid.innerHTML = '<div class="empty-state">Tidak ada hasil ditemukan.</div>';
      return;
    }

    el.categoryContentGrid.innerHTML = results.map((item, idx) => {
      const title = item.collectionName || item.artistName || item.trackName || 'Item';
      const sub = item.primaryGenreName || item.artistName || '';
      const img = (item.artworkUrl100 || './assets/chill-vibes.jpg').replace('100x100bb', '400x400bb');
      return `
        <div class="grid-card ${cat === 'artists' ? 'round-art' : ''}" data-cat-idx="${idx}">
          <img src="${escapeHtml(img)}" alt="${escapeHtml(title)}" loading="lazy" onerror="this.src='./assets/chill-vibes.jpg'" />
          <div class="grid-card-title">${escapeHtml(title)}</div>
          <div class="grid-card-sub">${escapeHtml(sub)}</div>
        </div>
      `;
    }).join('');

    el.categoryContentGrid.querySelectorAll('.grid-card').forEach((card) => {
      const item = results[Number(card.dataset.catIdx)];
      card.addEventListener('click', () => {
        const term = item.artistName || item.collectionName || item.trackName;
        switchTab('search');
        el.searchViewInput.value = term;
        runSearchView(term);
      });
    });
  } catch {
    el.categoryStatus.textContent = 'Gagal memuat dari iTunes API. Periksa koneksi internet Anda.';
  }
}

// =========================================================================
// Search Execution
// =========================================================================
function saveRecentSearch(q) {
  const clean = q.trim();
  if (!clean) return;
  state.recentSearches = [clean, ...state.recentSearches.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
  saveJson(STORAGE_KEYS.recentSearches, state.recentSearches);
}

async function runHomeSearch(query) {
  const q = query.trim();
  if (!q) {
    el.homeSearchResultsWrap.classList.add('hidden');
    return;
  }
  el.homeSearchResultsWrap.classList.remove('hidden');
  el.homeSearchHeading.textContent = `Hasil untuk "${q}"`;
  el.homeSearchStatus.textContent = 'Mencari di iTunes...';
  el.homeSearchStatus.classList.remove('hidden');
  el.homeSearchResults.innerHTML = '';

  try {
    const raw = await searchItunes(q, 'song', 15);
    const songs = raw.map(mapItunesSong);
    songs.forEach(registerSong);
    saveRecentSearch(q);
    el.homeSearchStatus.classList.add('hidden');
    if (!songs.length) {
      el.homeSearchResults.innerHTML = '<div class="empty-state">Tidak ditemukan lagu untuk kata kunci tersebut.</div>';
      return;
    }
    renderSongList(el.homeSearchResults, songs, songs);
  } catch {
    el.homeSearchStatus.textContent = 'Tidak dapat terhubung ke iTunes Search API.';
  }
}

async function runSearchView(query) {
  const q = query.trim();
  if (!q) return;
  saveRecentSearch(q);
  renderRecentSearches();
  el.searchViewStatus.textContent = `Mencari "${q}" di iTunes Search API...`;
  el.searchViewStatus.classList.remove('hidden');
  el.searchViewResults.innerHTML = '';

  try {
    const raw = await searchItunes(q, 'song', 25);
    const songs = raw.map(mapItunesSong);
    songs.forEach(registerSong);
    el.searchViewStatus.classList.add('hidden');
    if (!songs.length) {
      el.searchViewResults.innerHTML = '<div class="empty-state">Tidak ada lagu yang cocok.</div>';
      return;
    }
    renderSongList(el.searchViewResults, songs, songs);
  } catch {
    el.searchViewStatus.textContent = 'Gagal mengakses iTunes Search API. Pastikan perangkat online.';
  }
}

// =========================================================================
// Action Sheets (Menu, Playlist, Create Playlist)
// =========================================================================
function openActionSheet(html) {
  el.actionSheetContent.innerHTML = html;
  el.actionSheetModal.classList.remove('hidden');
}

function closeActionSheet() {
  el.actionSheetModal.classList.add('hidden');
}

function openSongMenu(song) {
  const liked = state.liked.includes(song.id);
  const ytQueryUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${song.title} ${song.artist}`)}`;
  openActionSheet(`
    <h3 class="sheet-title">${escapeHtml(song.title)} — ${escapeHtml(song.artist)}</h3>
    <button class="sheet-item" data-act="play-full">▶ Putar / Tautkan Full YouTube</button>
    <button class="sheet-item" data-act="like">${liked ? '💔 Hapus dari Liked Songs' : '❤️ Tambah ke Liked Songs'}</button>
    <button class="sheet-item" data-act="add-pl">➕ Tambahkan ke Playlist</button>
    <a class="sheet-item" style="text-decoration:none" href="${ytQueryUrl}" target="_blank" rel="noopener">🔗 Buka Pencarian YouTube</a>
  `);

  el.actionSheetContent.querySelector('[data-act="play-full"]').onclick = () => {
    closeActionSheet();
    playSong(song, state.queue, { openSheet: true });
  };
  el.actionSheetContent.querySelector('[data-act="like"]').onclick = () => {
    closeActionSheet();
    toggleLike(song.id);
  };
  el.actionSheetContent.querySelector('[data-act="add-pl"]').onclick = () => {
    openAddToPlaylistSheet(song);
  };
}

function openPlaylistSheet(title, subtitle, songs) {
  openActionSheet(`
    <h3 class="sheet-title">${escapeHtml(title)} <span class="muted">(${escapeHtml(subtitle)})</span></h3>
    <button class="pill-action-btn" style="width:100%;margin-bottom:12px" id="sheetPlayAllBtn">▶ Putar Semua</button>
    <div class="song-list" id="sheetSongList" style="max-height:46vh;overflow-y:auto"></div>
  `);
  document.getElementById('sheetPlayAllBtn').onclick = () => {
    if (songs.length) playSong(songs[0], songs);
    closeActionSheet();
  };
  renderSongList(document.getElementById('sheetSongList'), songs, songs);
}

function openCreatePlaylistSheet() {
  openActionSheet(`
    <h3 class="sheet-title">Buat Playlist Baru</h3>
    <input type="text" class="sheet-input" id="newPlName" placeholder="Nama playlist (mis. Malam Santai)" maxlength="40" />
    <button class="pill-action-btn" style="width:100%" id="confirmNewPlBtn">Simpan Playlist</button>
  `);
  const input = document.getElementById('newPlName');
  setTimeout(() => input.focus(), 60);
  document.getElementById('confirmNewPlBtn').onclick = () => {
    const name = input.value.trim();
    if (!name) return showToast('Masukkan nama playlist dulu.');
    state.playlists.push({
      id: `pl-${Date.now()}`,
      name,
      cover: './assets/top-hits.jpg',
      songIds: []
    });
    saveJson(STORAGE_KEYS.playlists, state.playlists);
    closeActionSheet();
    renderLibrary();
    updateProfileStats();
    showToast(`Playlist "${name}" dibuat!`);
  };
}

function openAddToPlaylistSheet(song) {
  if (!state.playlists.length) {
    openCreatePlaylistSheet();
    showToast('Buat playlist pertamamu terlebih dahulu.');
    return;
  }
  openActionSheet(`
    <h3 class="sheet-title">Tambahkan "${escapeHtml(song.title)}" ke...</h3>
    ${state.playlists.map((p) => `<button class="sheet-item" data-pick-custom="${escapeHtml(p.id)}">🎵 ${escapeHtml(p.name)}</button>`).join('')}
  `);
  el.actionSheetContent.querySelectorAll('[data-pick-custom]').forEach((btn) => {
    btn.onclick = () => {
      const pl = state.playlists.find((p) => p.id === btn.dataset.pickCustom);
      if (pl && !pl.songIds.includes(song.id)) {
        pl.songIds.push(song.id);
        saveJson(STORAGE_KEYS.playlists, state.playlists);
        showToast(`Ditambahkan ke ${pl.name}`);
      } else {
        showToast('Lagu sudah ada di playlist ini.');
      }
      closeActionSheet();
      renderLibrary();
    };
  });
}

// =========================================================================
// Event Wiring
// =========================================================================
function bindEvents() {
  // Header
  el.brandHomeBtn.addEventListener('click', () => switchTab('home'));
  el.headerProfileBtn.addEventListener('click', () => switchTab('profile'));
  el.notifBtn.addEventListener('click', () => {
    el.notifDot.classList.add('hidden');
    openActionSheet(`
      <h3 class="sheet-title">Notifikasi ADIKREASI PLAY</h3>
      <div class="sheet-item">🎧 Selamat datang! Semua lagu Top Picks siap diputar full lewat YouTube Embed.</div>
      <div class="sheet-item">🔍 Ketik judul atau artis di Search Bar untuk mencari ribuan lagu via iTunes Search API.</div>
    `);
  });

  // Home Search
  let homeDebounce = null;
  el.homeSearchInput.addEventListener('input', () => {
    clearTimeout(homeDebounce);
    const val = el.homeSearchInput.value;
    if (!val.trim()) {
      el.homeSearchResultsWrap.classList.add('hidden');
      return;
    }
    homeDebounce = setTimeout(() => runHomeSearch(val), 500);
  });
  el.homeSearchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      clearTimeout(homeDebounce);
      runHomeSearch(el.homeSearchInput.value);
    }
  });
  el.clearHomeSearchBtn.addEventListener('click', () => {
    el.homeSearchInput.value = '';
    el.homeSearchResultsWrap.classList.add('hidden');
  });
  el.filterBtn.addEventListener('click', () => {
    openActionSheet(`
      <h3 class="sheet-title">Filter Pencarian &amp; Putar</h3>
      <button class="sheet-item" data-f="songs">🎵 Fokus Lagu (Songs)</button>
      <button class="sheet-item" data-f="artists">🎤 Jelajahi Artis</button>
      <button class="sheet-item" data-f="albums">💿 Jelajahi Album</button>
      <button class="sheet-item" data-f="podcasts">🎙 Jelajahi Podcast</button>
    `);
    el.actionSheetContent.querySelectorAll('[data-f]').forEach((b) => {
      b.onclick = () => {
        closeActionSheet();
        handleCategoryChange(b.dataset.f);
      };
    });
  });

  // Categories
  el.categoryStrip.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => handleCategoryChange(chip.dataset.category));
  });
  el.resetCategoryBtn.addEventListener('click', () => handleCategoryChange('all'));
  el.seeAllPicksBtn.addEventListener('click', () => handleCategoryChange('playlists'));
  el.seeAllSongsBtn.addEventListener('click', () => {
    switchTab('search');
    el.searchViewInput.value = 'Indonesia Hits';
    runSearchView('Indonesia Hits');
  });

  // Search view
  el.searchViewGoBtn.addEventListener('click', () => runSearchView(el.searchViewInput.value));
  el.searchViewInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') runSearchView(el.searchViewInput.value);
  });
  el.quickSearchTags.querySelectorAll('.tag-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      el.searchViewInput.value = btn.dataset.q;
      runSearchView(btn.dataset.q);
    });
  });
  el.clearRecentBtn.addEventListener('click', () => {
    state.recentSearches = [];
    saveJson(STORAGE_KEYS.recentSearches, []);
    renderRecentSearches();
  });

  // Library tabs
  document.querySelectorAll('.lib-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.activeLibTab = tab.dataset.lib;
      document.querySelectorAll('.lib-tab').forEach((t) => t.classList.toggle('active', t === tab));
      el.libraryLikedPane.classList.toggle('hidden', state.activeLibTab !== 'liked');
      el.libraryPlaylistsPane.classList.toggle('hidden', state.activeLibTab !== 'playlists');
      el.libraryRecentPane.classList.toggle('hidden', state.activeLibTab !== 'recent');
    });
  });
  el.createPlaylistBtn.addEventListener('click', openCreatePlaylistSheet);

  // Profile settings
  el.saveYtKeyBtn.addEventListener('click', () => {
    state.ytApiKey = el.ytApiKeyInput.value.trim();
    localStorage.setItem(STORAGE_KEYS.ytApiKey, state.ytApiKey);
    updateProfileStats();
    showToast(state.ytApiKey ? 'YouTube API Key disimpan!' : 'YouTube API Key dihapus.');
  });
  el.playbackPrefSelect.addEventListener('change', () => {
    state.playbackPref = el.playbackPrefSelect.value;
    localStorage.setItem(STORAGE_KEYS.playbackPref, state.playbackPref);
    showToast('Preferensi pemutaran diperbarui.');
  });
  el.clearLocalDataBtn.addEventListener('click', () => {
    state.liked = [];
    state.recentSongs = [];
    state.playlists = [];
    state.ytMap = {};
    Object.values(STORAGE_KEYS).forEach((k) => {
      if (k !== STORAGE_KEYS.ytApiKey && k !== STORAGE_KEYS.playbackPref) localStorage.removeItem(k);
    });
    renderAllLists();
    renderRecentSearches();
    updateProfileStats();
    showToast('Data lokal berhasil direset.');
  });

  // Bottom Navigation
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Mini player controls
  el.openNowPlayingBtn.addEventListener('click', openNowPlaying);
  el.miniLikeBtn.addEventListener('click', () => toggleLike());
  el.miniShuffleBtn.addEventListener('click', toggleShuffle);
  el.miniPrevBtn.addEventListener('click', playPrev);
  el.miniPlayBtn.addEventListener('click', togglePlayPause);
  el.miniNextBtn.addEventListener('click', () => playNext(true));
  el.miniRepeatBtn.addEventListener('click', cycleRepeat);

  // Now Playing modal controls
  el.closeNowPlayingBtn.addEventListener('click', closeNowPlaying);
  el.npBackdrop.addEventListener('click', closeNowPlaying);
  el.modeYoutubeBtn.addEventListener('click', () => setPlayerMode('youtube'));
  el.modeAudioBtn.addEventListener('click', () => setPlayerMode('audio'));
  el.npMenuBtn.addEventListener('click', () => openSongMenu(state.currentSong));
  el.npLikeBtn.addEventListener('click', () => toggleLike());
  el.npShuffleBtn.addEventListener('click', toggleShuffle);
  el.npPrevBtn.addEventListener('click', playPrev);
  el.npPlayBtn.addEventListener('click', togglePlayPause);
  el.npNextBtn.addEventListener('click', () => playNext(true));
  el.npRepeatBtn.addEventListener('click', cycleRepeat);

  el.openYoutubeSearchBtn.addEventListener('click', () => {
    const s = state.currentSong;
    if (!s) return;
    window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.title} ${s.artist}`)}`, '_blank', 'noopener');
  });

  el.switchToPreviewBtn.addEventListener('click', () => {
    if (state.currentSong?.previewUrl) {
      setPlayerMode('audio');
      startAudioPreviewPlayback(state.currentSong.previewUrl);
    } else {
      showToast('Lagu ini tidak punya preview audio.');
    }
  });

  el.attachYtBtn.addEventListener('click', () => {
    const raw = el.ytLinkInput.value;
    const vid = extractYoutubeId(raw);
    if (!vid) {
      showToast('Link atau ID YouTube tidak valid.');
      return;
    }
    const song = state.currentSong;
    state.ytMap[song.id] = vid;
    saveJson(STORAGE_KEYS.ytMap, state.ytMap);
    song.youtubeId = vid;
    el.ytLinkInput.value = '';
    showToast('Video YouTube tertaut & diputar full!');
    startYouTubePlayback(vid);
  });

  // Seek bar
  el.npSeekBar.addEventListener('input', () => { state.isSeeking = true; });
  el.npSeekBar.addEventListener('change', () => {
    const pct = Number(el.npSeekBar.value) / 100;
    if (state.activeEngine === 'youtube' && state.ytReady && state.ytPlayer?.getDuration) {
      const dur = state.ytPlayer.getDuration() || 0;
      if (dur > 0) state.ytPlayer.seekTo(dur * pct, true);
    } else if (state.activeEngine === 'audio' && el.audio.duration) {
      el.audio.currentTime = el.audio.duration * pct;
    }
    state.isSeeking = false;
  });

  // Audio engine events
  el.audio.addEventListener('ended', handleTrackEnded);
  el.audio.addEventListener('pause', () => {
    if (state.activeEngine === 'audio') {
      state.isPlaying = false;
      updatePlaybackUI();
    }
  });
  el.audio.addEventListener('play', () => {
    if (state.activeEngine === 'audio') {
      state.isPlaying = true;
      updatePlaybackUI();
    }
  });

  // Action sheet close
  el.actionSheetBackdrop.addEventListener('click', closeActionSheet);
}

// =========================================================================
// Init
// =========================================================================
function init() {
  renderTopPicks();
  renderAllLists();
  renderRecentSearches();
  updateTrackMetaUI();
  updateProfileStats();
  bindEvents();
}

init();
