# backend/app/rl/agent.py

import random
import numpy as np
from typing import Tuple, Dict, Any, List
from app.config import (
    DEFAULT_LEARNING_RATE, DEFAULT_DISCOUNT_FACTOR,
    DEFAULT_EPSILON_START, DEFAULT_EPSILON_DECAY, DEFAULT_EPSILON_MIN
)
from app.simulation.models import get_price_tier

class QLearningAgent:
    """
    Q-Learning agent designed to optimize smart grid battery control.
    Uses a multi-dimensional Q-table of size (24 x 5 x 3 x 3 x 3) representing:
    - 24 hours of the day
    - 5 battery state-of-charge bins
    - 3 net load bins (Excess Solar, Balanced, Deficit)
    - 3 pricing tiers (Low, Medium, High)
    - 3 actions (Charge, Discharge, Hold)
    """
    def __init__(
        self,
        alpha: float = DEFAULT_LEARNING_RATE,
        gamma: float = DEFAULT_DISCOUNT_FACTOR,
        epsilon: float = DEFAULT_EPSILON_START,
        epsilon_decay: float = DEFAULT_EPSILON_DECAY,
        epsilon_min: float = DEFAULT_EPSILON_MIN
    ):
        self.alpha = alpha                # Learning Rate
        self.gamma = gamma                # Discount Factor
        self.epsilon = epsilon            # Exploration Probability
        self.epsilon_decay = epsilon_decay
        self.epsilon_min = epsilon_min
        
        # Dimensions of state space: Hour (24), SOC Bins (5), Net Load Bins (3), Price Bins (3)
        self.state_shape = (24, 5, 3, 3)
        self.num_actions = 3
        
        # Initialize Q-table with zeros
        self.q_table = np.zeros(self.state_shape + (self.num_actions,))
        
        # Track training status
        self.total_episodes_trained = 0

    def discretize_state(self, hour: int, soc: float, solar: float, load: float, price: float) -> Tuple[int, int, int, int]:
        """
        Discretizes the continuous environment variables into integer bins:
        
        1. Hour: 0 - 23 (already discrete)
        
        2. SOC Bins (5 categories):
           - 0: Very Low (< 20%)
           - 1: Low (20% - 40%)
           - 2: Medium (40% - 60%)
           - 3: High (60% - 80%)
           - 4: Full/Near-Full (>= 80%)
           
        3. Net Load (Demand - Solar) (3 categories):
           - 0: Excess Solar (Net Load < -0.5 kW)
           - 1: Balanced (-0.5 kW <= Net Load <= 0.5 kW)
           - 2: Deficit (Net Load > 0.5 kW)
           
        4. Price Bins (3 categories):
           - 0: Cheap Grid Price
           - 1: Medium Grid Price
           - 2: Expensive Grid Price
        """
        # Hour bin
        hour_bin = min(23, max(0, int(hour)))
        
        # SOC bin
        if soc < 0.20:
            soc_bin = 0
        elif soc < 0.40:
            soc_bin = 1
        elif soc < 0.60:
            soc_bin = 2
        elif soc < 0.80:
            soc_bin = 3
        else:
            soc_bin = 4
            
        # Net Load bin
        net_load = load - solar
        if net_load < -0.5:
            net_load_bin = 0  # Excess solar (we have power to spare/store)
        elif net_load <= 0.5:
            net_load_bin = 1  # Balanced load
        else:
            net_load_bin = 2  # Deficit (grid must supply if battery is idle)
            
        # Price bin
        price_bin = get_price_tier(price)
        
        return hour_bin, soc_bin, net_load_bin, price_bin

    def choose_action(self, state_tuple: Tuple[int, float, float, float, float], explore: bool = True) -> int:
        """
        Selects an action using the Epsilon-Greedy policy:
        - If explore=True, acts randomly with probability epsilon.
        - Otherwise, acts greedily selecting the best known Q-value.
        """
        hour, soc, solar, load, price = state_tuple
        h_bin, s_bin, n_bin, p_bin = self.discretize_state(hour, soc, solar, load, price)
        
        # Epsilon-greedy exploration
        if explore and (random.random() < self.epsilon):
            return random.randint(0, self.num_actions - 1)
        
        # Exploitation: find the action with the maximum Q-value
        q_values = self.q_table[h_bin, s_bin, n_bin, p_bin]
        
        # If Q-values are identical, pick randomly to avoid biased choice of index 0
        if np.all(q_values == q_values[0]):
            return random.randint(0, self.num_actions - 1)
            
        return int(np.argmax(q_values))

    def learn(
        self, 
        state_tuple: Tuple[int, float, float, float, float], 
        action: int, 
        reward: float, 
        next_state_tuple: Tuple[int, float, float, float, float]
    ) -> float:
        """
        Updates the Q-table using the Bellman equation:
        Q(s,a) = Q(s,a) + alpha * [R + gamma * max_a(Q(s', a')) - Q(s,a)]
        
        Returns the Q-value update difference (for tracking loss).
        """
        # Discretize current state
        h, s, n, p = self.discretize_state(*state_tuple)
        
        # Discretize next state
        h_next, s_next, n_next, p_next = self.discretize_state(*next_state_tuple)
        
        # Get maximum Q-value for next state
        max_q_next = np.max(self.q_table[h_next, s_next, n_next, p_next])
        
        # Calculate Temporal Difference (TD) target and error
        old_q = self.q_table[h, s, n, p, action]
        td_target = reward + self.gamma * max_q_next
        td_error = td_target - old_q
        
        # Perform update
        self.q_table[h, s, n, p, action] += self.alpha * td_error
        
        return abs(self.alpha * td_error)

    def decay_epsilon(self):
        """
        Decays exploration rate epsilon slowly until it reaches the minimum threshold.
        """
        self.epsilon = max(self.epsilon_min, self.epsilon * self.epsilon_decay)

    def get_summary(self) -> Dict[str, Any]:
        """
        Returns a high-level summary of the Q-table's state.
        Helps check if the model is active and has learned anything.
        """
        non_zero_elements = np.count_nonzero(self.q_table)
        total_elements = self.q_table.size
        coverage_percent = (non_zero_elements / total_elements) * 100
        
        return {
            "total_states": int(np.prod(self.state_shape)),
            "actions_per_state": self.num_actions,
            "q_table_size": total_elements,
            "non_zero_entries": int(non_zero_elements),
            "table_exploration_coverage": round(coverage_percent, 2),
            "current_epsilon": round(self.epsilon, 4),
            "episodes_trained": self.total_episodes_trained
        }

    def get_q_heatmap_data(self) -> List[Dict[str, Any]]:
        """
        Aggregates Q-table data for the UI Heatmap.
        Returns average Q-values per action aggregated across the Hour of the Day (0-23)
        and Battery SOC state (0-4), helping visualize the learned energy policy.
        """
        heatmap = []
        for h in range(24):
            for s in range(5):
                # Average Q-values across net load and price tiers for this hour and SOC
                q_vals_slice = self.q_table[h, s, :, :, :] # Shape: (3, 3, 3) -> (NetLoad, Price, Actions)
                avg_q_actions = np.mean(q_vals_slice, axis=(0, 1)) # Shape: (3,)
                
                # Preferred action
                pref_action = int(np.argmax(avg_q_actions))
                if np.all(avg_q_actions == 0.0):
                    pref_action = -1 # Unlearned state
                
                soc_labels = ["0-20%", "20-40%", "40-60%", "60-80%", "80-100%"]
                heatmap.append({
                    "hour": h,
                    "soc_bin": s,
                    "soc_label": soc_labels[s],
                    "charge_q": round(float(avg_q_actions[0]), 3),
                    "discharge_q": round(float(avg_q_actions[1]), 3),
                    "hold_q": round(float(avg_q_actions[2]), 3),
                    "preferred_action": pref_action
                })
        return heatmap
