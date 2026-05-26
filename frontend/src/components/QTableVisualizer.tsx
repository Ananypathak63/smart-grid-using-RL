// frontend/src/components/QTableVisualizer.tsx

import React, { useState } from "react";
import { QHeatmapEntry } from "../utils/api";
import { Brain, HelpCircle, Activity } from "lucide-react";

interface QTableVisualizerProps {
  heatmapData: QHeatmapEntry[];
}

export default function QTableVisualizer({ heatmapData }: QTableVisualizerProps) {
  const [hoveredCell, setHoveredCell] = useState<QHeatmapEntry | null>(null);

  // Group heatmap entries by SOC row for easy tabular rendering
  // Rows: SOC (0, 1, 2, 3, 4) where 4 is the top row (80-100%) and 0 is the bottom row (0-20%)
  const rows = [4, 3, 2, 1, 0];
  const hours = Array.from({ length: 24 }, (_, i) => i);

  const getCellData = (hour: number, socBin: number) => {
    return heatmapData.find((entry) => entry.hour === hour && entry.soc_bin === socBin);
  };

  const getActionColor = (entry: QHeatmapEntry | undefined) => {
    if (!entry || entry.preferred_action === -1) return "bg-slate-950 border-white/5"; // Unlearned
    
    switch (entry.preferred_action) {
      case 0:
        return "bg-energy-battery/80 hover:bg-energy-battery border-energy-battery/20 text-slate-950 font-bold"; // Charge
      case 1:
        return "bg-energy-load/80 hover:bg-energy-load border-energy-load/20 text-slate-950 font-bold"; // Discharge
      case 2:
      default:
        return "bg-energy-grid/50 hover:bg-energy-grid/80 border-energy-grid/20 text-white font-medium"; // Hold / Auto
    }
  };

  const getActionLabel = (act: number) => {
    switch (act) {
      case 0: return "C"; // Charge
      case 1: return "D"; // Discharge
      case 2: return "H"; // Hold
      default: return "-";
    }
  };

  const socLabels = [
    "V. Low (0-20%)",
    "Low (20-40%)",
    "Med (40-60%)",
    "High (60-80%)",
    "Full (80-100%)"
  ];

  return (
    <div className="glass-card rounded-3xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-4 mb-5">
        <div>
          <div className="flex items-center space-x-2">
            <Brain className="text-energy-accent" size={22} />
            <h3 className="text-white font-bold text-lg">Learned Q-Table Policy Matrix</h3>
          </div>
          <p className="text-gray-400 text-xs mt-0.5">Heat map of optimal control actions preferred by the AI</p>
        </div>
        
        {/* Color Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[10px] font-semibold tracking-wider uppercase">
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-3 rounded bg-energy-battery/80 border border-energy-battery/20" />
            <span className="text-gray-300">Charge (C)</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-3 rounded bg-energy-load/80 border border-energy-load/20" />
            <span className="text-gray-300">Discharge (D)</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-3 rounded bg-energy-grid/50 border border-energy-grid/20" />
            <span className="text-gray-300">Hold/Auto (H)</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-3 rounded bg-slate-950 border border-white/5" />
            <span className="text-gray-400">Unexplored</span>
          </div>
        </div>
      </div>

      {heatmapData.length === 0 ? (
        <div className="h-[220px] flex flex-col items-center justify-center border border-dashed border-white/10 rounded-2xl bg-slate-950/20">
          <Activity size={32} className="text-gray-600 animate-pulse" />
          <p className="text-gray-500 font-tech text-xs mt-3">Q-Table is Uninitialized</p>
          <p className="text-gray-400 text-[10px] mt-1">Train the agent to populate state decision matrices.</p>
        </div>
      ) : (
        <div className="flex flex-col space-y-4">
          {/* Heatmap Grid Panel */}
          <div className="overflow-x-auto pb-2 scrollbar-thin">
            <div className="min-w-[700px] flex flex-col">
              {/* Row mapping */}
              {rows.map((socBin) => (
                <div key={socBin} className="flex items-center h-10">
                  {/* Row Y-Axis Label */}
                  <div className="w-28 text-left text-[10px] font-semibold text-gray-400 select-none">
                    {socLabels[socBin]}
                  </div>
                  
                  {/* Grid cells */}
                  <div className="flex flex-1 justify-between gap-1">
                    {hours.map((hour) => {
                      const entry = getCellData(hour, socBin);
                      return (
                        <div
                          key={hour}
                          onMouseEnter={() => entry && setHoveredCell(entry)}
                          onMouseLeave={() => setHoveredCell(null)}
                          className={`flex-1 aspect-square rounded border flex items-center justify-center text-xs select-none transition-all duration-150 cursor-pointer ${getCellColor(
                            entry
                          )}`}
                        >
                          {entry && entry.preferred_action !== -1 ? getActionLabel(entry.preferred_action) : ""}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* X-Axis Hour Labels */}
              <div className="flex items-center h-6 mt-2 border-t border-white/5 pt-1.5">
                <div className="w-28" /> {/* Spacer offset */}
                <div className="flex flex-1 justify-between gap-1">
                  {hours.map((hour) => (
                    <div key={hour} className="flex-1 text-center text-[9px] font-tech font-bold text-gray-500 select-none">
                      {hour}h
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Inspection Card */}
          <div className="mt-2 min-h-[90px] border border-white/5 bg-slate-950/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between transition-all duration-300">
            {hoveredCell ? (
              <>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-tech text-xs text-energy-accent">STATE AUDIT:</span>
                    <span className="text-white text-xs font-bold font-tech bg-white/5 px-2 py-0.5 rounded">
                      Hour {hoveredCell.hour}:00
                    </span>
                    <span className="text-white text-xs font-bold font-tech bg-white/5 px-2 py-0.5 rounded">
                      SOC {hoveredCell.soc_label}
                    </span>
                  </div>
                  <p className="text-gray-400 text-[10px] mt-1.5">
                    Temporal Bellman Q-weights indicate charging vs discharging profitability under average loads.
                  </p>
                </div>
                
                {/* Weights listing */}
                <div className="flex items-center space-x-4 mt-3 sm:mt-0 font-tech text-xs">
                  <div className="flex items-center space-x-1.5 bg-slate-900 border border-white/5 px-3 py-1.5 rounded-xl">
                    <span className="w-1.5 h-1.5 rounded-full bg-energy-battery" />
                    <span className="text-gray-400">Q(Charge):</span>
                    <span className={`font-bold ${hoveredCell.charge_q >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                      {hoveredCell.charge_q.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1.5 bg-slate-900 border border-white/5 px-3 py-1.5 rounded-xl">
                    <span className="w-1.5 h-1.5 rounded-full bg-energy-load" />
                    <span className="text-gray-400">Q(Discharge):</span>
                    <span className={`font-bold ${hoveredCell.discharge_q >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                      {hoveredCell.discharge_q.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1.5 bg-slate-900 border border-white/5 px-3 py-1.5 rounded-xl">
                    <span className="w-1.5 h-1.5 rounded-full bg-energy-grid" />
                    <span className="text-gray-400">Q(Hold):</span>
                    <span className={`font-bold ${hoveredCell.hold_q >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                      {hoveredCell.hold_q.toFixed(2)}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-2 text-gray-500 py-3 mx-auto">
                <HelpCircle size={16} />
                <span className="text-xs font-medium">Hover over any grid square to inspect learned Q-weights live</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
