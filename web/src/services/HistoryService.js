class HistoryService {
  constructor() {
    this.STORAGE_KEY = 'music-cli-youtube-history';
    this.MAX_ITEMS = 20;
  }

  getHistory() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Failed to load history from localStorage', e);
      return [];
    }
  }

  addToHistory(video) {
    if (!video.id || !video.title) return;

    let history = this.getHistory();

    history = history.filter((item) => item.id !== video.id);

    history.unshift({
      id: video.id,
      title: video.title,
      timestamp: new Date().toISOString(),
    });

    if (history.length > this.MAX_ITEMS) {
      history = history.slice(0, this.MAX_ITEMS);
    }

    this._save(history);
    return history;
  }

  removeFromHistory(videoId) {
    let history = this.getHistory();
    history = history.filter((item) => item.id !== videoId);
    this._save(history);
    return history;
  }

  clearHistory() {
    localStorage.removeItem(this.STORAGE_KEY);
  }

  _save(history) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(history));
    } catch (e) {
      console.error('Failed to save history to localStorage', e);
    }
  }
}

export const historyService = new HistoryService();
export default historyService;
