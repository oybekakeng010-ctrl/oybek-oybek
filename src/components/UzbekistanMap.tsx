import React, { useState } from 'react';
import { MapPin, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { UZBEKISTAN_REGIONS } from '../data/uzbekistanRegions';
import { IncidentReport } from '../types';
import { projectCoordinatesToSvg, STATUS_LABELS, URGENCY_LABELS } from '../utils/caseLogic';

interface UzbekistanMapProps {
  incidents: IncidentReport[];
  selectedIncidentId: string | null;
  selectedRegionId: string;
  onSelectIncident: (incident: IncidentReport) => void;
  onSelectRegion: (regionId: string) => void;
}

export const UzbekistanMap: React.FC<UzbekistanMapProps> = ({
  incidents,
  selectedIncidentId,
  selectedRegionId,
  onSelectIncident,
  onSelectRegion,
}) => {
  const [zoom, setZoom] = useState(1);
  const [hoveredIncidentId, setHoveredIncidentId] = useState<string | null>(null);

  const selectedIncident = incidents.find((i) => i.id === selectedIncidentId) || null;
  const hoveredIncident = incidents.find((i) => i.id === hoveredIncidentId) || null;
  const previewIncident = hoveredIncident || selectedIncident;

  const regionCounts = incidents.reduce<Record<string, number>>((acc, inc) => {
    acc[inc.location.regionId] = (acc[inc.location.regionId] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            O‘zbekiston Respublikasi Murojaatlar Xaritasi
          </h2>
          <p className="text-xs text-slate-500">
            Ruxsat asosida olingan GPS lokatsiyalar va hududlar kesimi
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedRegionId !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectRegion('all')}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
            >
              Barcha hududlar
            </button>
          )}
          <div className="flex items-center border border-slate-200 rounded-md bg-white">
            <button
              type="button"
              aria-label="Xaritani kattalashtirish"
              onClick={() => setZoom((z) => Math.min(1.6, Math.round((z + 0.15) * 100) / 100))}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Xaritani kichiklashtirish"
              onClick={() => setZoom((z) => Math.max(0.85, Math.round((z - 0.15) * 100) / 100))}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-l border-slate-200"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Xarita masshtabini tiklash"
              onClick={() => setZoom(1)}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-l border-slate-200"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="relative bg-slate-50 overflow-auto" data-testid="uzbekistan-map-container">
        <div
          className="transition-transform duration-150 origin-center mx-auto"
          style={{ transform: `scale(${zoom})` }}
        >
          <svg
            viewBox="0 0 1000 650"
            className="w-full h-auto max-h-[460px] select-none"
            role="img"
            aria-label="O'zbekiston Respublikasi viloyatlari va murojaat nuqtalari xaritasi"
          >
            <defs>
              <pattern id="uzGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="0.7"
                />
              </pattern>
            </defs>
            <rect width="1000" height="650" fill="url(#uzGrid)" />

            {/* Region Polygons */}
            {UZBEKISTAN_REGIONS.map((region) => {
              const isSelected = selectedRegionId === region.id;
              const count = regionCounts[region.id] || 0;
              return (
                <g key={region.id}>
                  <path
                    d={region.svgPath}
                    onClick={() =>
                      onSelectRegion(selectedRegionId === region.id ? 'all' : region.id)
                    }
                    className="cursor-pointer transition-colors"
                    fill={
                      isSelected
                        ? '#dbeafe'
                        : count > 0
                          ? '#eff6ff'
                          : '#ffffff'
                    }
                    stroke={isSelected ? '#1d4ed8' : '#94a3b8'}
                    strokeWidth={isSelected ? 2.2 : 1.2}
                  />
                  <text
                    x={region.labelX}
                    y={region.labelY}
                    textAnchor="middle"
                    className="pointer-events-none fill-slate-600 text-[10px] font-medium"
                  >
                    {region.name.replace(' viloyati', '').replace(' Respublikasi', '')}
                  </text>
                </g>
              );
            })}

            {/* Incident GPS Markers */}
            {incidents.map((inc) => {
              const pt = projectCoordinatesToSvg(inc.location.lat, inc.location.lng);
              const isSelected = inc.id === selectedIncidentId;
              const urgency = inc.aiAnalysis?.urgencyLevel || 'medium';
              const markerColor =
                inc.status === 'responded'
                  ? '#16a34a'
                  : urgency === 'critical' || urgency === 'high'
                    ? '#dc2626'
                    : '#d97706';

              return (
                <g
                  key={inc.id}
                  transform={`translate(${pt.x}, ${pt.y})`}
                  onClick={() => onSelectIncident(inc)}
                  onMouseEnter={() => setHoveredIncidentId(inc.id)}
                  onMouseLeave={() => setHoveredIncidentId(null)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <circle
                      r="16"
                      fill="none"
                      stroke="#1d4ed8"
                      strokeWidth="2"
                      strokeDasharray="3 2"
                    />
                  )}
                  <circle
                    r={isSelected ? 9 : 7}
                    fill={markerColor}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text
                    y="-12"
                    textAnchor="middle"
                    className="fill-slate-800 text-[10px] font-mono font-semibold pointer-events-none"
                  >
                    {inc.caseNumber.slice(-4)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Bottom Coordinates & Legend Bar */}
      <div className="px-5 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" aria-hidden="true" />
            <span>Yuqori / Favqulodda</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" aria-hidden="true" />
            <span>O‘rta / Ko‘rib chiqilmoqda</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-green-600 inline-block" aria-hidden="true" />
            <span>Javob yuborilgan</span>
          </span>
        </div>

        {previewIncident ? (
          <div className="flex items-center gap-2 text-slate-700 font-medium">
            <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
            <span className="font-mono tabular-nums">{previewIncident.caseNumber}</span>
            <span aria-hidden="true">·</span>
            <span>
              {previewIncident.location.regionName}, {previewIncident.location.districtName},{' '}
              {previewIncident.location.mfyName}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-500">
              {previewIncident.location.lat.toFixed(4)}, {previewIncident.location.lng.toFixed(4)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-500">
              {STATUS_LABELS[previewIncident.status]} (
              {URGENCY_LABELS[previewIncident.aiAnalysis?.urgencyLevel || 'medium']})
            </span>
          </div>
        ) : (
          <span className="text-slate-500">
            Xaritadagi nuqta yoki viloyatni bosib murojaat tafsilotlarini ko‘ring
          </span>
        )}
      </div>
    </div>
  );
};
