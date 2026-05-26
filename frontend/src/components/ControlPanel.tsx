// frontend/src/components/ControlPanel.tsx

import React, { useState } from "react";
import { Play, Pause, RotateCcw, ArrowRight, BrainCircuit, RefreshCw, Sun, CloudRain, Cloud } from "lucide-react";

interface ControlPanelProps {
  onTrain: (episodes: number, alpha: number, gamma: number, houses: number) => Promise<void>;
  onSimulate: (weather: string, houses: number) => Promise<void>;
  onReset: () => Promise<void>;
  
  // Playback states
  isTraining: boolean;
  isPlaying: boolean;
  onPlayToggle: () => void;
  onStep: () => void;
  onStop: () => void;
  currentHour: number;
  episodesTrained: number;
  epsilon: number;
}

export default function ControlPanel({
  onTrain,
  onSimulate,
  onReset,
  isTraining,
  isPlaying,
  onPlayToggle,
  onStep,
  onStop,
  currentHour,
  episodesTrained,
  epsilon,
}: ControlPanelProps) {
  // Local state for forms
  const [episodes, setEpisodes] = useState(2000);
  const [alpha, setAlpha] = useState(0.1);
  const [gamma, setGamma] = useState(0.95);
  const [houses, setHouses] = useState(1);
  
  const [simWeather, setSimWeather] = useState("sunny");
  const [simHouses, setSimHouses] = useState(1);
  
  const [isResetting, setIsResetting] = useState(false);

  const handleTrainClick = async (e: React.FormEvent) => {
    e.preventDefault();
    await onTrain(episodes, alpha, gamma, houses);
  };

  const handleSimulateClick = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSimulate(simWeather, simHouses);
  };

  const handleResetClick = async () => {
    if (window.confirm("Are you sure you want to wipe the agent's Q-table? This deletes all learned scheduling behaviors.")) {
      setIsResetting(true);
      await onReset();
      setIsResetting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* 1. RL TRAINING CONTROL */}
      <div className="glass-card rounded-3xl p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <BrainCircuit className="text-energy-accent" size={22} />
            <h3 className="text-white font-bold text-base">Reinforcement Learning Training</h3>
          </div>
          <p className="text-gray-400 text-xs mt-1">Train the Q-table agent by simulating multiple days</p>
        </div>

        <form onSubmit={handleTrainClick} className="mt-4 space-y-3.5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-gray-400 text-[10px] font-semibold uppercase block mb-1">Episodes</label>
              <select
                value={episodes}
                onChange={(e) => setEpisodes(Number(e.target.value))}
                disabled={isTraining || isPlaying}
                className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-energy-accent"
              >
                <option value={500}>500 Days</option>
                <option value={1000}>1000 Days</option>
                <option value={2000}>2000 Days</option>
                <option value={5000}>5000 Days</option>
              </select>
            </div>
            <div>
              <label className="text-gray-400 text-[10px] font-semibold uppercase block mb-1">Grid Sizing</label>
              <select
                value={houses}
                onChange={(e) => setHouses(Number(e.target.value))}
                disabled={isTraining || isPlaying}
                className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-energy-accent"
              >
                <option value={1}>1 House</option>
                <option value={3}>3 Houses</option>
                <option value={5}>5 Houses</option>
                <option value={10}>10 Houses</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-400">Learning Rate (Alpha: {alpha})</span>
              <span className="text-gray-500 font-tech">Speed</span>
            </div>
            <input
              type="range"
              min="0.01"
              max="0.5"
              step="0.01"
              value={alpha}
              onChange={(e) => setAlpha(Number(e.target.value))}
              disabled={isTraining || isPlaying}
              className="w-full accent-energy-accent bg-slate-900 rounded-lg appearance-none h-1 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-400">Discount Factor (Gamma: {gamma})</span>
              <span className="text-gray-500 font-tech">Future Value</span>
            </div>
            <input
              type="range"
              min="0.80"
              max="0.99"
              step="0.01"
              value={gamma}
              onChange={(e) => setGamma(Number(e.target.value))}
              disabled={isTraining || isPlaying}
              className="w-full accent-energy-accent bg-slate-900 rounded-lg appearance-none h-1 cursor-pointer"
            />
          </div>

          <button
            type="submit"
            disabled={isTraining || isPlaying}
            className={`w-full py-2.5 rounded-xl font-semibold text-xs transition-all duration-300 flex items-center justify-center space-x-2 ${
              isTraining
                ? "bg-slate-800 text-gray-500 cursor-not-allowed"
                : "bg-gradient-to-r from-energy-accent to-indigo-600 hover:from-energy-accent hover:to-indigo-500 text-white shadow-[0_0_15px_rgba(139,92,246,0.3)]"
            }`}
          >
            {isTraining ? (
              <>
                <RefreshCw size={14} className="animate-spin" />
                <span>TRAINING RL MODEL...</span>
              </>
            ) : (
              <>
                <BrainCircuit size={14} />
                <span>TRAIN SMART GRID AGENT</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* 2. LIVE SIMULATION ENVIRONMENT Dials */}
      <div className="glass-card rounded-3xl p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <Sun className="text-energy-solar" size={22} />
            <h3 className="text-white font-bold text-base">Grid Environment Testbed</h3>
          </div>
          <p className="text-gray-400 text-xs mt-1">Configure parameters and compile comparative analytics</p>
        </div>

        <form onSubmit={handleSimulateClick} className="mt-4 space-y-4">
          <div>
            <label className="text-gray-400 text-[10px] font-semibold uppercase block mb-1">Simulate Weather</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { name: "sunny", icon: <Sun size={14} />, label: "Sunny" },
                { name: "cloudy", icon: <Cloud size={14} />, label: "Cloudy" },
                { name: "rainy", icon: <CloudRain size={14} />, label: "Rainy" },
              ].map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setSimWeather(item.name)}
                  disabled={isTraining || isPlaying}
                  className={`py-2 rounded-xl flex flex-col items-center justify-center space-y-1 border text-xs font-medium transition-all ${
                    simWeather === item.name
                      ? "border-energy-solar bg-energy-solar/10 text-energy-solar"
                      : "border-white/5 bg-slate-950/50 text-gray-400 hover:border-white/10"
                  }`}
                >
                  {item.icon}
                  <span className="text-[10px]">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-gray-400 text-[10px] font-semibold uppercase block mb-1">Residential Sizing</label>
            <select
              value={simHouses}
              onChange={(e) => setSimHouses(Number(e.target.value))}
              disabled={isTraining || isPlaying}
              className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-2 text-xs text-white outline-none focus:border-energy-solar"
            >
              <option value={1}>Single-Family House</option>
              <option value={3}>Small Residential Block (3 Homes)</option>
              <option value={5}>Medium Neighborhood (5 Homes)</option>
              <option value={10}>Large Smart Housing Co-op (10 Homes)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={isTraining || isPlaying}
            className="w-full bg-gradient-to-r from-energy-solar to-amber-600 hover:from-energy-solar hover:to-amber-500 text-white font-semibold text-xs py-2.5 rounded-xl transition-all duration-300 shadow-[0_0_15px_rgba(245,158,11,0.2)] flex items-center justify-center space-x-1.5"
          >
            <span>COMPILE SIDE-BY-SIDE ANALYTICS</span>
          </button>
        </form>
      </div>

      {/* 3. SIMULATOR TIMELINE & CONTROLS */}
      <div className="glass-card rounded-3xl p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-white font-bold text-base">Timeline Controller</h3>
            <span className="text-[10px] font-tech bg-white/5 border border-white/10 px-2 py-0.5 rounded text-gray-300">
              Hour: {currentHour}/23
            </span>
          </div>
          <p className="text-gray-400 text-xs mt-1">Play, pause, or step hourly through the simulated cycle</p>
        </div>

        {/* Hour Timeline visualization slider */}
        <div className="mt-4 bg-slate-950 rounded-2xl p-4 border border-white/5 flex flex-col justify-between space-y-4">
          {/* Visual dots */}
          <div className="flex justify-between items-center px-1">
            {Array.from({ length: 24 }).map((_, i) => (
              <span
                key={i}
                className={`w-1 h-3 rounded-full transition-all ${
                  i === currentHour
                    ? "bg-energy-solar scale-150 h-5"
                    : i < currentHour
                    ? "bg-slate-700"
                    : "bg-slate-800"
                }`}
              />
            ))}
          </div>

          {/* Interactive buttons */}
          <div className="flex justify-center items-center space-x-3">
            <button
              onClick={onStop}
              title="Reset Timeline"
              className="p-2 bg-slate-900 border border-white/5 hover:border-white/10 hover:bg-slate-800 text-gray-300 rounded-xl transition"
            >
              <RotateCcw size={16} />
            </button>

            <button
              onClick={onPlayToggle}
              disabled={isTraining}
              className={`p-3 rounded-2xl flex items-center justify-center transition-all ${
                isPlaying
                  ? "bg-energy-load hover:bg-red-500 text-white"
                  : "bg-energy-battery hover:bg-emerald-400 text-white shadow-[0_0_15px_rgba(16,185,129,0.3)]"
              }`}
            >
              {isPlaying ? <Pause size={20} /> : <Play size={20} className="ml-0.5" />}
            </button>

            <button
              onClick={onStep}
              disabled={isTraining || isPlaying || currentHour >= 23}
              title="Step Hour"
              className={`p-2 bg-slate-900 border border-white/5 hover:border-white/10 hover:bg-slate-800 text-gray-300 rounded-xl transition ${
                currentHour >= 23 ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              <ArrowRight size={16} />
            </button>
          </div>
        </div>

        {/* Live Controller metadata */}
        <div className="border-t border-white/5 pt-3 flex justify-between items-center text-xs text-gray-400">
          <div>
            <span>RL Trained:</span>
            <span className="text-white font-tech font-bold ml-1">{episodesTrained} d</span>
          </div>
          <div>
            <span>Exploration (Eps):</span>
            <span className="text-white font-tech font-bold ml-1">{(epsilon * 100).toFixed(0)}%</span>
          </div>
          <div>
            <button
              onClick={handleResetClick}
              disabled={isTraining || isPlaying || isResetting}
              className="text-red-400 hover:text-red-300 font-semibold transition"
            >
              Reset Q-Table
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
