const STORAGE_KEY = 'mylove.case-progress.v1';

export class CaseProgress {
  constructor({ pageIds, evidenceIds, slotIds, storage }) {
    this.pageIds = new Set(pageIds);
    this.evidenceIds = new Set(evidenceIds);
    this.slotIds = new Set(slotIds);
    this.storage = storage || null;
    this.completedPages = new Set();
    this.evidence = new Set();
    this.placements = new Map();
    this._load();
  }

  _load() {
    if (!this.storage) return;
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (Array.isArray(saved.completedPages)) {
        saved.completedPages
          .filter((id) => this.pageIds.has(id))
          .forEach((id) => this.completedPages.add(id));
      }
      if (Array.isArray(saved.evidence)) {
        saved.evidence
          .filter((id) => this.evidenceIds.has(id))
          .forEach((id) => this.evidence.add(id));
      }
      if (saved.placements && typeof saved.placements === 'object') {
        Object.entries(saved.placements).forEach(([slotId, evidenceId]) => {
          if (this.slotIds.has(slotId) && this.evidence.has(evidenceId)) {
            this.placements.set(slotId, evidenceId);
          }
        });
      }
    } catch {
      this.completedPages.clear();
      this.evidence.clear();
      this.placements.clear();
    }
  }

  _save() {
    if (!this.storage) return;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify({
        completedPages: [...this.completedPages],
        evidence: [...this.evidence],
        placements: Object.fromEntries(this.placements),
      }));
    } catch {
      // Session storage is optional; the current run remains playable in memory.
    }
  }

  completePage(pageId, evidenceIds = []) {
    if (!this.pageIds.has(pageId)) return false;
    let changed = false;
    if (!this.completedPages.has(pageId)) {
      this.completedPages.add(pageId);
      changed = true;
    }
    const rewards = Array.isArray(evidenceIds) ? evidenceIds : [];
    rewards.forEach((evidenceId) => {
      if (this.evidenceIds.has(evidenceId) && !this.evidence.has(evidenceId)) {
        this.evidence.add(evidenceId);
        changed = true;
      }
    });
    if (changed) this._save();
    return changed;
  }

  hasCompletedPage(pageId) {
    return this.completedPages.has(pageId);
  }

  hasEvidence(evidenceId) {
    return this.evidence.has(evidenceId);
  }

  evidenceIdsCollected() {
    return [...this.evidence];
  }

  placementFor(slotId) {
    return this.placements.get(slotId) || null;
  }

  placeEvidence(slotId, evidenceId) {
    if (!this.slotIds.has(slotId) || !this.evidence.has(evidenceId)) return false;
    if (this.placements.get(slotId) === evidenceId) return false;
    this.placements.set(slotId, evidenceId);
    this._save();
    return true;
  }

  removeEvidence(slotId) {
    if (!this.placements.has(slotId)) return false;
    this.placements.delete(slotId);
    this._save();
    return true;
  }

  reset() {
    this.completedPages.clear();
    this.evidence.clear();
    this.placements.clear();
    try {
      this.storage?.removeItem(STORAGE_KEY);
    } catch {
      // The in-memory run is still reset when storage is unavailable.
    }
  }
}
