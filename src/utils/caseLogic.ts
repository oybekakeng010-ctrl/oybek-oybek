import { UZBEKISTAN_BOUNDS, UZBEKISTAN_REGIONS, UzbekistanRegion } from '../data/uzbekistanRegions';
import { IncidentReport, IncidentStatus, LegalDocument, UrgencyLevel } from '../types';

export interface ProjectedPoint {
  x: number;
  y: number;
}

/**
 * Projects real Uzbekistan GPS coordinates (lat, lng) onto the 1000x650 SVG map canvas.
 */
export function projectCoordinatesToSvg(lat: number, lng: number): ProjectedPoint {
  const clampedLng = Math.min(UZBEKISTAN_BOUNDS.maxLng, Math.max(UZBEKISTAN_BOUNDS.minLng, lng));
  const clampedLat = Math.min(UZBEKISTAN_BOUNDS.maxLat, Math.max(UZBEKISTAN_BOUNDS.minLat, lat));

  const xRatio = (clampedLng - UZBEKISTAN_BOUNDS.minLng) / (UZBEKISTAN_BOUNDS.maxLng - UZBEKISTAN_BOUNDS.minLng);
  const yRatio = (UZBEKISTAN_BOUNDS.maxLat - clampedLat) / (UZBEKISTAN_BOUNDS.maxLat - UZBEKISTAN_BOUNDS.minLat);

  const padX = 50;
  const padY = 85;
  const usableW = UZBEKISTAN_BOUNDS.width - padX * 2;
  const usableH = UZBEKISTAN_BOUNDS.height - padY * 2;

  return {
    x: Math.round((padX + xRatio * usableW) * 10) / 10,
    y: Math.round((padY + yRatio * usableH) * 10) / 10,
  };
}

export function findRegionById(regionId: string): UzbekistanRegion | undefined {
  return UZBEKISTAN_REGIONS.find((r) => r.id === regionId);
}

export function findDistrictCoordinates(
  regionId: string,
  districtName: string
): { lat: number; lng: number } | null {
  const region = findRegionById(regionId);
  if (!region) return null;
  const district = region.districts.find((d) => d.name === districtName);
  if (district) return { lat: district.lat, lng: district.lng };
  return { lat: region.centerLat, lng: region.centerLng };
}

export function filterIncidents(
  incidents: IncidentReport[],
  filters: {
    search?: string;
    regionId?: string;
    status?: IncidentStatus | 'all';
    urgency?: UrgencyLevel | 'all';
  }
): IncidentReport[] {
  const query = (filters.search || '').trim().toLowerCase();

  return incidents
    .filter((inc) => {
      if (filters.regionId && filters.regionId !== 'all' && inc.location.regionId !== filters.regionId) {
        return false;
      }
      if (filters.status && filters.status !== 'all' && inc.status !== filters.status) {
        return false;
      }
      if (filters.urgency && filters.urgency !== 'all') {
        const incUrgency = inc.aiAnalysis?.urgencyLevel || 'medium';
        if (incUrgency !== filters.urgency) return false;
      }
      if (query) {
        const haystack = [
          inc.caseNumber,
          inc.applicantName,
          inc.purpose,
          inc.description,
          inc.location.regionName,
          inc.location.districtName,
          inc.location.mfyName,
          inc.aiAnalysis?.potentialOffense || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Matches the most relevant Uzbekistan legal documents for a given incident description & purpose.
 */
export function matchRelevantLegalDocs(
  docs: LegalDocument[],
  queryText: string,
  limit = 4
): LegalDocument[] {
  const normalized = queryText.toLowerCase();
  const tokens = normalized
    .split(/[\s,.;:!?'"()]+/)
    .filter((t) => t.length >= 3);

  const scored = docs.map((doc) => {
    let score = doc.codeType === 'Konstitutsiya' ? 1 : 0;
    for (const kw of doc.keywords) {
      if (normalized.includes(kw.toLowerCase())) {
        score += 4;
      }
    }
    const contentLower = `${doc.title} ${doc.content}`.toLowerCase();
    for (const tok of tokens) {
      if (contentLower.includes(tok)) {
        score += 1;
      }
    }
    return { doc, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.doc);
}

export function maskPhoneNumber(phone: string): string {
  const digits = phone.replace(/\s+/g, '');
  if (digits.length < 7) return phone;
  return `${digits.slice(0, 6)} ••• ${digits.slice(-4)}`;
}

export function formatCaseDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('uz-UZ', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const STATUS_LABELS: Record<IncidentStatus, string> = {
  new: "Yangi murojaat",
  analyzing: "AI tahlilda",
  reviewed: "Tergovchi ko'rib chiqmoqda",
  responded: "Javob yuborildi",
};

export const URGENCY_LABELS: Record<UrgencyLevel, string> = {
  low: "Past",
  medium: "O'rta",
  high: "Yuqori",
  critical: "Favqulodda",
};
