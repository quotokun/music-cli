import './style.css';
import { stations, categories, moods, moodIcons, searchStations, getStationsByCategory, getStationsByMood } from './data/stations.js';
import audioManager from './services/AudioManager.js';
import youtubeManager from './services/YouTubeManager.js';
import historyService from './services/HistoryService.js';
import { createIconElement } from './utils/icons.js';
import consentService from './services/ConsentService.js';
import { LegalPages } from './pages/LegalPages.js';

let currentMode = 'radio';
let activeCategory = null;
let activeMood = null;
let currentStation = null;

class Router {
  constructor() {
    this.routes = new Map();
    this.init();
  }

  init() {
    window.addEventListener('popstate', () => this.render());
    document.addEventListener('click', (e) => {
      const link = e.target.closest('[data-link]');
      if (link) {
        e.preventDefault();
        this.navigate(link.getAttribute('href'));
      }
    });
  }

  getQueryParams() {
    return new URLSearchParams(window.location.search);
  }

  updateUrlParams(params) {
    const url = new URL(window.location.href);
    Object.entries(params).forEach(([key, value]) => {
      if (value === null) {
        url.searchParams.delete(key);
      } else {
        url.searchParams.set(key, value);
      }
    });
    history.replaceState(null, '', url.pathname + url.search);
  }

  register(path, callback) {
    this.routes.set(path, callback);
  }

  navigate(path) {
    history.pushState(null, '', path);
    this.render();
  }

  render() {
    const path = window.location.pathname;
    const callback = this.routes.get(path) || this.routes.get('/');
    if (callback) callback();
    this.updateNavLinks();
  }

  updateNavLinks() {
    const path = window.location.pathname;
    document.querySelectorAll('[data-link]').forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === path);
    });
  }
}

const router = new Router();

function init() {
  consentService.init();
  renderPlayerIcons();
  renderCategoryFilters();
  renderMoodFilters();
  renderStations(stations);
  renderFooter();
  setupEventListeners();
  setupAudioManager();

  if (consentService.hasConsent('youtube')) {
    setupYouTubePlayer();
  }

  renderHistory();

  router.register('/', () => switchMode('radio'));
  router.register('/youtube', () => switchMode('youtube'));
  router.register('/privacy', () => {
    switchMode('legal');
    document.getElementById('legal-container').innerHTML = LegalPages.getPrivacyPolicy();
  });
  router.register('/terms', () => {
    switchMode('legal');
    document.getElementById('legal-container').innerHTML = LegalPages.getTermsOfService();
  });

  if (!localStorage.getItem('music-cli-consent')) {
    showCookieBanner();
  }

  router.render();
  handleInitialParams();
}

function handleInitialParams() {
  const params = router.getQueryParams();
  const stationId = params.get('station');
  const videoId = params.get('v');

  if (stationId) {
    const parsedId = parseInt(stationId);
    if (!isNaN(parsedId)) {
      const station = stations.find(s => s.id === parsedId);
      if (station) {
        playStation(station);
      }
    }
  } else if (videoId) {
    if (currentMode !== 'youtube') {
      router.navigate('/youtube');
    }

    const playWhenReady = () => {
      if (youtubeManager.isReady()) {
        document.getElementById('youtube-url').value = `https://www.youtube.com/watch?v=${videoId}`;
        playYouTubeVideo();
      } else {
        setTimeout(playWhenReady, 500);
      }
    };

    playWhenReady();
  }
}

function showCookieBanner() {
  const banner = document.createElement('div');
  banner.id = 'cookie-banner';
  banner.className = 'cookie-banner';

  banner.innerHTML = `
    <div class="cookie-content">
      <div class="cookie-icon-wrapper"></div>
      <div class="cookie-text">
        <h4>We value your privacy</h4>
        <p>We use cookies to enhance your experience. By clicking "Accept All", you consent to our use of analytics and YouTube. Learn more in our <a href="/privacy" data-link>Privacy Policy</a>.</p>
      </div>
    </div>
    <div id="cookie-options" class="cookie-options">
      <div class="cookie-option">
        <label>Analytics (Google)</label>
        <input type="checkbox" id="consent-analytics" checked>
      </div>
      <div class="cookie-option">
        <label>YouTube Player</label>
        <input type="checkbox" id="consent-youtube" checked>
      </div>
    </div>
    <div class="cookie-actions">
      <button id="btn-customize-cookies" class="btn-cookie">Customize</button>
      <button id="btn-accept-cookies" class="btn-cookie primary">Accept All</button>
    </div>
  `;

  banner.querySelector('.cookie-icon-wrapper').appendChild(createIconElement('cookie', 24));
  document.body.appendChild(banner);

  document.getElementById('btn-customize-cookies').addEventListener('click', () => {
    const options = document.getElementById('cookie-options');
    options.style.display = options.style.display === 'grid' ? 'none' : 'grid';
  });

  document.getElementById('btn-accept-cookies').addEventListener('click', () => {
    const analytics = document.getElementById('consent-analytics').checked;
    const youtube = document.getElementById('consent-youtube').checked;

    consentService.saveConsent({ analytics, youtube });
    banner.remove();

    if (youtube) {
      setupYouTubePlayer();
      document.getElementById('youtube-consent-overlay').classList.add('hidden');
    }
  });
}

function renderPlayerIcons() {
  const playIcon = document.querySelector('.play-icon');
  const pauseIcon = document.querySelector('.pause-icon');
  const volumeIcon = document.getElementById('volume-icon');
  const youtubeIcon = document.getElementById('youtube-placeholder-icon');
  const lockIcon = document.getElementById('youtube-lock-icon');

  playIcon.appendChild(createIconElement('play', 24));
  pauseIcon.appendChild(createIconElement('pause', 24));
  volumeIcon.appendChild(createIconElement('volume2', 20));
  youtubeIcon.appendChild(createIconElement('film', 32));
  if (lockIcon) lockIcon.appendChild(createIconElement('cookie', 32));
}

function renderFooter() {
  const footer = document.getElementById('site-footer');
  if (!footer) return;

  const version = import.meta.env.VITE_APP_VERSION || '1.0.0';
  const hash = import.meta.env.VITE_GIT_HASH || 'dev';
  const currentYear = new Date().getFullYear();

  const links = [
    { href: 'https://luongnv.com', text: 'Website', icon: 'globe' },
    { href: 'https://github.com/luongnv89/music-cli', text: 'GitHub', icon: 'github' },
    { href: 'https://luongnv.com/claude-tools', text: 'Claude Tools', icon: 'bot' },
    { href: '/privacy', text: 'Privacy', icon: 'shield', internal: true }
  ];

  footer.innerHTML = `
    <div class="footer-left">
      <div class="footer-links">
        ${links.map(link => `
          <a href="${link.href}"
             ${link.internal ? 'data-link' : 'target="_blank" rel="noopener noreferrer"'}
             class="footer-link">
            <span class="footer-link-icon" data-icon="${link.icon}"></span>
            ${link.text}
          </a>
        `).join('')}
      </div>
      <div class="footer-copyright">
        &copy; ${currentYear} music-cli. Code. Listen. Iterate.
      </div>
    </div>
    <div class="footer-right">
      <div class="footer-version">
        <span>v${version}</span>
        <span class="version-hash">(${hash})</span>
      </div>
    </div>
  `;

  footer.querySelectorAll('[data-icon]').forEach(el => {
    const iconName = el.dataset.icon;
    el.appendChild(createIconElement(iconName, 14));
  });
}

function renderCategoryFilters() {
  const container = document.getElementById('category-filters');

  const allPill = document.createElement('button');
  allPill.className = 'filter-pill active';
  allPill.textContent = 'All';
  allPill.dataset.category = 'all';
  container.appendChild(allPill);

  categories.forEach(category => {
    const pill = document.createElement('button');
    pill.className = 'filter-pill';
    pill.textContent = category;
    pill.dataset.category = category;
    container.appendChild(pill);
  });
}

function renderMoodFilters() {
  const container = document.getElementById('mood-filters');

  moods.forEach(mood => {
    const pill = document.createElement('button');
    pill.className = 'filter-pill';
    pill.dataset.mood = mood;

    const iconSpan = document.createElement('span');
    iconSpan.className = 'pill-icon';
    iconSpan.appendChild(createIconElement(moodIcons[mood], 16));

    const textSpan = document.createElement('span');
    textSpan.textContent = mood;

    pill.appendChild(iconSpan);
    pill.appendChild(textSpan);
    container.appendChild(pill);
  });
}

function renderStations(stationsToRender) {
  const grid = document.getElementById('stations-grid');
  grid.innerHTML = '';

  if (stationsToRender.length === 0) {
    grid.innerHTML = '<p style="color: var(--color-text-muted); text-align: center; grid-column: 1/-1;">No stations found</p>';
    return;
  }

  stationsToRender.forEach(station => {
    const card = document.createElement('div');
    card.className = 'station-card';
    if (currentStation?.id === station.id) {
      card.classList.add('playing');
    }
    card.dataset.stationId = station.id;

    card.innerHTML = `
      <div class="station-status-icon"></div>
      <div class="station-name">${station.name}</div>
      <div class="station-category">${station.category}</div>
    `;

    const statusIcon = card.querySelector(".station-status-icon");
    statusIcon.appendChild(createIconElement("play", 10));
    
    card.addEventListener('click', () => playStation(station));
    grid.appendChild(card);
  });
}

function updateStationCardStatus(state, station) { 
  document.querySelectorAll(".station-card").forEach(card => { 
    const isThisStation = parseInt(card.dataset.stationId) === station?.id; 
    const statusIcon = card.querySelector(".station-status-icon"); 
    if (!statusIcon) return; 
 
    card.classList.toggle("playing", isThisStation && state === "playing"); 
    card.classList.toggle("paused", isThisStation && state === "paused"); 
 
    if (isThisStation) { 
      statusIcon.innerHTML = ""; 
      statusIcon.appendChild(createIconElement(state === "playing" ? "pause" : "play", 10)); 
    } else { 
      statusIcon.innerHTML = ""; 
      statusIcon.appendChild(createIconElement("play", 10)); 
    } 
  }); 
} 

function playStation(station) {
  currentStation = station;

  document.querySelectorAll('.station-card').forEach(card => {
    card.classList.remove('playing');
    if (parseInt(card.dataset.stationId) === station.id) {
      card.classList.add('playing');
    }
  });

  updateNowPlaying(station.name, station.category);
  audioManager.play(station);

  updatePlaybackUrl('station', station.id);
}

function updatePlaybackUrl(type, value) {
  const params = { station: null, v: null };
  params[type] = value;
  router.updateUrlParams(params);
}

function updateNowPlaying(name, category = '') {
  document.getElementById('track-name').textContent = name;
  document.getElementById('track-category').textContent = category;

  const baseTitle = 'music-cli | Code. Listen. Iterate.';
  const newTitle = name ? `${name} - ${baseTitle}` : baseTitle;
  document.title = newTitle;

  const ogTitle = document.querySelector('meta[property="og:title"]');
  const twitterTitle = document.querySelector('meta[property="twitter:title"]');
  if (ogTitle) ogTitle.setAttribute('content', newTitle);
  if (twitterTitle) twitterTitle.setAttribute('content', newTitle);

  if (category && category !== 'YouTube') {
    const desc = `Now playing ${name} (${category}) on music-cli - the music player for coders.`;
    const metaDesc = document.querySelector('meta[name="description"]');
    const ogDesc = document.querySelector('meta[property="og:description"]');
    const twitterDesc = document.querySelector('meta[property="twitter:description"]');

    if (metaDesc) metaDesc.setAttribute('content', desc);
    if (ogDesc) ogDesc.setAttribute('content', desc);
    if (twitterDesc) twitterDesc.setAttribute('content', desc);
  }
}

function setupEventListeners() {
  document.getElementById('category-filters').addEventListener('click', (e) => {
    if (e.target.classList.contains('filter-pill')) {
      handleCategoryFilter(e.target);
    }
  });

  document.getElementById('mood-filters').addEventListener('click', (e) => {
    const pill = e.target.closest('.filter-pill');
    if (pill) {
      handleMoodFilter(pill);
    }
  });

  document.getElementById('search-input').addEventListener('input', (e) => {
    const query = e.target.value.trim();
    filterStations(query);
  });

  document.getElementById('play-pause-btn').addEventListener('click', togglePlayback);

  const volumeSlider = document.getElementById('volume-slider');
  volumeSlider.addEventListener('input', (e) => {
    const value = e.target.value;
    setVolume(value / 100);
    document.getElementById('volume-value').textContent = `${value}%`;
  });

  document.getElementById('youtube-play-btn').addEventListener('click', playYouTubeVideo);
  document.getElementById('youtube-url').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') playYouTubeVideo();
  });

  document.getElementById('clear-history-btn').addEventListener('click', () => {
    historyService.clearHistory();
    renderHistory();
  });

  const enableYoutubeBtn = document.getElementById('enable-youtube-btn');
  if (enableYoutubeBtn) {
    enableYoutubeBtn.addEventListener('click', () => {
      consentService.saveConsent({ youtube: true });
      document.getElementById('youtube-consent-overlay').classList.add('hidden');
      setupYouTubePlayer();
      if (document.getElementById('cookie-banner')) {
        document.getElementById('cookie-banner').remove();
      }
    });
  }
}

function switchMode(mode) {
  if (currentMode === mode) return;
  currentMode = mode;

  document.querySelectorAll('.mode-section').forEach(section => {
    section.classList.toggle('active', section.id === `${mode}-mode`);
  });

  // Toggle search container visibility based on mode
  const radioSearchContainer = document.getElementById('radio-search-container');
  const youtubeSearchContainer = document.getElementById('youtube-search-container');

  if (radioSearchContainer) {
    radioSearchContainer.style.display = mode === 'radio' ? 'block' : 'none';
  }
  if (youtubeSearchContainer) {
    youtubeSearchContainer.style.display = mode === 'youtube' ? 'block' : 'none';
  }

  if (mode === 'youtube') {
    audioManager.pause();
    if (!consentService.hasConsent('youtube')) {
      consentService.saveConsent({ youtube: true });
      setupYouTubePlayer();
      if (document.getElementById('cookie-banner')) {
        document.getElementById('cookie-banner').remove();
      }
    }
  } else {
    youtubeManager.pause();
  }
}

function handleCategoryFilter(pill) {
  document.querySelectorAll('#category-filters .filter-pill').forEach(p => p.classList.remove('active'));
  pill.classList.add('active');

  const category = pill.dataset.category;
  activeCategory = category === 'all' ? null : category;
  activeMood = null;
  document.querySelectorAll('#mood-filters .filter-pill').forEach(p => p.classList.remove('active'));

  applyFilters();
}

function handleMoodFilter(pill) {
  const isActive = pill.classList.contains('active');

  document.querySelectorAll('#mood-filters .filter-pill').forEach(p => p.classList.remove('active'));

  if (!isActive) {
    pill.classList.add('active');
    activeMood = pill.dataset.mood;
  } else {
    activeMood = null;
  }

  activeCategory = null;
  document.querySelectorAll('#category-filters .filter-pill').forEach(p => {
    p.classList.toggle('active', p.dataset.category === 'all');
  });

  applyFilters();
}

function filterStations(query) {
  if (query) {
    renderStations(searchStations(query));
  } else {
    applyFilters();
  }
}

function applyFilters() {
  let filtered = stations;

  if (activeCategory) {
    filtered = getStationsByCategory(activeCategory);
  } else if (activeMood) {
    filtered = getStationsByMood(activeMood);
  }

  renderStations(filtered);
}

function setupAudioManager() {
  audioManager.onStateChange = (state, station) => {
    updateStationCardStatus(state, station);
    const playPauseBtn = document.getElementById('play-pause-btn');
    const visualizer = document.getElementById('visualizer');

    playPauseBtn.disabled = !station;

    if (state === 'playing') {
      playPauseBtn.classList.add('playing');
      visualizer.classList.add('playing');
    } else {
      playPauseBtn.classList.remove('playing');
      visualizer.classList.remove('playing');
    }

    if (state === 'error') {
      updateNowPlaying('Error loading stream', 'Try another station');
    }
  };

  audioManager.onError = () => {
    console.error('Audio playback error');
  };
}

function setupYouTubePlayer() {
  youtubeManager.initPlayer('youtube-player');

  youtubeManager.setOnStateChange((state, videoId, videoData) => {
    const playPauseBtn = document.getElementById('play-pause-btn');
    const visualizer = document.getElementById('visualizer');

    if (currentMode === 'youtube') {
      playPauseBtn.disabled = !videoId;

      if (state === 'playing') {
        playPauseBtn.classList.add('playing');
        visualizer.classList.add('playing');

        if (videoData && videoData.title) {
          updateNowPlaying(videoData.title, 'YouTube');
          historyService.addToHistory({ id: videoId, title: videoData.title });
          renderHistory();
        }
      } else {
        playPauseBtn.classList.remove('playing');
        visualizer.classList.remove('playing');
      }
    }
  });
}

function renderHistory() {
  const container = document.getElementById('youtube-history-list');
  const history = historyService.getHistory();

  container.innerHTML = '';

  if (history.length === 0) {
    container.innerHTML = '<p style="color: var(--color-text-muted); text-align: center; padding: 20px;">No recent videos</p>';
    return;
  }

  history.forEach((item) => {
    const historyItem = document.createElement('div');
    historyItem.className = 'history-item';

    const timeAgo = formatTimeAgo(new Date(item.timestamp));

    historyItem.innerHTML = `
      <div class="history-item-content">
        <div class="history-item-info">
          <div class="history-item-icon"></div>
          <div class="history-item-title">${item.title}</div>
        </div>
        <div class="history-item-meta">
          <div class="history-item-time">${timeAgo}</div>
          <button class="remove-history-btn" title="Remove from history" data-id="${item.id}">
          </button>
        </div>
      </div>
    `;

    const iconContainer = historyItem.querySelector('.history-item-icon');
    iconContainer.appendChild(createIconElement('play', 14));

    const removeBtn = historyItem.querySelector('.remove-history-btn');
    removeBtn.appendChild(createIconElement('trash2', 14));

    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      historyService.removeFromHistory(item.id);
      renderHistory();
    });

    historyItem.addEventListener('click', () => {
      document.getElementById('youtube-url').value = `https://www.youtube.com/watch?v=${item.id}`;
      playYouTubeVideo();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    container.appendChild(historyItem);
  });
}

function formatTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return date.toLocaleDateString();
}

function playYouTubeVideo() {
  const input = document.getElementById('youtube-url');
  const url = input.value.trim();

  if (!url) return;

  if (!consentService.hasConsent('youtube')) {
    consentService.saveConsent({ youtube: true });
    setupYouTubePlayer();
    if (document.getElementById('cookie-banner')) {
      document.getElementById('cookie-banner').remove();
    }
  }

  if (!youtubeManager.isValidYouTubeUrl(url)) {
    input.classList.add('error-state');
    setTimeout(() => input.classList.remove('error-state'), 2000);
    return;
  }

  const videoId = youtubeManager.extractVideoId(url);
  document.getElementById('youtube-placeholder').classList.add('hidden');

  youtubeManager.playVideo(videoId);
  updateNowPlaying('YouTube Video', 'Playing from YouTube');
  currentStation = null;

  document.querySelectorAll('.station-card').forEach(card => card.classList.remove('playing'));

  updatePlaybackUrl('v', videoId);
}

function togglePlayback() {
  if (currentMode === 'radio') {
    if (audioManager.isPlaying) {
      audioManager.pause();
    } else {
      audioManager.resume();
    }
  } else {
    if (document.getElementById('play-pause-btn').classList.contains('playing')) {
      youtubeManager.pause();
    } else {
      youtubeManager.resume();
    }
  }
}

function setVolume(value) {
  if (currentMode === 'radio') {
    audioManager.setVolume(value);
  } else {
    youtubeManager.setVolume(value);
  }
}

document.addEventListener('DOMContentLoaded', init);
