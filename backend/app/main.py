# backend/app/main.py

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import random
from typing import Dict, Any, List, Optional

from app.rl.agent import QLearningAgent
from app.simulation.environment import SmartGridEnv
from app.utils.helpers import run_comparative_simulations, RuleBasedController

app = FastAPI(
    title="Smart Grid Energy RL API",
    description="Backend simulation and Q-Learning engine for optimizing smart home battery charge schedules.",
    version="1.0.0"
)

# Enable CORS so Next.js frontend can make API calls from the browser
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify frontend port (e.g. http://localhost:3000)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global in-memory instance of the Q-Learning Agent so it persists across API requests
global_agent = QLearningAgent()

# Track historical training curves across training sessions
training_history = {
    "episodes": [],
    "rewards": [],
    "costs": [],
    "epsilons": []
}

# ==========================================
# Pydantic Schemas for API Validation
# ==========================================
class TrainRequest(BaseModel):
    episodes: int = Field(default=2000, ge=10, le=10000, description="Number of episodes to train.")
    learning_rate: float = Field(default=0.1, gt=0.0, le=1.0, description="Alpha parameter.")
    discount_factor: float = Field(default=0.95, gt=0.0, le=1.0, description="Gamma parameter.")
    epsilon_decay: float = Field(default=0.998, gt=0.8, le=1.0, description="Epsilon decay rate.")
    num_houses: int = Field(default=1, ge=1, le=10, description="Number of houses during training.")

class SimulateRequest(BaseModel):
    weather: str = Field(default="sunny", description="Weather condition: sunny, cloudy, rainy.")
    num_houses: int = Field(default=1, ge=1, le=10, description="Number of homes to simulate.")

# ==========================================
# API Endpoints
# ==========================================

@app.get("/")
def read_root():
    return {"message": "Smart Grid Energy Optimization using RL - API is active!"}

@app.get("/api/status")
def get_status():
    """
    Returns the current status of the RL agent and the Q-table parameters.
    """
    return {
        "agent_status": global_agent.get_summary(),
        "has_trained_history": len(training_history["episodes"]) > 0
    }

@app.post("/api/reset")
def reset_agent():
    """
    Wipes the Q-table and resets the agent parameters.
    """
    global global_agent, training_history
    global_agent = QLearningAgent()
    training_history = {
        "episodes": [],
        "rewards": [],
        "costs": [],
        "epsilons": []
    }
    return {"message": "RL agent and training history have been fully reset."}

@app.post("/api/train")
def train_agent(params: TrainRequest):
    """
    Executes the RL agent training loop.
    During training, daily weather is randomized to ensure the agent learns
    a robust, generalized scheduling policy.
    """
    global global_agent, training_history
    
    # Override hyperparameters if provided
    global_agent.alpha = params.learning_rate
    global_agent.gamma = params.discount_factor
    global_agent.epsilon_decay = params.epsilon_decay
    
    # We record stats every N episodes to build smooth charts
    record_interval = max(1, params.episodes // 50)
    
    episodes_run = []
    rewards_run = []
    costs_run = []
    epsilons_run = []
    
    temp_env = SmartGridEnv(num_houses=params.num_houses)
    
    # Run the reinforcement learning episodes
    for ep in range(1, params.episodes + 1):
        # Generalize: Randomize weather for this training day!
        weather = random.choice(["sunny", "cloudy", "rainy"])
        temp_env.weather = weather
        
        # Reset environment
        state_vars = temp_env.reset()
        done = False
        
        episode_reward = 0.0
        episode_cost = 0.0
        
        state_tuple = state_vars
        
        while not done:
            # Choose action (with exploration)
            action = global_agent.choose_action(state_tuple, explore=True)
            
            # Step in environment
            next_state_vars, reward, done, info = temp_env.step(action)
            next_state_tuple = next_state_vars
            
            # Learn from transition
            global_agent.learn(state_tuple, action, reward, next_state_tuple)
            
            episode_reward += reward
            episode_cost += info["net_cost"]
            state_tuple = next_state_tuple
            
        # Decay exploration rate at the end of every day
        global_agent.decay_epsilon()
        
        # Periodically record metrics
        if ep % record_interval == 0 or ep == params.episodes:
            episodes_run.append(global_agent.total_episodes_trained + ep)
            rewards_run.append(round(episode_reward, 1))
            costs_run.append(round(episode_cost, 2))
            epsilons_run.append(round(global_agent.epsilon, 4))
            
    # Update global agent's total episodes trained
    global_agent.total_episodes_trained += params.episodes
    
    # Append to cumulative training history
    training_history["episodes"].extend(episodes_run)
    training_history["rewards"].extend(rewards_run)
    training_history["costs"].extend(costs_run)
    training_history["epsilons"].extend(epsilons_run)
    
    # Calculate some summary stats to return
    last_5_rewards = training_history["rewards"][-5:] if len(training_history["rewards"]) >= 5 else training_history["rewards"]
    avg_reward = sum(last_5_rewards) / len(last_5_rewards) if last_5_rewards else 0.0
    
    return {
        "message": f"Successfully completed training for {params.episodes} episodes.",
        "total_trained": global_agent.total_episodes_trained,
        "final_epsilon": round(global_agent.epsilon, 4),
        "average_reward_recent": round(avg_reward, 2),
        "new_metrics": {
            "episodes": episodes_run,
            "rewards": rewards_run,
            "costs": costs_run,
            "epsilons": epsilons_run
        }
    }

@app.post("/api/simulate")
def simulate_day(params: SimulateRequest):
    """
    Runs a 24-hour evaluation comparing three options side-by-side:
    - Pure Grid imports
    - Heuristic rule-based battery management
    - Fully trained Reinforcement Learning schedule
    """
    # Verify input weather
    weather = params.weather.lower()
    if weather not in ["sunny", "cloudy", "rainy"]:
        weather = "sunny"
        
    try:
        results = run_comparative_simulations(global_agent, weather, params.num_houses)
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation failed: {str(e)}")

@app.get("/api/metrics")
def get_metrics():
    """
    Provides all historical data needed for the analytics panel:
    - Training learning curves (episodes, rewards, cost reduction).
    - Current Q-table heatmap visualization.
    """
    return {
        "history": training_history,
        "q_heatmap": global_agent.get_q_heatmap_data()
    }
