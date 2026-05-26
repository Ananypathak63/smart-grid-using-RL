// frontend/src/components/EnergyFlow.tsx

import React from "react";
import { Sun, Home, Zap, Shield, HelpCircle } from "lucide-react";

interface EnergyFlowProps {
  solar: number;
  demand: number;
  soc: number;
  gridImport: number;
  gridExport: number;
  batteryCharge: number;
  batteryDischarge: number;
  action: number;
}

export default function EnergyFlow({
  solar,
  demand,
  soc,
  gridImport,
  gridExport,
  batteryCharge,
  batteryDischarge,
  action,
}: EnergyFlowProps) {
  // Determine activation states of nodes and paths
  const isSolarGenerating = solar > 0.05;
  const isHouseLoading = demand > 0.05;
  const isBatteryCharging = batteryCharge > 0.05;
  const isBatteryDischarging = batteryDischarge > 0.05;
  const isGridImporting = gridImport > 0.05;
  const isGridExporting = gridExport > 0.05;

  // Active status color helper
  const getActionAccent = (act: number) => {
    if (act === 0) return "border-energy-battery/80 shadow-[0_0_15px_rgba(16,185,129,0.3)]";
    if (act === 1) return "border-energy-load/80 shadow-[0_0_15px_rgba(239,68,68,0.3)]";
    return "border-energy-solar/80 shadow-[0_0_15px_rgba(245,158,11,0.3)]";
  };

  return (
    <div className="glass-card rounded-3xl p-6 relative overflow-hidden h-[420px] flex flex-col justify-between">
      {/* Title Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-white font-bold text-lg">Real-Time Power Flow</h3>
          <p className="text-gray-400 text-xs mt-0.5">Live energy distribution & dispatch direction</p>
        </div>
        <div className="flex items-center space-x-2 text-xs">
          <span className="flex items-center space-x-1 bg-white/5 px-2.5 py-1 rounded-full text-gray-300">
            <span className="w-1.5 h-1.5 rounded-full bg-energy-battery animate-ping" />
            <span>Interactive Node Mesh</span>
          </span>
        </div>
      </div>

      {/* SVG Flow Canvas */}
      <div className="relative w-full h-[300px] flex items-center justify-center">
        {/* SVG Path Background and Flow Lines */}
        <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
          {/* Definitions for Glow filters */}
          <defs>
            <filter id="solar-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <filter id="battery-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <filter id="grid-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Central Controller coordinates: center of SVG ~ width=500, height=300 (roughly 250, 150) */}
          {/* Actually let's use percentage layout or fixed aspect ratio. A viewport of 0 0 500 300 makes it responsive */}
          {/* Coordinates:
              Controller: (250, 150)
              Solar Node:  (250, 45)
              Battery:     (90, 150)
              House Load:  (410, 150)
              Grid Node:   (250, 255)
          */}
          
          {/* 1. Solar -> Controller */}
          <path
            d="M250,45 L250,150"
            stroke={isSolarGenerating ? "#f59e0b" : "#374151"}
            strokeWidth="3"
            strokeDasharray={isSolarGenerating ? "6, 8" : "none"}
            className={isSolarGenerating ? "animate-dash" : ""}
            style={{ animationDuration: isSolarGenerating ? `${1.5 / Math.max(0.2, solar / 2)}s` : "0s" }}
          />

          {/* 2. Controller -> Battery (Bi-directional) */}
          <path
            d={isBatteryDischarging ? "M250,150 L90,150" : "M90,150 L250,150"}
            stroke={isBatteryCharging ? "#10b981" : isBatteryDischarging ? "#ef4444" : "#374151"}
            strokeWidth="3"
            strokeDasharray={isBatteryCharging || isBatteryDischarging ? "6, 8" : "none"}
            className={isBatteryCharging || isBatteryDischarging ? "animate-dash" : ""}
            style={{ 
              animationDuration: isBatteryCharging 
                ? `${1.5 / Math.max(0.2, batteryCharge / 1.5)}s` 
                : isBatteryDischarging 
                ? `${1.5 / Math.max(0.2, batteryDischarge / 1.5)}s`
                : "0s"
            }}
          />

          {/* 3. Controller -> House Load */}
          <path
            d="M250,150 L410,150"
            stroke={isHouseLoading ? "#f9fafb" : "#374151"}
            strokeWidth="3"
            strokeDasharray={isHouseLoading ? "6, 8" : "none"}
            className={isHouseLoading ? "animate-dash" : ""}
            style={{ animationDuration: `${1.5 / Math.max(0.2, demand / 2)}s` }}
          />

          {/* 4. Controller -> Grid (Bi-directional) */}
          <path
            d={isGridExporting ? "M250,150 L250,255" : "M250,255 L250,150"}
            stroke={isGridImporting ? "#3b82f6" : isGridExporting ? "#10b981" : "#374151"}
            strokeWidth="3"
            strokeDasharray={isGridImporting || isGridExporting ? "6, 8" : "none"}
            className={isGridImporting || isGridExporting ? "animate-dash" : ""}
            style={{ 
              animationDuration: isGridImporting 
                ? `${1.5 / Math.max(0.2, gridImport / 2)}s`
                : isGridExporting 
                ? `${1.5 / Math.max(0.2, gridExport / 2)}s`
                : "0s"
            }}
          />
        </svg>

        {/* NODES HTML LAYER OVERLAY */}
        
        {/* Node 1: SOLAR SOURCE (TOP) */}
        <div className="absolute top-[20px] left-[225px] w-[50px] h-[50px] rounded-full glass-card flex items-center justify-center border border-energy-solar/40 group hover:border-energy-solar shadow-md transition-all duration-300">
          <div className={`p-2 rounded-full ${isSolarGenerating ? "text-energy-solar pulse-glow" : "text-gray-500"}`}>
            <Sun size={24} />
          </div>
          {/* Label tooltip */}
          <div className="absolute top-[-25px] whitespace-nowrap bg-slate-900 border border-white/10 px-2 py-0.5 rounded text-[10px] font-tech text-energy-solar">
            SOLAR: {solar.toFixed(1)} kW
          </div>
        </div>

        {/* Node 2: BATTERY STORAGE (LEFT) */}
        <div className="absolute left-[65px] top-[125px] w-[50px] h-[50px] rounded-xl glass-card flex items-center justify-center border border-energy-battery/30 hover:border-energy-battery/80 shadow-md transition-all duration-300">
          <div className={`p-2 rounded-lg ${isBatteryCharging ? "text-energy-battery pulse-glow" : isBatteryDischarging ? "text-energy-load pulse-glow" : "text-gray-500"}`}>
            <Zap size={24} />
          </div>
          {/* SOC Indicator Bubble */}
          <div className="absolute bottom-[-22px] bg-slate-900 border border-white/10 px-2 py-0.5 rounded text-[9px] font-tech text-energy-battery">
            SOC: {soc.toFixed(0)}%
          </div>
        </div>

        {/* Node 3: RL SMART CONTROLLER (CENTER) */}
        <div className={`absolute top-[120px] left-[220px] w-[60px] h-[60px] rounded-full border-2 glass-card flex flex-col items-center justify-center z-10 transition-all duration-300 ${getActionAccent(action)}`}>
          <div className="text-energy-accent animate-pulse">
            <Shield size={22} />
          </div>
          <span className="text-[8px] font-tech font-bold text-white tracking-widest mt-1">RL AI</span>
        </div>

        {/* Node 4: RESIDENTIAL LOAD (RIGHT) */}
        <div className="absolute right-[65px] top-[125px] w-[50px] h-[50px] rounded-xl glass-card flex items-center justify-center border border-energy-load/30 hover:border-energy-load/80 shadow-md transition-all duration-300">
          <div className={`p-2 rounded-lg ${isHouseLoading ? "text-energy-load" : "text-gray-500"}`}>
            <Home size={24} />
          </div>
          {/* Demand Indicator */}
          <div className="absolute bottom-[-22px] bg-slate-900 border border-white/10 px-2 py-0.5 rounded text-[9px] font-tech text-energy-load">
            LOAD: {demand.toFixed(1)} kW
          </div>
        </div>

        {/* Node 5: ELECTRIC UTILITY GRID (BOTTOM) */}
        <div className="absolute bottom-[20px] left-[225px] w-[50px] h-[50px] rounded-full glass-card flex items-center justify-center border border-energy-grid/30 hover:border-energy-grid/80 shadow-md transition-all duration-300">
          <div className={`p-2 rounded-full ${isGridImporting ? "text-energy-grid pulse-glow" : isGridExporting ? "text-energy-battery pulse-glow" : "text-gray-500"}`}>
            <Zap size={24} className="rotate-12" />
          </div>
          {/* Grid Flow Indicator */}
          <div className="absolute bottom-[-25px] whitespace-nowrap bg-slate-900 border border-white/10 px-2 py-0.5 rounded text-[9px] font-tech text-energy-grid">
            {gridImport > 0 ? `GRID: +${gridImport.toFixed(1)} kW` : gridExport > 0 ? `GRID: -${gridExport.toFixed(1)} kW` : "GRID: Idle"}
          </div>
        </div>
      </div>

      {/* Legend and Flow Explainer */}
      <div className="border-t border-white/5 pt-3 grid grid-cols-4 text-center text-[10px] text-gray-400 font-semibold uppercase tracking-wider">
        <div className="flex flex-col items-center">
          <span className="w-1.5 h-1.5 rounded-full bg-energy-solar mb-1" />
          <span>Solar Panel</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="w-1.5 h-1.5 rounded-full bg-energy-battery mb-1" />
          <span>Battery SOC</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="w-1.5 h-1.5 rounded-full bg-energy-load mb-1" />
          <span>House Load</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="w-1.5 h-1.5 rounded-full bg-energy-grid mb-1" />
          <span>Grid Supply</span>
        </div>
      </div>
    </div>
  );
}
