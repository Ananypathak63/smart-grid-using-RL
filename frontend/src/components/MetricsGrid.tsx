// frontend/src/components/MetricsGrid.tsx

import React from "react";
import { Sun, Home, Zap, DollarSign, Activity } from "lucide-react";

interface MetricsGridProps {
  currentHour: number;
  solar: number;
  demand: number;
  soc: number;
  price: number;
  gridImport: number;
  gridExport: number;
  netCost: number;
  action: number;
}

export default function MetricsGrid({
  currentHour,
  solar,
  demand,
  soc,
  price,
  gridImport,
  gridExport,
  netCost,
  action,
}: MetricsGridProps) {
  // Translate current hour to human readable time
  const formatTime = (h: number) => {
    const period = h >= 12 ? "PM" : "AM";
    const displayHour = h % 12 === 0 ? 12 : h % 12;
    return `${displayHour}:00 ${period}`;
  };

  // Battery action label
  const getActionDetails = (act: number) => {
    switch (act) {
      case 0:
        return { label: "CHARGING", color: "text-energy-battery border-energy-battery bg-energy-battery/10" };
      case 1:
        return { label: "DISCHARGING", color: "text-energy-load border-energy-load bg-energy-load/10" };
      case 2:
      default:
        return { label: "AUTO / IDLE", color: "text-energy-solar border-energy-solar bg-energy-solar/10" };
    }
  };

  const actionInfo = getActionDetails(action);

  // Price tier helper
  const getPriceTierLabel = (pr: number) => {
    if (pr >= 0.40) return { name: "Peak Pricing", style: "text-energy-load bg-energy-load/10" };
    if (pr >= 0.20) return { name: "Standard", style: "text-energy-grid bg-energy-grid/10" };
    return { name: "Off-Peak", style: "text-energy-battery bg-energy-battery/10" };
  };

  const priceTier = getPriceTierLabel(price);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
      {/* 1. SOLAR GENERATION */}
      <div className="glass-card rounded-2xl p-5 border-l-4 border-l-energy-solar relative overflow-hidden group">
        <div className="absolute right-3 top-3 text-energy-solar/15 group-hover:scale-110 transition-transform duration-300">
          <Sun size={60} />
        </div>
        <span className="text-gray-400 text-xs font-semibold tracking-wider block mb-1">SOLAR PRODUCTION</span>
        <div className="flex items-baseline space-x-1">
          <span className="text-3xl font-bold font-tech text-white leading-none">{solar.toFixed(2)}</span>
          <span className="text-sm font-semibold text-energy-solar">kW</span>
        </div>
        <div className="mt-3 flex items-center space-x-1.5 text-xs text-gray-400">
          <span className="w-2 h-2 rounded-full bg-energy-solar animate-pulse"></span>
          <span>Sinusoidal Day Curve</span>
        </div>
      </div>

      {/* 2. HOUSEHOLD LOAD */}
      <div className="glass-card rounded-2xl p-5 border-l-4 border-l-energy-load relative overflow-hidden group">
        <div className="absolute right-3 top-3 text-energy-load/15 group-hover:scale-110 transition-transform duration-300">
          <Home size={60} />
        </div>
        <span className="text-gray-400 text-xs font-semibold tracking-wider block mb-1">HOUSEHOLD DEMAND</span>
        <div className="flex items-baseline space-x-1">
          <span className="text-3xl font-bold font-tech text-white leading-none">{demand.toFixed(2)}</span>
          <span className="text-sm font-semibold text-energy-load">kW</span>
        </div>
        <div className="mt-3 flex items-center space-x-1.5 text-xs text-gray-400">
          <span className="w-2 h-2 rounded-full bg-energy-load animate-pulse"></span>
          <span>Dual-Peak Curve</span>
        </div>
      </div>

      {/* 3. BATTERY STATUS */}
      <div className="glass-card rounded-2xl p-5 border-l-4 border-l-energy-battery relative overflow-hidden group">
        <div className="absolute right-3 top-3 text-energy-battery/15 group-hover:scale-110 transition-transform duration-300">
          <Zap size={60} />
        </div>
        <span className="text-gray-400 text-xs font-semibold tracking-wider block mb-1">BATTERY SOC</span>
        <div className="flex items-baseline space-x-1">
          <span className="text-3xl font-bold font-tech text-white leading-none">{soc.toFixed(1)}</span>
          <span className="text-sm font-semibold text-energy-battery">%</span>
        </div>
        <div className="mt-3 flex items-center">
          <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-md border ${actionInfo.color}`}>
            {actionInfo.label}
          </span>
        </div>
      </div>

      {/* 4. ELECTRICITY PRICING */}
      <div className="glass-card rounded-2xl p-5 border-l-4 border-l-energy-grid relative overflow-hidden group">
        <div className="absolute right-3 top-3 text-energy-grid/15 group-hover:scale-110 transition-transform duration-300">
          <DollarSign size={60} />
        </div>
        <span className="text-gray-400 text-xs font-semibold tracking-wider block mb-1">GRID PRICE RATE</span>
        <div className="flex items-baseline space-x-1">
          <span className="text-sm font-bold text-gray-400">$</span>
          <span className="text-3xl font-bold font-tech text-white leading-none">{price.toFixed(2)}</span>
          <span className="text-xs font-semibold text-gray-400">/kWh</span>
        </div>
        <div className="mt-3 flex items-center">
          <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-md ${priceTier.style}`}>
            {priceTier.name}
          </span>
        </div>
      </div>

      {/* 5. ACTIVE GRID FLOW */}
      <div className="glass-card rounded-2xl p-5 border-l-4 border-l-energy-accent relative overflow-hidden group">
        <div className="absolute right-3 top-3 text-energy-accent/15 group-hover:scale-110 transition-transform duration-300">
          <Activity size={60} />
        </div>
        <span className="text-gray-400 text-xs font-semibold tracking-wider block mb-1">NET GRID TRANSFER</span>
        {gridImport > 0 ? (
          <div className="flex items-baseline space-x-1">
            <span className="text-3xl font-bold font-tech text-energy-load leading-none">+{gridImport.toFixed(2)}</span>
            <span className="text-xs font-semibold text-gray-400">kW (Import)</span>
          </div>
        ) : gridExport > 0 ? (
          <div className="flex items-baseline space-x-1">
            <span className="text-3xl font-bold font-tech text-energy-battery leading-none">-{gridExport.toFixed(2)}</span>
            <span className="text-xs font-semibold text-gray-400">kW (Export)</span>
          </div>
        ) : (
          <div className="flex items-baseline space-x-1">
            <span className="text-3xl font-bold font-tech text-white leading-none">0.00</span>
            <span className="text-xs font-semibold text-gray-400">kW (Balanced)</span>
          </div>
        )}
        <div className="mt-3 flex items-center space-x-1.5 text-xs text-gray-300">
          <span className="font-tech text-xs bg-white/5 px-2 py-0.5 rounded text-white">{formatTime(currentHour)}</span>
        </div>
      </div>
    </div>
  );
}
