// frontend/src/app/page.tsx

"use client";

import React, { useState, useEffect, useRef } from "react";
import MetricsGrid from "../components/MetricsGrid";
import EnergyFlow from "../components/EnergyFlow";
import BatterySOC from "../components/BatterySOC";
import ControlPanel from "../components/ControlPanel";
import ChartsSection from "../components/ChartsSection";
import {
  fetchStatus,
  runSimulation,
  trainRLAgent,
  resetRLAgent,
  ComparativeSimResponse,
  AgentStatus,
  SimulationStep
} from "../utils/api";
import { Cpu, HelpCircle, Activity } from "lucide-react";

export default function DashboardPage() {
  // Timeline State
  const [currentHour, setCurrentHour] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const playIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Simulation parameters
  const [weather, setWeather] = useState<string>("sunny");
  const [numHouses, setNumHouses] = useState<number>(1);
  const [isTraining, setIsTraining] = useState<boolean>(false);

  // Telemetry Response data
  const [agentStatus, setAgentStatus] = useState<AgentStatus | null>(null);
  const [simulationData, setSimulationData] = useState<ComparativeSimResponse | null>(null);
  
  // Current active step info for live cards and SVG animation
  const [activeStepInfo, setActiveStepInfo] = useState<SimulationStep | null>(null);

  // 1. Initial Load: Fetch status and run a default simulation
  useEffect(() => {
    const initialize = async () => {
      try {
        const statusRes = await fetchStatus();
        setAgentStatus(statusRes.agent_status);
        
        // Run a default sunny simulation on boot
        const simRes = await runSimulation("sunny", 1);
        setSimulationData(simRes);
        setActiveStepInfo(simRes.rl_agent.steps[0]);
      } catch (err) {
        console.error("Initial load failed:", err);
      }
    };
    initialize();
  }, []);

  // 2. Monitor current hour and update the active metrics card info
  useEffect(() => {
    if (simulationData) {
      const step = simulationData.rl_agent.steps[currentHour];
      if (step) {
        setActiveStepInfo(step);
      }
    }
  }, [currentHour, simulationData]);

  // 3. Timeline Auto-Play Mechanics
  useEffect(() => {
    if (isPlaying) {
      playIntervalRef.current = setInterval(() => {
        setCurrentHour((prevHour) => {
          if (prevHour >= 23) {
            setIsPlaying(false);
            if (playIntervalRef.current) clearInterval(playIntervalRef.current);
            return 23;
          }
          return prevHour + 1;
        });
      }, 900); // Step every 900ms for readable energy flows
    } else {
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current);
      }
    }

    return () => {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
    };
  }, [isPlaying]);

  // ==========================================
  // Controller Handlers
  // ==========================================

  const handlePlayToggle = () => {
    if (currentHour >= 23) {
      setCurrentHour(0);
    }
    setIsPlaying(!isPlaying);
  };

  const handleStep = () => {
    if (currentHour < 23) {
      setCurrentHour((prev) => prev + 1);
    }
  };

  const handleStop = () => {
    setIsPlaying(false);
    setCurrentHour(0);
  };

  const handleTrain = async (episodes: number, alpha: number, gamma: number, houses: number) => {
    setIsTraining(true);
    setIsPlaying(false);
    try {
      // Call train API
      const res = await trainRLAgent(episodes, alpha, gamma, 0.998, houses);
      
      // Fetch new status
      const statusRes = await fetchStatus();
      setAgentStatus(statusRes.agent_status);
      
      // Rerun comparative simulation to show the immediate improved Q-table curves!
      const simRes = await runSimulation(weather, houses);
      setSimulationData(simRes);
      setCurrentHour(0);
      setActiveStepInfo(simRes.rl_agent.steps[0]);
      
      alert(res.message);
    } catch (err: any) {
      alert(`Training failed: ${err.message}`);
    } finally {
      setIsTraining(false);
    }
  };

  const handleSimulate = async (simWeather: string, simHouses: number) => {
    setIsPlaying(false);
    setWeather(simWeather);
    setNumHouses(simHouses);
    try {
      const simRes = await runSimulation(simWeather, simHouses);
      setSimulationData(simRes);
      setCurrentHour(0);
      setActiveStepInfo(simRes.rl_agent.steps[0]);
    } catch (err: any) {
      alert(`Simulation failed: ${err.message}`);
    }
  };

  const handleReset = async () => {
    setIsPlaying(false);
    try {
      await resetRLAgent();
      const statusRes = await fetchStatus();
      setAgentStatus(statusRes.agent_status);
      
      // Reset simulation curves
      const simRes = await runSimulation("sunny", 1);
      setSimulationData(simRes);
      setCurrentHour(0);
      setActiveStepInfo(simRes.rl_agent.steps[0]);
    } catch (err: any) {
      alert(`Reset failed: ${err.message}`);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* 1. TOP TITLE HEADER BAR */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-white/5 pb-5 gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Cpu className="text-energy-solar" size={24} />
            <h2 className="text-2xl font-tech font-bold text-white tracking-wide">SMART ENERGY DISPATCHER</h2>
          </div>
          <p className="text-gray-400 text-xs mt-1">
            Q-Learning Agent optimizing chemical batteries and solar microgrids to minimize peak pricing costs
          </p>
        </div>
        
        {/* Dynamic Telemetry Status */}
        {agentStatus && (
          <div className="flex items-center space-x-3 bg-slate-950 border border-white/10 px-4 py-2 rounded-2xl font-tech text-xs">
            <div>
              <span className="text-gray-500 block text-[9px] font-semibold uppercase leading-none">Episodes Trained</span>
              <span className="text-white font-bold block mt-1">{agentStatus.episodes_trained} d</span>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div>
              <span className="text-gray-500 block text-[9px] font-semibold uppercase leading-none">Q-Coverage</span>
              <span className="text-energy-battery font-bold block mt-1">
                {agentStatus.table_exploration_coverage.toFixed(1)}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 2. REAL-TIME METRICS ROW */}
      <MetricsGrid
        currentHour={currentHour}
        solar={activeStepInfo?.solar_gen ?? 0}
        demand={activeStepInfo?.load_demand ?? 0}
        soc={activeStepInfo?.soc_after ?? 50.0}
        price={activeStepInfo?.grid_price ?? 0.12}
        gridImport={activeStepInfo?.grid_import ?? 0}
        gridExport={activeStepInfo?.grid_export ?? 0}
        netCost={activeStepInfo?.net_cost ?? 0}
        action={activeStepInfo?.action ?? 2}
      />

      {/* 3. CENTER LAYOUT: LIVE ANIME & BATTERY STATUS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <EnergyFlow
          solar={activeStepInfo?.solar_gen ?? 0}
          demand={activeStepInfo?.load_demand ?? 0}
          soc={activeStepInfo?.soc_after ?? 50}
          gridImport={activeStepInfo?.grid_import ?? 0}
          gridExport={activeStepInfo?.grid_export ?? 0}
          batteryCharge={activeStepInfo?.battery_charge ?? 0}
          batteryDischarge={activeStepInfo?.battery_discharge ?? 0}
          action={activeStepInfo?.action ?? 2}
        />

        <BatterySOC
          soc={activeStepInfo?.soc_after ?? 50}
          batteryCharge={activeStepInfo?.battery_charge ?? 0}
          batteryDischarge={activeStepInfo?.battery_discharge ?? 0}
          action={activeStepInfo?.action ?? 2}
        />
      </div>

      {/* 4. COCKPIT CONTROL PANEL */}
      <ControlPanel
        onTrain={handleTrain}
        onSimulate={handleSimulate}
        onReset={handleReset}
        isTraining={isTraining}
        isPlaying={isPlaying}
        onPlayToggle={handlePlayToggle}
        onStep={handleStep}
        onStop={handleStop}
        currentHour={currentHour}
        episodesTrained={agentStatus?.episodes_trained ?? 0}
        epsilon={agentStatus?.current_epsilon ?? 1.0}
      />

      {/* 5. HOURLY GRAPHS VISUALIZER */}
      <ChartsSection simulationData={simulationData} />
    </div>
  );
}
