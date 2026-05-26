# backend/app/utils/helpers.py

from typing import Dict, Any, List, Tuple
from app.simulation.environment import SmartGridEnv
from app.simulation.models import get_grid_price

class RuleBasedController:
    """
    Standard heuristic power manager designed as an industrial baseline:
    - Charge battery from grid during off-peak night pricing (22:00 - 06:00).
    - Discharge battery during peak pricing (16:00 - 20:00) if load exceeds solar.
    - Otherwise, hold battery in Auto-mode (solar feeds load, excess solar charges battery).
    """
    def choose_action(self, state_tuple: Tuple[int, float, float, float, float]) -> int:
        hour, soc, solar, load, price = state_tuple
        net_load = load - solar
        
        # 1. Cheap night-rate window: Charge battery up to 80%
        if (hour >= 22 or hour < 6) and soc < 0.80:
            return 0  # CHARGE
            
        # 2. Peak pricing window: Discharge battery to save costs if there is a deficit
        elif (16 <= hour < 20) and soc > 0.15 and net_load > 0:
            return 1  # DISCHARGE
            
        # 3. Else, auto-hold
        else:
            return 2  # HOLD / AUTO


def run_comparative_simulations(rl_agent, weather: str = "sunny", num_houses: int = 1) -> Dict[str, Any]:
    """
    Runs three distinct simulation scenarios over a 24-hour cycle:
    1. Grid Only (No battery, excess solar sold, deficit imported from grid)
    2. Rule-Based Controller (Industry standard heuristic battery control)
    3. Trained RL Agent (Optimized battery control)
    
    Compiles side-by-side performance statistics for the analytics frontend.
    """
    # ----------------------------------------------------
    # Baseline 1: Grid Only (No battery)
    # ----------------------------------------------------
    env_grid = SmartGridEnv(weather=weather, num_houses=num_houses)
    state = env_grid.reset()
    done = False
    grid_steps = []
    
    while not done:
        # Standard electrical feed (Action 2 behaves as grid direct in the absence of battery charge/discharge)
        # However, to simulate NO battery whatsoever, we force battery charge/discharge to 0
        state, reward, done, info = env_grid.step(2)
        # Overwrite SOC in info to represent no battery
        info["soc_before"] = 0.0
        info["soc_after"] = 0.0
        info["battery_charge"] = 0.0
        info["battery_discharge"] = 0.0
        # Re-verify grid import/export for pure net loads
        net_load = info["load_demand"] - info["solar_gen"]
        if net_load > 0:
            info["grid_import"] = net_load
            info["grid_export"] = 0.0
        else:
            info["grid_import"] = 0.0
            info["grid_export"] = -net_load
            
        info["cost"] = round(info["grid_import"] * info["grid_price"], 2)
        info["revenue"] = round(info["grid_export"] * 0.08, 2) # Feed in tariff
        info["net_cost"] = round(info["cost"] - info["revenue"], 2)
        grid_steps.append(info)
        
    grid_total_cost = sum(step["net_cost"] for step in grid_steps)
    grid_total_imported = sum(step["grid_import"] for step in grid_steps)
    grid_total_exported = sum(step["grid_export"] for step in grid_steps)
    grid_solar_used = sum(min(step["solar_gen"], step["load_demand"]) for step in grid_steps)

    # ----------------------------------------------------
    # Baseline 2: Rule-Based Controller
    # ----------------------------------------------------
    env_rule = SmartGridEnv(weather=weather, num_houses=num_houses)
    rb_controller = RuleBasedController()
    state = env_rule.reset()
    done = False
    rule_steps = []
    
    while not done:
        action = rb_controller.choose_action(state)
        next_state, reward, done, info = env_rule.step(action)
        rule_steps.append(info)
        state = next_state
        
    rule_total_cost = sum(step["net_cost"] for step in rule_steps)
    rule_total_imported = sum(step["grid_import"] for step in rule_steps)
    rule_total_exported = sum(step["grid_export"] for step in rule_steps)
    rule_solar_used = env_rule.solar_used

    # ----------------------------------------------------
    # Scenario 3: Trained RL Agent
    # ----------------------------------------------------
    env_rl = SmartGridEnv(weather=weather, num_houses=num_houses)
    state = env_rl.reset()
    done = False
    rl_steps = []
    
    while not done:
        # Act greedily (explore=False) during evaluation
        action = rl_agent.choose_action(state, explore=False)
        next_state, reward, done, info = env_rl.step(action)
        rl_steps.append(info)
        state = next_state
        
    rl_total_cost = sum(step["net_cost"] for step in rl_steps)
    rl_total_imported = sum(step["grid_import"] for step in rl_steps)
    rl_total_exported = sum(step["grid_export"] for step in rl_steps)
    rl_solar_used = env_rl.solar_used
    rl_total_reward = sum(step["reward"] for step in rl_steps)

    return {
        "metadata": {
            "weather": weather,
            "num_houses": num_houses
        },
        "grid_only": {
            "steps": grid_steps,
            "total_cost": round(grid_total_cost, 2),
            "total_imported_kwh": round(grid_total_imported, 2),
            "total_exported_kwh": round(grid_total_exported, 2),
            "solar_used_kwh": round(grid_solar_used, 2),
            "battery_wear_cycles": 0
        },
        "rule_based": {
            "steps": rule_steps,
            "total_cost": round(rule_total_cost, 2),
            "total_imported_kwh": round(rule_total_imported, 2),
            "total_exported_kwh": round(rule_total_exported, 2),
            "solar_used_kwh": round(rule_solar_used, 2),
            "battery_wear_cycles": round(env_rule.battery_charged_total / env_rule.capacity, 2)
        },
        "rl_agent": {
            "steps": rl_steps,
            "total_cost": round(rl_total_cost, 2),
            "total_imported_kwh": round(rl_total_imported, 2),
            "total_exported_kwh": round(rl_total_exported, 2),
            "solar_used_kwh": round(rl_solar_used, 2),
            "total_reward": round(rl_total_reward, 2),
            "battery_wear_cycles": round(env_rl.battery_charged_total / env_rl.capacity, 2)
        },
        "savings": {
            "rule_based_vs_grid": round(grid_total_cost - rule_total_cost, 2),
            "rl_vs_grid": round(grid_total_cost - rl_total_cost, 2),
            "rl_vs_rule_based": round(rule_total_cost - rl_total_cost, 2),
            "rl_cost_reduction_percent": round(((grid_total_cost - rl_total_cost) / max(0.01, grid_total_cost)) * 100, 1)
        }
    }
