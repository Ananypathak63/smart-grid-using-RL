# Smart Grid Energy Optimization using Reinforcement Learning

A professional, beginner-friendly, and visually stunning Full-Stack Energy Management System (EMS) simulation. This project demonstrates how **Reinforcement Learning (Q-Learning)** can be applied to optimize a home battery storage system paired with solar generation, dynamic pricing, and household load to minimize electricity bills, shave peak demand, and prevent battery degradation.

---

## Technical Stack
* **Backend AI & Engine**: Python 3.12, FastAPI, NumPy, Pandas, Uvicorn
* **Frontend Visualization**: Next.js 14, React 18, Tailwind CSS, Recharts, Lucide Icons
* **Data Layer**: REST APIs (with global memory caching)

---

## System Architecture

```
                               ┌────────────────────────────────┐
                               │       Next.js Dashboard        │
                               │  (React + Tailwind + Recharts) │
                               └────────────────┬───────────────┘
                                                │
                                    REST APIs (JSON Payload)
                                                │
                               ┌────────────────▼────────────────┐
                               │         FastAPI Server          │
                               │        (Uvicorn Launcher)       │
                               └────────────────┬────────────────┘
                                                │
                  ┌─────────────────────────────┼─────────────────────────────┐
                  │                             │                             │
        ┌─────────▼─────────┐         ┌─────────▼─────────┐         ┌─────────▼─────────┐
        │  Q-Learning Agent │         │   Smart Grid Env  │         │ Baseline Helpers  │
        │ (Bellman Update)  │         │ (Physical Physics)│         │ (Heuristics Rule) │
        └───────────────────┘         └───────────────────┘         └───────────────────┘
```

---

## Reinforcement Learning (Q-Learning) Explained

In Reinforcement Learning, an **Agent** learns to make decisions in an **Environment** to maximize cumulative rewards. For our smart grid system:

### 1. The Environment Variables
At any hour, the environment experiences:
* **Hour ($0 \to 23$)**: Peak solar occurs mid-day; peak household demand occurs in the evening.
* **Battery State of Charge (SOC)**: The current percentage of energy left in the chemical cells ($10\%$ to $95\%$).
* **Solar Generation (kW)**: Power produced from the rooftop panels (modeled on a sinusoidal daylight curve, affected by weather).
* **Load Demand (kW)**: Power consumed by home appliances (modeled on a dual-peak residential habit curve).
* **Grid Price ($/kWh)**: Dynamic pricing modeled on Time-of-Use (TOU) tariffs.

### 2. State Discretization (Making the Q-Table)
To use Tabular Q-learning, we must convert continuous values (like $54.2\%$ battery charge or $1.43$ kW load) into discrete integer bins:
* **Hour Bins (24)**: $0, 1, 2, \dots, 23$
* **SOC Bins (5)**: Very Low ($<20\%$), Low ($20\text{-}40\%$), Medium ($40\text{-}60\%$), High ($60\text{-}80\%$), Full ($\ge 80\%$)
* **Net Load Bins (3)**: Excess Solar (producing more than house needs), Balanced, Deficit (house needs more than solar produces)
* **Price Bins (3)**: Low/Off-Peak rate, Standard rate, High/Peak rate

**Total Discrete States** = $24 \times 5 \times 3 \times 3 = 1,080$ states.
The **Q-Table** is a matrix of size $1,080 \text{ rows} \times 3 \text{ columns}$ (one column for each action).

### 3. Action Space
At each hour, the agent chooses one of three dispatch commands:
1. **Action 0: CHARGE** (Charge battery from excess solar or cheap grid power).
2. **Action 1: DISCHARGE** (Discharge battery to power the home, avoiding expensive grid imports).
3. **Action 2: HOLD / AUTO** (Battery is idle; excess solar is stored automatically, load deficit is covered by the grid).

### 4. Objective Reward Equation
The agent's reward is computed at each step as a sum of costs and penalties:

$$\text{Reward} = - (1.5 \times \text{Net Cost}) - \text{Peak Grid Import Penalty} - \text{Battery Degradation Penalty} - \text{Action Toggle Penalty}$$

* **Net Cost**: Cost of energy imported from the grid minus revenue generated from selling solar exports.
* **Peak Grid Import Penalty**: Heavy negative penalty if the agent imports energy during high peak pricing hours.
* **Battery Degradation Penalty**: Triggered if battery SOC is drawn below the safe boundary ($10\%$) or toggled constantly.
* **Action Toggle Penalty**: Deducted if the agent flips immediately between charging and discharging to prevent grid cycling.

### 5. Bellman Equation
The agent updates its Q-matrix using the temporal difference formula:

$$Q(s, a) \leftarrow Q(s, a) + \alpha \left[ R + \gamma \max_{a'} Q(s', a') - Q(s, a) \right]$$

---

## Directory & File Code Audits

### Backend Component (`/backend`)
* `run.py`: Entry point shell. Starts Uvicorn development server on `http://127.0.0.1:8000` with hot-reload enabled.
* `app/config.py`: Electrical standards (10 kWh capacity, 3 kW charge rate limits), pricing profiles ($0.12/kWh off-peak up to $0.45/kWh peak TOU rates), and default learning coefficients.
* `app/simulation/models.py`: Physics curves:
  * `generate_solar_generation(hour, weather)`: Sinusoidal production peaking at hour 13, scaled by a weather index (`sunny=1.0`, `cloudy=0.4`, `rainy=0.1`).
  * `generate_residential_load(hour, num_houses)`: Double-peak residential curve peaking at 08:00 and 19:00, supports multi-house clustering.
* `app/simulation/environment.py`: Contains `SmartGridEnv` class. Integrates physical power balances, handles efficiency losses, battery wear tracking, and calculates our multi-penalty reward function.
* `app/rl/agent.py`: Houses the Q-Learning Agent class, managing exploration decays, epsilon-greedy choices, state discretization, and heat map serialization.
* `app/utils/helpers.py`: Holds comparison baseline systems:
  * `RuleBasedController`: Industrial threshold baseline (charge during night cheap hours, discharge during evening peak).
  * `run_comparative_simulations()`: Evaluates the three agents (Grid-Only, Rule-Based, and RL-Agent) side-by-side.
* `app/main.py`: Creates FastAPI endpoints (`/train`, `/simulate`, `/status`, `/metrics`, `/reset`) with full CORS configurations.

### Frontend Component (`/frontend`)
* `tailwind.config.ts` & `src/app/globals.css`: Setup the dark-mode aesthetic with custom glassmorphism components (`.glass-card`, `.glass-inset`), dynamic floating animations, and high-tech typography.
* `src/utils/api.ts`: API service connector implementing type-safe fetching protocols matching backend endpoints.
* `src/components/MetricsGrid.tsx`: Status panels rendering real-time grid prices, solar production, battery state, and grid balances.
* `src/components/EnergyFlow.tsx`: Glowing SVG grid-flow vectors representing electricity paths moving between nodes, with animation speeds scaling with power flow.
* `src/components/BatterySOC.tsx`: A fluid volumetric chemical storage container visualizer showing bubble ascensions during charge periods and wave falls during discharge.
* `src/components/ControlPanel.tsx`: Interactive control panels supporting slider adjustments (alpha, gamma, episodes, housing loads) alongside live playback commands.
* `src/components/ChartsSection.tsx`: Detailed Recharts line, area, and comparative bar graphs.
* `src/components/QTableVisualizer.tsx`: 2D Policy matrix mapping Hour (0-23) by SOC (0-4) as a colored grid showing preferred actions, with hover audits showing raw float values.
* `src/app/page.tsx`: Live Dashboard container driving live playback intervals.
* `src/app/analytics/page.tsx`: Financial summary card decks and RL training histories.

---

## Step-by-Step Setup Guide

Follow this guide to get both components running on your local Windows system.

### Prerequisites
You need **Python 3.12** (already installed and active on your system) and **Node.js** (for running the Next.js visual dashboard).

#### Installing Node.js & NPM
If you do not have Node.js installed:
1. Download the pre-built installer from the official website: [https://nodejs.org/](https://nodejs.org/) (Select the **LTS (Long Term Support)** version).
2. Run the `.msi` setup wizard, keeping default settings checked.
3. Once completed, open a **new** PowerShell or Command Prompt terminal and verify installation:
   ```bash
   node -v
   npm -v
   ```

---

### Step 1: Run the Backend (Python FastAPI)

1. Open your terminal, change directory into the backend project path:
   ```powershell
   cd "c:\Users\Anany Pathak\ML & AI\Antigravity\backend"
   ```
2. Create a clean Python Virtual Environment (recommended to isolate dependencies):
   ```powershell
   python -m venv venv
   ```
3. Activate the virtual environment:
   ```powershell
   .\venv\Scripts\Activate.ps1
   ```
4. Install required packages listed in `requirements.txt`:
   ```powershell
   pip install -r requirements.txt
   ```
5. Start the FastAPI server using our custom starter script:
   ```powershell
   python run.py
   ```
   *The console will display that the server is successfully active at `http://127.0.0.1:8000`. Keep this terminal running!*

---

### Step 2: Run the Frontend (Next.js Dashboard)

1. Open a **new** separate terminal window.
2. Change directory into the frontend path:
   ```powershell
   cd "c:\Users\Anany Pathak\ML & AI\Antigravity\frontend"
   ```
3. Install frontend node modules and packages:
   ```bash
   npm install
   ```
4. Launch the local Next.js development server:
   ```bash
   npm run dev
   ```
5. Open your web browser and navigate to:
   ```
   http://localhost:3000
   ```
   *You will be greeted by the stunning glassmorphic smart grid dashboard loaded with default simulation curves!*

---

## Verification & Interactive Walkthrough

Once both systems are active, follow these steps to see the Reinforcement Learning agent in action:

1. **Verify Boot Configuration**:
   * Observe the top right panel on the dashboard. The **Q-Coverage** should display `0.0%`, meaning the agent has not started learning yet. The **Server Status** in the sidebar should show a green pulsing `ONLINE` indicator.
2. **Train the AI Dispatcher**:
   * Scroll to the **RL Training Control** panel.
   * Keep default settings: `2000 Days` (Episodes), Learning Rate $\alpha = 0.10$, Discount Factor $\gamma = 0.95$, and Sizing `1 House`.
   * Click **"TRAIN SMART GRID AGENT"**.
   * Within 2 seconds, the training completes. A popup will alert you, and **the dashboard will instantly re-draw itself**!
   * Notice that the **Q-Coverage** has now surged to a healthy `70% - 90%` as the agent explored the state-space.
3. **Audit the Learning Curves**:
   * Click the **"RL Analytics"** link in the sidebar.
   * Observe the **Episodic Reward Curve** trending upwards (rewards moving from highly negative penalties towards stable optimal limits).
   * Review the **Daily Cost Curve** flattening and decreasing, showing immediate utility savings.
   * Hover over the squares on the **Learned Q-Table Policy Matrix** to see the actual float weights developed for Hour vs. Battery SOC. Notice that the AI has learned to charge during the night (emerald green blocks during hours 0-5) and discharge during the peak evening rate (red-orange blocks during hours 16-19)!
4. **Interactive Playback**:
   * Go back to the **Live Dashboard**.
   * Click the **Green Play button** on the **Timeline Controller** panel.
   * Watch the simulation step hour-by-hour. Notice:
     * In the morning/noon, glowing orange solar power feeds the house, and excess solar charges the battery.
     * During hours 16:00 to 19:00, when electricity prices spike to **$0.45/kWh**, the agent automatically triggers the **Discharge** action. The battery indicator animates waves moving down, and glowing emerald energy flows out of the battery to satisfy the home, **keeping grid imports at absolute zero**!
     * During the night, the agent triggers **Hold** or **Charge** (drawing cheap grid imports at $0.12/kWh to fill the reservoir for the next day).
#   s m a r t - g r i d - u s i n g - R L  
 #   s m a r t - g r i d - u s i n g - R L  
 #   s m a r t - g r i d - u s i n g - R L  
 #   s m a r t - g r i d - u s i n g - R L  
 #   s m a r t - g r i d - u s i n g - R L  
 