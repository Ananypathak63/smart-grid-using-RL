# backend/app/simulation/models.py

import math
import random
from typing import Dict, Any
from app.config import (
    PRICE_OFF_PEAK, PRICE_SHOULDER, PRICE_PEAK,
    WEATHER_FACTORS
)

def get_grid_price(hour: int) -> float:
    """
    Returns the electricity price ($/kWh) based on a Time-of-Use (TOU) schedule.
    - Off-Peak: 22:00 to 05:59 ($0.12/kWh)
    - Shoulder: 06:00 to 15:59, 20:00 to 21:59 ($0.22/kWh)
    - Peak: 16:00 to 19:59 ($0.45/kWh)
    """
    if 16 <= hour < 20:
        return PRICE_PEAK
    elif (6 <= hour < 16) or (20 <= hour < 22):
        return PRICE_SHOULDER
    else:
        return PRICE_OFF_PEAK

def get_price_tier(price: float) -> int:
    """
    Discretizes the grid price into 3 tiers:
    - 0: Cheap (Off-Peak)
    - 1: Medium (Shoulder)
    - 2: Expensive (Peak)
    """
    if price == PRICE_PEAK:
        return 2
    elif price == PRICE_SHOULDER:
        return 1
    else:
        return 0

def generate_solar_generation(hour: int, weather: str = "sunny") -> float:
    """
    Generates solar power output (in kW) based on the hour of the day and weather.
    Uses a sine curve representing sunlight intensity, peaking at 13:00 (1:00 PM).
    """
    weather = weather.lower()
    if weather not in WEATHER_FACTORS:
        weather = "sunny"
    
    # Solar generation only occurs between sunrise (06:00) and sunset (18:00)
    if 6 <= hour <= 18:
        # Peak generation capacity is 5.0 kW under ideal conditions
        peak_capacity = 5.0
        
        # Calculate sinusoidal profile peaking at hour 13
        # Sin argument goes from 0 to pi between hour 6 and 18
        progress = (hour - 6) / 12.0
        sin_factor = math.sin(progress * math.pi)
        
        # Apply weather multiplier
        weather_multiplier = WEATHER_FACTORS[weather]
        
        # Add slight random fluctuation (+/- 5%) to make it look realistic
        noise = random.uniform(0.95, 1.05)
        
        solar_power = peak_capacity * sin_factor * weather_multiplier * noise
        return round(max(0.0, solar_power), 2)
    
    return 0.0

def generate_residential_load(hour: int, num_houses: int = 1) -> float:
    """
    Generates standard residential household demand (in kW) with a double-peak curve:
    - Morning spike (07:00 - 09:00) as occupants wake up, use water heaters, appliances.
    - Evening peak (17:00 - 21:00) as occupants return home, turn on TVs, lighting, HVAC.
    - Low base load at night.
    
    Can scale linearly to support multiple houses.
    """
    # Base load varies between 0.5 kW and 1.2 kW per house
    base_load = 0.8
    
    # Morning peak curve around hour 8
    morning_peak = 0.0
    if 6 <= hour <= 10:
        # Peak magnitude is ~1.5 kW above base load
        morning_peak = 1.5 * math.exp(-((hour - 8.0) ** 2) / 1.5)
        
    # Evening peak curve around hour 19 (7:00 PM)
    evening_peak = 0.0
    if 16 <= hour <= 22:
        # Peak magnitude is ~3.0 kW above base load
        evening_peak = 3.0 * math.exp(-((hour - 19.0) ** 2) / 2.0)
        
    # Add random residential load noise (appliances cycling on/off)
    # +/- 15% random deviation
    noise = random.uniform(0.85, 1.15)
    
    single_house_load = (base_load + morning_peak + evening_peak) * noise
    total_load = single_house_load * num_houses
    
    return round(max(0.2 * num_houses, total_load), 2)

def get_simulation_profile_24h(weather: str = "sunny", num_houses: int = 1) -> list:
    """
    Generates a 24-hour profile of price, solar, and load curves.
    Useful for displaying default simulation baselines.
    """
    profile = []
    for hour in range(24):
        price = get_grid_price(hour)
        solar = generate_solar_generation(hour, weather)
        load = generate_residential_load(hour, num_houses)
        profile.append({
            "hour": hour,
            "grid_price": price,
            "solar_gen": solar,
            "load_demand": load
        })
    return profile
