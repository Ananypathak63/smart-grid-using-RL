# backend/run.py

"""
Startup script for the Smart Grid RL FastAPI backend.
Launches the development server using Uvicorn on http://127.0.0.1:8000.
Usage: python run.py
"""

import uvicorn
import os
import sys

# Ensure the backend directory is in the python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

if __name__ == "__main__":
    print("====================================================")
    print("  Smart Grid Energy RL Backend Starter")
    print("====================================================")
    print("Starting FastAPI server on http://127.0.0.1:8000")
    print("Interactive Swagger Docs: http://127.0.0.1:8000/docs")
    print("Press Ctrl+C to terminate.")
    print("====================================================")
    
    # Run uvicorn on localhost, port 8000, reloading when source files change
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
