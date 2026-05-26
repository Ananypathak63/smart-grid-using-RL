// frontend/src/app/layout.tsx

"use client";

import React, { useEffect, useState } from "react";
import "./globals.css";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, BarChart3, Radio, Server, Check } from "lucide-react";
import { fetchStatus } from "../utils/api";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isServerOnline, setIsServerOnline] = useState<boolean | null>(null);

  // Ping the server to check connectivity
  useEffect(() => {
    const checkServer = async () => {
      try {
        await fetchStatus();
        setIsServerOnline(true);
      } catch (err) {
        setIsServerOnline(false);
      }
    };
    checkServer();
    const interval = setInterval(checkServer, 5000); // Poll every 5s
    return () => clearInterval(interval);
  }, []);

  return (
    <html lang="en">
      <head>
        <title>Smart Grid Energy RL Optimizer</title>
        <meta name="description" content="AI-driven residential microgrid power dispatcher optimizing battery storage with Q-Learning." />
      </head>
      <body className="antialiased min-h-screen flex flex-col md:flex-row">
        
        {/* SIDEBAR DOCK (STICKY DESKTOP sidebar, TOP MOBILE bar) */}
        <aside className="w-full md:w-64 bg-slate-950/65 backdrop-blur-xl border-b md:border-b-0 md:border-r border-white/5 flex flex-col justify-between p-6 z-20 shrink-0 md:h-screen md:sticky md:top-0">
          <div className="flex flex-col space-y-8">
            {/* Header / Logo */}
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-gradient-to-tr from-energy-accent to-indigo-600 text-white shadow-md">
                <Server size={20} className="animate-pulse" />
              </div>
              <div>
                <h1 className="text-white font-tech font-bold text-sm tracking-wider leading-none">GRID OPTIMIZER</h1>
                <span className="text-[9px] text-energy-accent font-semibold tracking-widest block mt-1 uppercase">RL CONTROLLER</span>
              </div>
            </div>

            {/* Nav Links */}
            <nav className="flex flex-row md:flex-col gap-2 w-full">
              <Link
                href="/"
                className={`flex items-center space-x-3 px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all w-full ${
                  pathname === "/"
                    ? "bg-white/5 text-white border-l-2 border-energy-solar shadow-inner"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <LayoutDashboard size={16} className="text-energy-solar" />
                <span>Live Dashboard</span>
              </Link>

              <Link
                href="/analytics"
                className={`flex items-center space-x-3 px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all w-full ${
                  pathname === "/analytics"
                    ? "bg-white/5 text-white border-l-2 border-energy-accent shadow-inner"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <BarChart3 size={16} className="text-energy-accent" />
                <span>RL Analytics</span>
              </Link>
            </nav>
          </div>

          {/* Telemetry Status Box */}
          <div className="hidden md:flex flex-col space-y-4 border-t border-white/5 pt-4">
            {/* Core Tech Stack */}
            <div className="bg-slate-950/80 rounded-xl p-3.5 border border-white/5 space-y-2">
              <div className="flex justify-between items-center text-[10px] text-gray-500 font-tech uppercase tracking-wider">
                <span>Model AI:</span>
                <span className="text-white font-bold">Q-Learning</span>
              </div>
              <div className="flex justify-between items-center text-[10px] text-gray-500 font-tech uppercase tracking-wider">
                <span>Kernel:</span>
                <span className="text-white font-bold">Python 3.12</span>
              </div>
            </div>

            {/* Server Online Status */}
            <div className="flex items-center justify-between text-[10px] px-1">
              <div className="flex items-center space-x-2 text-gray-400">
                <Radio size={12} className={isServerOnline ? "text-energy-battery animate-pulse" : "text-energy-load"} />
                <span className="font-semibold uppercase tracking-wider">FastAPI Server</span>
              </div>
              {isServerOnline === true ? (
                <span className="text-energy-battery font-tech font-bold uppercase">ONLINE</span>
              ) : isServerOnline === false ? (
                <span className="text-energy-load font-tech font-bold uppercase animate-pulse">OFFLINE</span>
              ) : (
                <span className="text-gray-500 font-tech font-bold uppercase">PINGING</span>
              )}
            </div>
          </div>
        </aside>

        {/* CONTENT DOCK CONTAINER */}
        <main className="flex-1 p-6 md:p-10 max-h-screen overflow-y-auto w-full">
          {children}
        </main>
      </body>
    </html>
  );
}
