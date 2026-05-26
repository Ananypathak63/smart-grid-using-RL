# backend/app/simulation/environment.py

from typing import Dict, Any, Tuple
import math
from app.config import (
    BATTERY_CAPACITY_KWH, MAX_CHARGE_RATE_KW, MAX_DISCHARGE_RATE_KW,
    ROUND_TRIP_EFFICIENCY, SELF_DISCHARGE_RATE, MIN_SOC, MAX_SOC,
    INITIAL_SOC, GRID_SELL_PRICE_KWH
)
from app.simulation.models import (
    get_grid_price, generate_solar_generation, generate_residential_load,
    get_price_tier
)

class SmartGridEnv:
    """
    Simulates a smart grid home power network.
    Manages states (hour, solar, demand, price, battery SOC) and applies
    actions to simulate power distribution, costs, and battery physics.
    """
    def __init__(self, weather: str = "sunny", num_houses: int = 1):
        self.weather = weather
        self.num_houses = num_houses
        self.capacity = BATTERY_CAPACITY_KWH
        self.reset()

    def reset(self) -> Tuple[int, float, float, float]:
        """
        Resets the environment for a new 24-hour simulation cycle (one episode).
        Returns the initial state variables: (hour, SOC, solar, load, price).
        """
        self.hour = 0
        self.soc = INITIAL_SOC  # Start at 50% SOC (5.0 kWh)
        
        # Load initial hourly readings
        self.solar = generate_solar_generation(self.hour, self.weather)
        self.load = generate_residential_load(self.hour, self.num_houses)
        self.price = get_grid_price(self.hour)
        
        # Cumulative tracking metrics
        self.total_cost = 0.0
        self.total_revenue = 0.0
        self.grid_energy_imported = 0.0
        self.grid_energy_exported = 0.0
        self.solar_wasted = 0.0
        self.solar_used = 0.0
        self.battery_charged_total = 0.0
        self.battery_discharged_total = 0.0
        self.consecutive_switching_penalty = 0.0
        self.last_action = -1
        
        return self.hour, self.soc, self.solar, self.load, self.price

    def step(self, action: int) -> Tuple[Tuple[int, float, float, float], float, bool, Dict[str, Any]]:
        """
        Advances the simulation by 1 hour based on the action selected.
        
        Action Space:
        - 0: CHARGE (Store excess solar or buy grid electricity to fill battery)
        - 1: DISCHARGE (Use battery capacity to supply household load, avoiding grid purchase)
        - 2: HOLD/AUTO (Idle battery, standard flow: excess solar goes to battery first, then sold)
        
        Returns:
            next_state: (hour, soc, solar, load, price)
            reward: float
            done: bool
            info: dict (detailed power flow values for visualization)
        """
        # Save old SOC for physics tracking
        old_soc = self.soc
        
        # 1. Physics Calculations: Available energy bounds
        current_energy = self.soc * self.capacity
        max_energy = MAX_SOC * self.capacity
        min_energy = MIN_SOC * self.capacity
        
        charge_limit = max(0.0, max_energy - current_energy)
        discharge_limit = max(0.0, current_energy - min_energy)

        # Power flow variables
        battery_charge = 0.0
        battery_discharge = 0.0
        grid_import = 0.0
        grid_export = 0.0
        
        net_load = self.load - self.solar

        # 2. Execute Actions
        if action == 0:  # CHARGE
            # Charge limit based on hourly rate
            max_hourly_charge = MAX_CHARGE_RATE_KW
            # Actual capacity space left in the battery chemistry (accounting for efficiency)
            capacity_space = charge_limit / ROUND_TRIP_EFFICIENCY
            desired_charge = min(max_hourly_charge, capacity_space)

            if net_load < 0:  # Excess solar available
                excess_solar = -net_load
                # Use excess solar to charge first
                solar_to_battery = min(desired_charge, excess_solar)
                battery_charge += solar_to_battery
                
                # If battery still has room, import the rest from grid
                remaining_charge_needed = desired_charge - solar_to_battery
                if remaining_charge_needed > 0:
                    battery_charge += remaining_charge_needed
                    grid_import += remaining_charge_needed
                
                # Excess solar that didn't go to battery is sold to grid
                remaining_excess_solar = excess_solar - solar_to_battery
                grid_export += remaining_excess_solar
                self.solar_used += (self.load + solar_to_battery)
            else:  # Deficit: load > solar
                # All solar goes to load. Grid supplies load deficit + battery charging
                grid_import += net_load + desired_charge
                battery_charge += desired_charge
                self.solar_used += self.solar

        elif action == 1:  # DISCHARGE
            # Discharge limit based on hourly rate
            max_hourly_discharge = MAX_DISCHARGE_RATE_KW
            # Actual energy we can pull from chemistry (accounting for efficiency)
            energy_available = discharge_limit * ROUND_TRIP_EFFICIENCY
            desired_discharge = min(max_hourly_discharge, energy_available)

            if net_load > 0:  # Deficit exists
                # Discharge battery to meet the deficit
                battery_discharge += min(desired_discharge, net_load)
                grid_import += max(0.0, net_load - battery_discharge)
                self.solar_used += self.solar
            else:  # Excess solar: no need to discharge battery
                # Excess solar satisfies load, and remainder is exported to grid
                grid_export += -net_load
                self.solar_used += self.load

        else:  # Action 2: HOLD / AUTO (Idle or Auto-charge from excess solar only)
            # Battery does not charge from Grid. But it will absorb excess solar automatically
            if net_load < 0:  # Excess solar available
                excess_solar = -net_load
                capacity_space = charge_limit / ROUND_TRIP_EFFICIENCY
                solar_to_battery = min(MAX_CHARGE_RATE_KW, capacity_space, excess_solar)
                battery_charge += solar_to_battery
                
                # Any remaining solar is sold
                grid_export += (excess_solar - solar_to_battery)
                self.solar_used += (self.load + solar_to_battery)
            else:  # Deficit: entire deficit is imported from grid
                grid_import += net_load
                self.solar_used += self.solar

        # 3. Update Battery SOC (Apply physics with round-trip efficiency)
        if battery_charge > 0:
            energy_stored = battery_charge * ROUND_TRIP_EFFICIENCY
            new_energy = current_energy + energy_stored
            self.soc = min(MAX_SOC, new_energy / self.capacity)
            self.battery_charged_total += battery_charge
        elif battery_discharge > 0:
            energy_drawn = battery_discharge / ROUND_TRIP_EFFICIENCY
            new_energy = current_energy - energy_drawn
            self.soc = max(MIN_SOC, new_energy / self.capacity)
            self.battery_discharged_total += battery_discharge

        # Apply battery self-discharge (constant loss over time)
        self.soc = max(MIN_SOC, self.soc - SELF_DISCHARGE_RATE)

        # 4. Financial Calculations
        step_cost = grid_import * self.price
        step_revenue = grid_export * GRID_SELL_PRICE_KWH
        net_step_cost = step_cost - step_revenue

        self.total_cost += step_cost
        self.total_revenue += step_revenue
        self.grid_energy_imported += grid_import
        self.grid_energy_exported += grid_export

        # 5. Reward Design
        # Reward components:
        # A) Financial penalty (directly proportional to grid net costs)
        cost_penalty = net_step_cost
        
        # B) Grid reliance penalty during peak times (peak prices)
        peak_reliance_penalty = 0.0
        if self.price == get_grid_price(18) and grid_import > 0: # evening peak hour price comparison
            peak_reliance_penalty = 0.3 * grid_import * self.price

        # C) Battery degradation prevention penalty (punish low SOC)
        soc_health_penalty = 0.0
        if self.soc < 0.20:
            soc_health_penalty = 0.5 * (0.20 - self.soc)  # Small penalty for running low
        if self.soc <= MIN_SOC:
            soc_health_penalty += 2.0  # Heavy penalty for hitting absolute bottom

        # D) Wasted solar penalty (penalize exporting too cheap when we could store)
        # Exporting is okay, but if battery SOC is low during sunny times, we should have charged!
        solar_waste_penalty = 0.0
        if grid_export > 0 and self.soc < 0.60:
            solar_waste_penalty = 0.1 * grid_export

        # E) Rapid action toggle penalty
        # Toggling from charge (0) to discharge (1) consecutively degrades battery cycles
        toggle_penalty = 0.0
        if (self.last_action == 0 and action == 1) or (self.last_action == 1 and action == 0):
            toggle_penalty = 0.25

        # Compute total negative reward (costs and penalties) and positive rewards
        reward = -(cost_penalty * 1.5 + peak_reliance_penalty + soc_health_penalty + solar_waste_penalty + toggle_penalty)
        
        # Keep track of last action
        self.last_action = action

        # 6. Advance Time
        self.hour += 1
        done = (self.hour >= 24)

        # Load environmental readings for the next step (if not done)
        if not done:
            self.solar = generate_solar_generation(self.hour, self.weather)
            self.load = generate_residential_load(self.hour, self.num_houses)
            self.price = get_grid_price(self.hour)
        
        # Assemble info packet for dashboard and stats
        info = {
            "hour": self.hour - 1, # Return the hour the action was applied
            "weather": self.weather,
            "grid_price": round(self.price, 3),
            "solar_gen": round(generate_solar_generation(self.hour - 1, self.weather), 2),
            "load_demand": round(generate_residential_load(self.hour - 1, self.num_houses), 2),
            "soc_before": round(old_soc * 100, 1),
            "soc_after": round(self.soc * 100, 1),
            "battery_charge": round(battery_charge, 2),
            "battery_discharge": round(battery_discharge, 2),
            "grid_import": round(grid_import, 2),
            "grid_export": round(grid_export, 2),
            "cost": round(step_cost, 2),
            "revenue": round(step_revenue, 2),
            "net_cost": round(net_step_cost, 2),
            "action": action,
            "reward": round(reward, 3)
        }

        next_state = (self.hour, self.soc, self.solar, self.load, self.price)
        return next_state, reward, done, info
