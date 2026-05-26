// frontend/src/components/ChartsSection.tsx

import React, { useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { ComparativeSimResponse, ScenarioResult } from "../utils/api";

interface ChartsSectionProps {
  simulationData: ComparativeSimResponse | null;
}

export default function ChartsSection({ simulationData }: ChartsSectionProps) {
  const [activeProfileTab, setActiveProfileTab] = useState<"rl" | "rule" | "grid">("rl");

  if (!simulationData) {
    return (
      <div className="glass-card rounded-3xl p-8 h-[500px] flex flex-col items-center justify-center border border-white/5">
        <div className="text-gray-500 font-tech text-sm animate-pulse">Awaiting Simulation Data</div>
        <p className="text-gray-400 text-xs mt-2 text-center max-w-sm">
          Adjust parameters and click "Compile Side-By-Side Analytics" or run a Live timeline cycle to display charts.
        </p>
      </div>
    );
  }

  // Get active step data based on chosen tab
  const getActiveProfileSteps = () => {
    switch (activeProfileTab) {
      case "grid":
        return simulationData.grid_only.steps;
      case "rule":
        return simulationData.rule_based.steps;
      case "rl":
      default:
        return simulationData.rl_agent.steps;
    }
  };

  const steps = getActiveProfileSteps();

  // 1. Prepare data for Energy Balance Profile
  const energyBalanceData = steps.map((step) => ({
    hour: `${step.hour}:00`,
    "Solar Gen": step.solar_gen,
    "Load Demand": step.load_demand,
    "Grid Transfer": step.grid_import > 0 ? step.grid_import : -step.grid_export,
    "Battery Flow": step.battery_charge > 0 ? step.battery_charge : -step.battery_discharge,
  }));

  // 2. Prepare data for SOC vs price profile
  const socPriceData = steps.map((step) => ({
    hour: `${step.hour}:00`,
    SOC: step.soc_after,
    "Grid Price ($)": step.grid_price,
  }));

  // 3. Prepare data for Comparative Aggregates
  const comparativeData = [
    {
      name: "Grid Only (Baseline)",
      Import: simulationData.grid_only.total_imported_kwh,
      Export: simulationData.grid_only.total_exported_kwh,
    },
    {
      name: "Rule-Based (Heuristic)",
      Import: simulationData.rule_based.total_imported_kwh,
      Export: simulationData.rule_based.total_exported_kwh,
    },
    {
      name: "RL Agent (Optimized)",
      Import: simulationData.rl_agent.total_imported_kwh,
      Export: simulationData.rl_agent.total_exported_kwh,
    },
  ];

  return (
    <div className="space-y-6">
      {/* CHART 1: DAILY ENERGY PROFILE (INTERACTIVE BASELINE TOGGLE) */}
      <div className="glass-card rounded-3xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-4 mb-4">
          <div>
            <h3 className="text-white font-bold text-lg">Hourly Power Balance Profiles</h3>
            <p className="text-gray-400 text-xs">Observe load shaving and net energy balances over 24h</p>
          </div>
          
          {/* Toggle buttons */}
          <div className="flex space-x-1.5 bg-slate-950 p-1 rounded-xl self-start border border-white/5">
            {[
              { id: "grid", label: "Grid Only" },
              { id: "rule", label: "Rule-Based" },
              { id: "rl", label: "Trained RL Agent" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveProfileTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeProfileTab === tab.id
                    ? "bg-energy-accent text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[320px] w-full text-xs">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={energyBalanceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
              <XAxis dataKey="hour" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" label={{ value: "Power (kW)", angle: -90, position: "insideLeft", offset: 10, fill: "#94a3b8" }} />
              <Tooltip
                contentStyle={{ background: "rgba(15,23,42,0.9)", borderColor: "rgba(255,255,255,0.1)", borderRadius: "12px", color: "#f9fafb" }}
              />
              <Legend verticalAlign="top" height={36} />
              <Line type="monotone" dataKey="Solar Gen" stroke="#f59e0b" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="Load Demand" stroke="#ef4444" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="Battery Flow" stroke="#10b981" strokeWidth={2} strokeDasharray="5 5" dot={false} />
              <Line type="monotone" dataKey="Grid Transfer" stroke="#3b82f6" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CHART 2: BATTERY SOC VS ELECTRICITY RATE */}
        <div className="glass-card rounded-3xl p-6">
          <div className="border-b border-white/5 pb-4 mb-4">
            <h3 className="text-white font-bold text-lg">Load Shifting Analysis</h3>
            <p className="text-gray-400 text-xs">Battery SOC compared against the grid Time-of-Use price tier</p>
          </div>

          <div className="h-[280px] w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={socPriceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                <XAxis dataKey="hour" stroke="#94a3b8" />
                <YAxis yAxisId="left" stroke="#10b981" domain={[0, 100]} />
                <YAxis yAxisId="right" orientation="right" stroke="#3b82f6" domain={[0, 0.6]} />
                <Tooltip
                  contentStyle={{ background: "rgba(15,23,42,0.9)", borderColor: "rgba(255,255,255,0.1)", borderRadius: "12px", color: "#f9fafb" }}
                />
                <Legend verticalAlign="top" height={36} />
                <Area yAxisId="right" type="step" name="Grid Price ($/kWh)" dataKey="Grid Price ($)" stroke="#3b82f6" strokeWidth={1.5} fillOpacity={1} fill="url(#colorPrice)" />
                <Line yAxisId="left" type="monotone" name="Battery SOC (%)" dataKey="SOC" stroke="#10b981" strokeWidth={3} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-gray-500 text-[10px] italic mt-2 text-center">
            Note: Standard models charge during cheap rates (00:00-06:00) and discharge during peak rates (16:00-20:00).
          </p>
        </div>

        {/* CHART 3: TOTAL COMPARATIVE GRID TRANSFERS */}
        <div className="glass-card rounded-3xl p-6">
          <div className="border-b border-white/5 pb-4 mb-4">
            <h3 className="text-white font-bold text-lg">Total Grid Dependency Balance</h3>
            <p className="text-gray-400 text-xs">Total kilowatt-hours imported vs exported across scenarios</p>
          </div>

          <div className="h-[280px] w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparativeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" label={{ value: "Energy (kWh)", angle: -90, position: "insideLeft", offset: 10, fill: "#94a3b8" }} />
                <Tooltip
                  contentStyle={{ background: "rgba(15,23,42,0.9)", borderColor: "rgba(255,255,255,0.1)", borderRadius: "12px", color: "#f9fafb" }}
                />
                <Legend verticalAlign="top" height={36} />
                <Bar name="Grid Imports (Buy)" dataKey="Import" fill="#ef4444" radius={[6, 6, 0, 0]} />
                <Bar name="Grid Exports (Sell)" dataKey="Export" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-gray-500 text-[10px] italic mt-2 text-center">
            Goal: Minimize red imports (buying) and maximize green exports (selling excess renewables).
          </p>
        </div>
      </div>
    </div>
  );
}
