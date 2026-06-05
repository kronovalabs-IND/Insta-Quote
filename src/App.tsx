import React, { useState, useEffect } from "react";
import PortalIngestion from "./components/PortalIngestion";
import PricingControl from "./components/PricingControl";
import ReviewDashboard from "./components/ReviewDashboard";
import DatabaseExplorer from "./components/DatabaseExplorer";
import { SmeConfig } from "./types";
import { 
  FileSpreadsheet, Database, Cpu, SlidersHorizontal, Layers, 
  Sparkles, ShieldCheck, MailWarning, BadgePlus 
} from "lucide-react";

type TabId = "portal" | "quotes" | "pricing" | "database";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("portal");
  const [smeConfig, setSmeConfig] = useState<SmeConfig | null>(null);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);

  useEffect(() => {
    fetchActiveConfig();
  }, []);

  const fetchActiveConfig = async () => {
    try {
      const res = await fetch("/api/sme/config");
      if (res.ok) {
        const data = await res.json();
        setSmeConfig(data);
      }
    } catch (err) {
      console.error("Error fetching config in App:", err);
    }
  };

  const handleQuoteCreated = (quoteId: string) => {
    // Save created quote ID, switch tab to 'quotes' immediately so the reviewer can audit it!
    setSelectedQuoteId(quoteId);
    setActiveTab("quotes");
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col text-slate-800 font-sans selection:bg-slate-200" id="instaquote-app">
      
      {/* 1. Global Navigation Brand Header */}
      <header className="bg-slate-900 text-white shadow-md border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-tr from-cyan-400 to-blue-500 p-2.5 rounded-xl text-slate-950 font-bold shadow-md shadow-cyan-950/25">
              <Cpu className="w-5 h-5 flex-shrink-0" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-bold tracking-tight text-white font-sans">InstaQuote</h1>
                <span className="bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-[9px] font-black uppercase px-2 py-0.5 rounded tracking-wide font-mono">
                  Autonomous MVP
                </span>
              </div>
              <p className="text-[10.5px] text-zinc-400 font-sans mt-0.5 leading-snug">
                Space Reasoning Trade Estimator • Multimodal Architectural Parser
              </p>
            </div>
          </div>

          {/* Active Company Config Display */}
          {smeConfig && (
            <div className="bg-slate-800/80 rounded-xl px-4 py-2 border border-slate-750 flex items-center space-x-3 max-w-sm md:self-center">
              <div className="bg-cyan-500/10 p-1.5 rounded-lg text-cyan-400">
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <span className="block text-[9px] text-zinc-400 font-medium tracking-wider uppercase font-sans">Active Enterprise Profile</span>
                <span className="block text-xs font-bold text-white truncate max-w-[170px]" title={smeConfig.company_name}>
                  {smeConfig.company_name}
                </span>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* 2. Primary Layout Framework Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 flex flex-col space-y-8">
        
        {/* Navigation Tabs bar */}
        <div className="flex overflow-x-auto pb-1/2 scrollbar-none border-b border-slate-200 gap-1 md:gap-2">
          <button
            onClick={() => setActiveTab("portal")}
            className={`flex items-center space-x-2 text-xs font-semibold px-4 py-3 border-b-2 transition whitespace-nowrap ${
              activeTab === "portal"
                ? "border-slate-900 text-slate-950"
                : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-200"
            }`}
          >
            <BadgePlus className="w-4 h-4 flex-shrink-0" />
            <span>1. Portal Ingestion</span>
          </button>

          <button
            onClick={() => setActiveTab("quotes")}
            className={`flex items-center space-x-2 text-xs font-semibold px-4 py-3 border-b-2 transition whitespace-nowrap ${
              activeTab === "quotes"
                ? "border-slate-900 text-slate-950"
                : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-200"
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 flex-shrink-0" />
            <span>2. Audit Worksheet & Approvals</span>
          </button>

          <button
            onClick={() => setActiveTab("pricing")}
            className={`flex items-center space-x-2 text-xs font-semibold px-4 py-3 border-b-2 transition whitespace-nowrap ${
              activeTab === "pricing"
                ? "border-slate-900 text-slate-950"
                : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-200"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 flex-shrink-0" />
            <span>3. Price Sheet Matrix</span>
          </button>

          <button
            onClick={() => setActiveTab("database")}
            className={`flex items-center space-x-2 text-xs font-semibold px-4 py-3 border-b-2 transition whitespace-nowrap ${
              activeTab === "database"
                ? "border-slate-900 text-slate-950"
                : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-200"
            }`}
          >
            <Database className="w-4 h-4 flex-shrink-0" />
            <span>4. PostgreSQL Schemas</span>
          </button>
        </div>

        {/* 3. Render Sandbox Screen Panels */}
        <section className="flex-1 animate-fade-in">
          {activeTab === "portal" && (
            <PortalIngestion 
              onQuoteCreated={handleQuoteCreated} 
              activeConfigCompanyName={smeConfig?.company_name}
            />
          )}

          {activeTab === "quotes" && (
            <ReviewDashboard 
              selectedQuoteId={selectedQuoteId}
              onClearSelectedQuote={() => setSelectedQuoteId(null)}
              activeConfig={smeConfig}
            />
          )}

          {activeTab === "pricing" && (
            <PricingControl onConfigChanged={fetchActiveConfig} />
          )}

          {activeTab === "database" && (
            <DatabaseExplorer />
          )}
        </section>

      </main>

      {/* 4. Humble, Clean footer */}
      <footer className="bg-slate-900 text-zinc-500 py-6 border-t border-slate-800 antialiased" id="instaquote-footer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-2 text-center md:text-left text-[11px]">
          <p>© 2026 InstaQuote Autonomous Estimator. Developed Trade MVP.</p>
          <div className="flex items-center justify-center space-x-4 divide-x divide-zinc-800">
            <span className="flex items-center"><ShieldCheck className="w-3.5 h-3.5 text-emerald-500 mr-1" /> SQL Durability Verified</span>
            <span className="pl-4 flex items-center"><Sparkles className="w-3.5 h-3.5 text-yellow-500 mr-1" /> Server-Side Gemini API Live</span>
            <span className="pl-4 flex items-center"><MailWarning className="w-3.5 h-3.5 text-purple-400 mr-1" /> Resend/SendGrid Simulation Ready</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
