// frontend/src/components/BatterySOC.tsx

import React from "react";
import { BatteryCharging, ShieldAlert, CheckCircle, Zap } from "lucide-react";

interface BatterySOCProps {
  soc: number;
  batteryCharge: number;
  batteryDischarge: number;
  action: number;
}

export default function BatterySOC({
  soc,
  batteryCharge,
  batteryDischarge,
  action,
}: BatterySOCProps) {
  // Determine color theme based on SOC charge levels
  const getSOCTheme = (lvl: number) => {
    if (lvl < 20) {
      return {
        bg: "bg-gradient-to-t from-red-600 to-red-500",
        shadow: "shadow-[0_0_20px_rgba(239,68,68,0.5)]",
        text: "text-red-400",
        icon: <ShieldAlert size={20} className="text-red-400 animate-bounce" />,
        status: "Low Charge Limit"
      };
    }
    if (lvl < 45) {
      return {
        bg: "bg-gradient-to-t from-amber-500 to-amber-400",
        shadow: "shadow-[0_0_20px_rgba(245,158,11,0.4)]",
        text: "text-amber-400",
        icon: <Zap size={20} className="text-amber-400" />,
        status: "Medium SOC"
      };
    }
    return {
      bg: "bg-gradient-to-t from-emerald-600 to-emerald-400",
      shadow: "shadow-[0_0_20px_rgba(16,185,129,0.5)]",
      text: "text-emerald-400",
      icon: <CheckCircle size={20} className="text-emerald-400" />,
      status: "Healthy / Optimal"
    };
  };

  const theme = getSOCTheme(soc);
  const isCharging = action === 0;
  const isDischarging = action === 1;

  return (
    <div className="glass-card rounded-3xl p-6 flex flex-col justify-between h-[420px] relative overflow-hidden">
      {/* Background glowing bubbles when charging */}
      {isCharging && (
        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(ellipse_at_bottom,rgba(16,185,129,0.1),transparent)]">
          <div className="absolute bottom-0 left-[20%] w-2 h-2 bg-energy-battery rounded-full animate-ping" style={{ animationDuration: "1s" }} />
          <div className="absolute bottom-5 left-[50%] w-1.5 h-1.5 bg-energy-battery rounded-full animate-ping" style={{ animationDuration: "1.4s" }} />
          <div className="absolute bottom-2 left-[80%] w-2 h-2 bg-energy-battery rounded-full animate-ping" style={{ animationDuration: "1.8s" }} />
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-white font-bold text-lg">Battery Storage</h3>
          <p className="text-gray-400 text-xs mt-0.5">Capacity: 10.0 kWh (Li-Ion)</p>
        </div>
        <div className="text-gray-400">
          <BatteryCharging size={22} className={isCharging ? "text-energy-battery animate-pulse" : ""} />
        </div>
      </div>

      {/* Center Battery Visualizer */}
      <div className="my-5 flex items-center justify-center space-x-8">
        {/* Physical Battery Shape */}
        <div className="relative w-28 h-56 rounded-3xl border-4 border-slate-700 bg-slate-900/60 p-1 flex items-end shadow-inner">
          {/* Battery Cap/Terminal */}
          <div className="absolute -top-[12px] left-1/2 -translate-x-1/2 w-8 h-[10px] bg-slate-700 rounded-t-lg" />
          
          {/* Chemical fill fluid level */}
          <div
            className={`w-full rounded-2xl transition-all duration-500 ease-in-out relative overflow-hidden ${theme.bg} ${theme.shadow}`}
            style={{ height: `${Math.max(10, soc)}%` }}
          >
            {/* Wave overlay inside battery */}
            <div className="absolute inset-0 opacity-15 bg-[repeating-linear-gradient(45deg,transparent,transparent_10px,rgba(255,255,255,0.25)_10px,rgba(255,255,255,0.25)_20px)] animate-[pulse_1.5s_infinite]" />
            
            {/* Bubbles ascending (Charging animation) */}
            {isCharging && (
              <div className="absolute inset-x-0 bottom-0 h-full flex flex-col justify-around py-2 animate-pulse">
                <div className="w-1.5 h-1.5 bg-white rounded-full mx-auto animate-bounce opacity-80" />
                <div className="w-1 h-1 bg-white rounded-full mx-[20%] animate-bounce opacity-60" style={{ animationDelay: "0.2s" }} />
                <div className="w-2.5 h-2.5 bg-white rounded-full mx-[70%] animate-bounce opacity-40" style={{ animationDelay: "0.5s" }} />
              </div>
            )}
          </div>
          
          {/* Overlay text percentage centered inside battery */}
          <div className="absolute inset-0 flex items-center justify-center select-none pointer-events-none">
            <span className="text-white text-2xl font-bold font-tech drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
              {soc.toFixed(0)}%
            </span>
          </div>
        </div>

        {/* Battery Telemetry Columns */}
        <div className="flex flex-col space-y-4">
          <div>
            <span className="text-gray-400 text-xs font-semibold uppercase tracking-wider block">Battery SOC</span>
            <div className="flex items-center space-x-2 mt-1">
              {theme.icon}
              <span className={`text-sm font-bold ${theme.text}`}>{theme.status}</span>
            </div>
          </div>
          
          <div>
            <span className="text-gray-400 text-xs font-semibold uppercase tracking-wider block">Charge Power</span>
            <span className="text-lg font-bold font-tech text-white mt-0.5 block">
              {isCharging ? `+${batteryCharge.toFixed(2)} kW` : "0.00 kW"}
            </span>
          </div>

          <div>
            <span className="text-gray-400 text-xs font-semibold uppercase tracking-wider block">Discharge Power</span>
            <span className="text-lg font-bold font-tech text-white mt-0.5 block">
              {isDischarging ? `-${batteryDischarge.toFixed(2)} kW` : "0.00 kW"}
            </span>
          </div>
        </div>
      </div>

      {/* Grid battery control stats */}
      <div className="border-t border-white/5 pt-3 flex justify-between text-xs text-gray-400">
        <div>
          <span>Min SOC Guard:</span>
          <span className="text-white font-tech font-bold ml-1">10%</span>
        </div>
        <div>
          <span>Max SOC Guard:</span>
          <span className="text-white font-tech font-bold ml-1">95%</span>
        </div>
      </div>
    </div>
  );
}
