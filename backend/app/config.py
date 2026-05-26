# backend/app/config.py

"""
Configuration file containing constants, electrical specifications,
pricing profiles, and default reinforcement learning hyperparameters.
This file ensures consistency across the simulation and the agent.
"""

# ==========================================
# Electrical & Battery Specifications
# ==========================================
BATTERY_CAPACITY_KWH = 10.0      # Total energy storage capacity of the battery
MAX_CHARGE_RATE_KW = 3.0        # Maximum power that can be pushed into the battery per hour
MAX_DISCHARGE_RATE_KW = 3.0     # Maximum power that can be drawn from the battery per hour
ROUND_TRIP_EFFICIENCY = 0.90    # Charge/discharge efficiency (90%)
SELF_DISCHARGE_RATE = 0.002      # Battery loses 0.2% of its energy per hour when idle
INITIAL_SOC = 0.5               # Initial State of Charge (50% full)

# Minimum/Maximum Battery bounds to prevent degradation
MIN_SOC = 0.10                  # Do not drain below 10%
MAX_SOC = 0.95                  # Do not charge above 95%

# ==========================================
# Pricing Tiers (USD per kWh)
# ==========================================
# Peak-pricing profile mimicking modern Time-Of-Use (TOU) rates
PRICE_OFF_PEAK = 0.12     # Cheap electricity (Night: 22:00 - 06:00)
PRICE_SHOULDER = 0.22     # Standard rate (Morning/Day: 06:00 - 16:00, Late Night: 20:00 - 22:00)
PRICE_PEAK = 0.45         # Expensive rate (Evening Peak: 16:00 - 20:00)

# Feed-in Tariff (Price paid to house for exporting solar power to the grid)
# Usually lower than purchase price to discourage pure grid farming
GRID_SELL_PRICE_KWH = 0.08  # Flat credit of $0.08 per kWh exported

# ==========================================
# Weather Multipliers
# ==========================================
# Affects solar panel generation efficiency
WEATHER_FACTORS = {
    "sunny": 1.0,      # Perfect generation conditions
    "cloudy": 0.4,     # Diffuse sunlight, medium generation
    "rainy": 0.1       # Heavy clouds, minimal generation
}

# ==========================================
# Reinforcement Learning Defaults
# ==========================================
DEFAULT_EPISODES = 2000          # Default number of training runs
DEFAULT_LEARNING_RATE = 0.1      # Q-learning Alpha
DEFAULT_DISCOUNT_FACTOR = 0.95   # Q-learning Gamma (values future rewards highly)
DEFAULT_EPSILON_START = 1.0      # Initial exploration probability
DEFAULT_EPSILON_DECAY = 0.998    # Exploration decay rate per episode
DEFAULT_EPSILON_MIN = 0.01       # Minimum exploration probability
