// frontend/src/utils/api.ts

/**
 * API client to communicate with the FastAPI backend.
 * Uses standard fetch requests and provides TypeScript type safety.
 */

export const API_BASE_URL = "http://127.0.0.1:8000";

// Interface definitions for type safety
export interface AgentStatus {
  total_states: number;
  actions_per_state: number;
  q_table_size: number;
  non_zero_entries: number;
  table_exploration_coverage: number;
  current_epsilon: number;
  episodes_trained: number;
}

export interface StatusResponse {
  agent_status: AgentStatus;
  has_trained_history: boolean;
}

export interface SimulationStep {
  hour: number;
  weather: string;
  grid_price: number;
  solar_gen: number;
  load_demand: number;
  soc_before: number;
  soc_after: number;
  battery_charge: number;
  battery_discharge: number;
  grid_import: number;
  grid_export: number;
  cost: number;
  revenue: number;
  net_cost: number;
  action: number;
  reward: number;
}

export interface ScenarioResult {
  steps: SimulationStep[];
  total_cost: number;
  total_imported_kwh: number;
  total_exported_kwh: number;
  solar_used_kwh: number;
  battery_wear_cycles: number;
  total_reward?: number;
}

export interface ComparativeSimResponse {
  metadata: {
    weather: string;
    num_houses: number;
  };
  grid_only: ScenarioResult;
  rule_based: ScenarioResult;
  rl_agent: ScenarioResult;
  savings: {
    rule_based_vs_grid: number;
    rl_vs_grid: number;
    rl_vs_rule_based: number;
    rl_cost_reduction_percent: number;
  };
}

export interface TrainingHistory {
  episodes: number[];
  rewards: number[];
  costs: number[];
  epsilons: number[];
}

export interface QHeatmapEntry {
  hour: number;
  soc_bin: number;
  soc_label: string;
  charge_q: number;
  discharge_q: number;
  hold_q: number;
  preferred_action: number; // 0: charge, 1: discharge, 2: hold, -1: unlearned
}

export interface MetricsResponse {
  history: TrainingHistory;
  q_heatmap: QHeatmapEntry[];
}

export interface TrainResponse {
  message: string;
  total_trained: number;
  final_epsilon: number;
  average_reward_recent: number;
  new_metrics: TrainingHistory;
}

// ==========================================
// API Helper Calls
// ==========================================

export async function fetchStatus(): Promise<StatusResponse> {
  const response = await fetch(`${API_BASE_URL}/api/status`);
  if (!response.ok) {
    throw new Error(`Failed to fetch status: ${response.statusText}`);
  }
  return response.json();
}

export async function resetRLAgent(): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/reset`, {
    method: "POST",
  });
  if (!response.ok) {
    throw new Error(`Failed to reset RL agent: ${response.statusText}`);
  }
  return response.json();
}

export async function trainRLAgent(
  episodes: number,
  learningRate: number,
  discountFactor: number,
  epsilonDecay: number,
  numHouses: number
): Promise<TrainResponse> {
  const response = await fetch(`${API_BASE_URL}/api/train`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      episodes,
      learning_rate: learningRate,
      discount_factor: discountFactor,
      epsilon_decay: epsilonDecay,
      num_houses: numHouses,
    }),
  });
  
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.detail || `Failed during training: ${response.statusText}`);
  }
  return response.json();
}

export async function runSimulation(
  weather: string,
  numHouses: number
): Promise<ComparativeSimResponse> {
  const response = await fetch(`${API_BASE_URL}/api/simulate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      weather,
      num_houses: numHouses,
    }),
  });
  
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.detail || `Failed during simulation: ${response.statusText}`);
  }
  return response.json();
}

export async function fetchMetrics(): Promise<MetricsResponse> {
  const response = await fetch(`${API_BASE_URL}/api/metrics`);
  if (!response.ok) {
    throw new Error(`Failed to fetch metrics: ${response.statusText}`);
  }
  return response.json();
}
