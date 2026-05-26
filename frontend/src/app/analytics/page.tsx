// frontend/src/app/analytics/page.tsx

"use client";

import React, { useState, useEffect } from "react";
import QTableVisualizer from "../../components/QTableVisualizer";
import { fetchMetrics, fetchStatus, runSimulation, MetricsResponse, ComparativeSimResponse } from "../../utils/api";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { BarChart3, TrendingUp, DollarSign, Battery, Percent, Brain } from "lucide-react";

export default function AnalyticsPage() {
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [simResults, setSimResults] = useState<ComparativeSimResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Fetch metrics data on mount
  useEffect(() => {
    const getMetricsData = async () => {
      setIsLoading(true);
      try {
        const metricsRes = await fetchMetrics();
        setMetrics(metricsRes);

        // Fetch comparative simulation results to build bottom-line financials
        const simRes = await runSimulation("sunny", 1);
        setSimResults(simRes);
      } catch (err) {
        console.error("Failed to load metrics:", err);
      } finally {
        setIsLoading(false);
      }
    };
    getMetricsData();
  }, []);

  if (isLoading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-8 h-8 rounded-full border-4 border-t-energy-accent border-r-transparent border-l-transparent animate-spin" />
        <div className="text-gray-400 font-tech text-xs tracking-wider animate-pulse">Loading AI Analytics Core...</div>
      </div>
    );
  }

  const hasTrainedHistory = metrics && metrics.history.episodes.length > 0;

  // Format training history data for Recharts
  const formatTrainingData = () => {
    if (!metrics) return [];
    const hist = metrics.history;
    return hist.episodes.map((ep, idx) => ({
      episode: ep,
      "Cumulative Reward": hist.rewards[idx],
      "Daily Cost ($)": hist.costs[idx],
      "Epsilon (%)": hist.epsilons[idx] * 100,
    }));
  };

  const chartData = formatTrainingData();

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* 1. TOP HEADER BAR */}
      <div className="border-b border-white/5 pb-5">
        <div className="flex items-center space-x-2">
          <BarChart3 className="text-energy-accent" size={24} />
          <h2 className="text-2xl font-tech font-bold text-white tracking-wide">RL AI ANALYTICS ENGINE</h2>
        </div>
        <p className="text-gray-400 text-xs mt-1">
          Deep structural review of reinforcement learning convergence, Q-policy distributions, and financial savings
        </p>
      </div>

      {/* 2. BOTTOM-LINE SAVINGS SUMMARY */}
      {simResults && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1: Daily Utility Bill Comparison */}
          <div className="glass-card rounded-2xl p-5 border-l-4 border-l-energy-load">
            <span className="text-gray-400 text-[10px] font-bold uppercase tracking-wider block mb-1">Grid Only Cost</span>
            <div className="flex items-baseline space-x-1">
              <span className="text-2xl font-bold font-tech text-white leading-none">${simResults.grid_only.total_cost.toFixed(2)}</span>
              <span className="text-xs text-gray-400">/day</span>
            </div>
            <p className="text-gray-500 text-[9px] mt-2">Baseline without solar storage</p>
          </div>

          {/* Card 2: AI Optimized Cost */}
          <div className="glass-card rounded-2xl p-5 border-l-4 border-l-energy-battery">
            <span className="text-gray-400 text-[10px] font-bold uppercase tracking-wider block mb-1">RL Dispatcher Cost</span>
            <div className="flex items-baseline space-x-1">
              <span className="text-2xl font-bold font-tech text-energy-battery leading-none">${simResults.rl_agent.total_cost.toFixed(2)}</span>
              <span className="text-xs text-gray-400">/day</span>
            </div>
            <p className="text-[9px] text-energy-battery font-semibold mt-2">Saving ${simResults.savings.rl_vs_grid.toFixed(2)} daily</p>
          </div>

          {/* Card 3: Energy Savings % */}
          <div className="glass-card rounded-2xl p-5 border-l-4 border-l-energy-solar">
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-[10px] font-bold uppercase tracking-wider block mb-1">Cost Reduction</span>
              <Percent size={14} className="text-energy-solar" />
            </div>
            <div className="flex items-baseline space-x-1">
              <span className="text-2xl font-bold font-tech text-energy-solar leading-none">
                {simResults.savings.rl_cost_reduction_percent}%
              </span>
            </div>
            <p className="text-gray-500 text-[9px] mt-2">Compared to Grid-Only baseline</p>
          </div>

          {/* Card 4: Battery Wear/Cycles */}
          <div className="glass-card rounded-2xl p-5 border-l-4 border-l-energy-grid">
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-[10px] font-bold uppercase tracking-wider block mb-1">Battery Wear Rate</span>
              <Battery size={14} className="text-energy-grid" />
            </div>
            <div className="flex items-baseline space-x-1">
              <span className="text-2xl font-bold font-tech text-white leading-none">
                {simResults.rl_agent.battery_wear_cycles.toFixed(2)}
              </span>
              <span className="text-xs text-gray-400">cycles/day</span>
            </div>
            <p className="text-gray-500 text-[9px] mt-2">Optimal: &lt; 1.5 cycles/day to prolong life</p>
          </div>
        </div>
      )}

      {/* 3. POLICY heat map visualization */}
      {metrics && <QTableVisualizer heatmapData={metrics.q_heatmap} />}

      {/* 4. TRAINING CURVES PANEL */}
      <div className="glass-card rounded-3xl p-6">
        <div className="border-b border-white/5 pb-4 mb-5">
          <h3 className="text-white font-bold text-lg">Reinforcement Learning Training Curves</h3>
          <p className="text-gray-400 text-xs">Verify AI convergence across simulated training cycles</p>
        </div>

        {!hasTrainedHistory ? (
          <div className="h-[280px] flex flex-col items-center justify-center border border-dashed border-white/10 rounded-2xl bg-slate-950/20">
            <Brain size={36} className="text-gray-600 animate-pulse" />
            <p className="text-gray-500 font-tech text-xs mt-3">No AI Training Logs Found</p>
            <p className="text-gray-400 text-xs mt-1.5 text-center max-w-sm">
              Head to the <span className="font-semibold text-energy-solar">Live Dashboard</span> page and click 
              <span className="font-semibold text-energy-accent"> "Train Smart Grid Agent"</span> to run the learning loop.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Curve A: Cumulative Episodic Reward */}
            <div className="bg-slate-950/40 p-4 border border-white/5 rounded-2xl space-y-4">
              <div>
                <h4 className="text-white font-tech text-xs font-bold tracking-wider">Episodic Reward Convergence</h4>
                <p className="text-gray-500 text-[10px] mt-0.5">Penalties decrease as agent learns grid constraints</p>
              </div>
              <div className="h-[230px] w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                    <XAxis dataKey="episode" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{ background: "rgba(15,23,42,0.9)", borderColor: "rgba(255,255,255,0.1)", borderRadius: "12px", color: "#f9fafb" }}
                    />
                    <Line type="monotone" name="Episode Reward" dataKey="Cumulative Reward" stroke="#8b5cf6" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Curve B: Daily Utility Bill Reduction */}
            <div className="bg-slate-950/40 p-4 border border-white/5 rounded-2xl space-y-4">
              <div>
                <h4 className="text-white font-tech text-xs font-bold tracking-wider">Hourly Cost Optimization</h4>
                <p className="text-gray-500 text-[10px] mt-0.5">Average daily net electricity bill decreasing over time</p>
              </div>
              <div className="h-[230px] w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                    <XAxis dataKey="episode" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{ background: "rgba(15,23,42,0.9)", borderColor: "rgba(255,255,255,0.1)", borderRadius: "12px", color: "#f9fafb" }}
                    />
                    <Line type="monotone" name="Daily Cost ($)" dataKey="Daily Cost ($)" stroke="#f59e0b" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
