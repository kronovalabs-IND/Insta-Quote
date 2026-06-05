import React, { useState, useEffect } from "react";
import { SmeConfig, PricingMatrix } from "../types";
import { Save, ShieldAlert, Plus, Trash2, CheckCircle2 } from "lucide-react";

interface PricingControlProps {
  onConfigChanged?: () => void;
}

export default function PricingControl({ onConfigChanged }: PricingControlProps) {
  const [config, setConfig] = useState<SmeConfig | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // New item inputs
  const [newMatName, setNewMatName] = useState("");
  const [newMatUnit, setNewMatUnit] = useState("lbs");
  const [newMatCost, setNewMatCost] = useState("");

  const [newLbrName, setNewLbrName] = useState("");
  const [newLbrRate, setNewLbrRate] = useState("");

  const [newSetupName, setNewSetupName] = useState("");
  const [newSetupFee, setNewSetupFee] = useState("");

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/sme/config");
      if (res.ok) {
        const data = await res.json();
        setConfig(data);
      }
    } catch (err) {
      console.error("Error fetching config:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (updatedConfig: SmeConfig) => {
    try {
      setSaving(true);
      setStatusMsg(null);
      const res = await fetch("/api/sme/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedConfig)
      });
      if (res.ok) {
        const data = await res.json();
        setConfig(data.config);
        setStatusMsg("Pricing parameters successfully synchronized on SQL database!");
        if (onConfigChanged) onConfigChanged();
        setTimeout(() => setStatusMsg(null), 4000);
      }
    } catch (err) {
      console.error("Failed to update config:", err);
    } finally {
      setSaving(false);
    }
  };

  // Input edits
  const handleMetaChange = (field: keyof SmeConfig, value: any) => {
    if (!config) return;
    const updated = { ...config, [field]: value };
    setConfig(updated);
    handleSave(updated);
  };

  const deleteMaterial = (index: number) => {
    if (!config) return;
    const materials = [...config.pricing_matrix.materials];
    materials.splice(index, 1);
    const updated = {
      ...config,
      pricing_matrix: { ...config.pricing_matrix, materials }
    };
    setConfig(updated);
    handleSave(updated);
  };

  const addMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!config || !newMatName || !newMatCost) return;
    const materials = [
      ...config.pricing_matrix.materials,
      { name: newMatName, unit: newMatUnit, unitCost: parseFloat(newMatCost) || 0 }
    ];
    const updated = {
      ...config,
      pricing_matrix: { ...config.pricing_matrix, materials }
    };
    setConfig(updated);
    handleSave(updated);
    setNewMatName("");
    setNewMatCost("");
  };

  const deleteLabor = (index: number) => {
    if (!config) return;
    const laborRates = [...config.pricing_matrix.laborRates];
    laborRates.splice(index, 1);
    const updated = {
      ...config,
      pricing_matrix: { ...config.pricing_matrix, laborRates }
    };
    setConfig(updated);
    handleSave(updated);
  };

  const addLabor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!config || !newLbrName || !newLbrRate) return;
    const laborRates = [
      ...config.pricing_matrix.laborRates,
      { serviceName: newLbrName, ratePerHour: parseFloat(newLbrRate) || 0 }
    ];
    const updated = {
      ...config,
      pricing_matrix: { ...config.pricing_matrix, laborRates }
    };
    setConfig(updated);
    handleSave(updated);
    setNewLbrName("");
    setNewLbrRate("");
  };

  const deleteSetup = (index: number) => {
    if (!config) return;
    const setupFees = [...config.pricing_matrix.setupFees];
    setupFees.splice(index, 1);
    const updated = {
      ...config,
      pricing_matrix: { ...config.pricing_matrix, setupFees }
    };
    setConfig(updated);
    handleSave(updated);
  };

  const addSetup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!config || !newSetupName || !newSetupFee) return;
    const setupFees = [
      ...config.pricing_matrix.setupFees,
      { machineName: newSetupName, fee: parseFloat(newSetupFee) || 0 }
    ];
    const updated = {
      ...config,
      pricing_matrix: { ...config.pricing_matrix, setupFees }
    };
    setConfig(updated);
    handleSave(updated);
    setNewSetupName("");
    setNewSetupFee("");
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-16" id="pricing-loading">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-700"></div>
        <span className="ml-3 text-slate-500 font-sans text-sm">Retrieving SME Supplier Sheet...</span>
      </div>
    );
  }

  if (!config) {
    return (
      <div className="bg-red-50 text-red-800 p-4 rounded-lg flex items-center" id="pricing-error">
        <ShieldAlert className="w-5 h-5 mr-2" />
        <span>SME parameters could not be established. Please check server logs.</span>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="pricing-control">
      
      {/* Top Banner & Company Metrics */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 font-sans tracking-tight">SME Pricing Profile</h2>
            <p className="text-xs text-slate-500 font- sans">Configure markups, standard labor, and pricing matrices utilized by Gemini Spatial reasoning context.</p>
          </div>
          {statusMsg && (
            <div className="bg-emerald-50 text-emerald-800 text-xs px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center animate-fade-in">
              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
              <span>{statusMsg}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6 pt-4 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2 font-sans">
              Company Name
            </label>
            <input
              type="text"
              id="company-name-input"
              value={config.company_name}
              onChange={(e) => handleMetaChange("company_name", e.target.value)}
              className="w-full text-sm font-sans bg-slate-50 hover:bg-slate-100 focus:bg-white border border-slate-200 px-3 py-2 rounded-lg outline-none text-slate-800 font-medium transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2 font-sans">
              Baseline Markup Tier (%)
            </label>
            <div className="relative">
              <input
                type="number"
                id="markup-percentage-input"
                value={config.baseline_markup_percentage}
                onChange={(e) => handleMetaChange("baseline_markup_percentage", Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full text-sm font-sans bg-slate-50 hover:bg-slate-100 focus:bg-white border border-slate-200 pl-3 pr-8 py-2 rounded-lg outline-none text-slate-800 font-semibold transition"
              />
              <span className="absolute right-3 top-2 text-slate-400 font-semibold text-sm">%</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">Suggested Client Price = Cost + {config.baseline_markup_percentage}% markup</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2 font-sans">
              Std Labor Rate ($/hr)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-slate-400 text-sm">$</span>
              <input
                type="number"
                id="labor-rate-input"
                value={config.hourly_labor_rate}
                onChange={(e) => handleMetaChange("hourly_labor_rate", Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full text-sm font-sans bg-slate-50 hover:bg-slate-100 focus:bg-white border border-slate-200 pl-7 pr-3 py-2 rounded-lg outline-none text-slate-800 font-semibold transition"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">Default welding, machining, and engineering rate</p>
          </div>
        </div>
      </div>

      {/* Grid of Materials, Labor, Setup charges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Column 1: Materials Matrix */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
            <div>
              <h3 className="font-semibold text-slate-800 text-sm font-sans">1. Materials Cost Index</h3>
              <p className="text-[10px] text-slate-500 font-sans">Raw supplier feedstock values synced dynamically</p>
            </div>
            <span className="bg-slate-200 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-full font-mono">
              {config.pricing_matrix.materials.length} Materials
            </span>
          </div>

          {/* List */}
          <div className="p-4 space-y-3 overflow-y-auto max-h-[320px] flex-1">
            <table className="w-full text-left font-sans text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-100">
                  <th className="pb-2 font-medium">Material Name</th>
                  <th className="pb-2 font-medium text-center">Unit</th>
                  <th className="pb-2 font-medium text-right">Unit Cost</th>
                  <th className="pb-2 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {config.pricing_matrix.materials.map((mat, i) => (
                  <tr key={i} className="hover:bg-slate-50/50">
                    <td className="py-2.5 font-medium text-slate-700 select-all">{mat.name}</td>
                    <td className="py-2.5 text-center text-slate-500 font-mono">{mat.unit}</td>
                    <td className="py-2.5 text-right font-semibold text-slate-800 font-mono">${mat.unitCost.toFixed(2)}</td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => deleteMaterial(i)}
                        className="text-slate-400 hover:text-red-500 rounded p-1 transition"
                        title="Remove custom pricing material"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add Form */}
          <form onSubmit={addMaterial} className="p-4 bg-slate-50/50 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-2">
            <input
              type="text"
              placeholder="Material / Feedstock name"
              value={newMatName}
              onChange={(e) => setNewMatName(e.target.value)}
              required
              className="md:col-span-6 bg-white border border-slate-200 p-1.5 rounded text-xs"
            />
            <select
              value={newMatUnit}
              onChange={(e) => setNewMatUnit(e.target.value)}
              className="md:col-span-3 bg-white border border-slate-200 p-1.5 rounded text-xs font-mono"
            >
              <option value="lbs">lbs</option>
              <option value="sq_ft">sq ft</option>
              <option value="ft">ft</option>
              <option value="ml">ml</option>
              <option value="sheets">sheets</option>
              <option value="units">units</option>
            </select>
            <div className="md:col-span-3 flex gap-1">
              <input
                type="number"
                step="0.01"
                placeholder="$ cost"
                value={newMatCost}
                onChange={(e) => setNewMatCost(e.target.value)}
                required
                className="w-full bg-white border border-slate-200 p-1.5 rounded text-xs font-mono"
              />
              <button type="submit" className="bg-slate-800 text-white p-1.5 rounded hover:bg-slate-950 flex-shrink-0">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>

        {/* Column 2: Labor & Setup operations */}
        <div className="lg:col-span-6 space-y-6">
          
          {/* Labor Rates */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="font-semibold text-slate-800 text-sm font-sans">2. Specialty Labor Operations</h3>
                <p className="text-[10px] text-slate-500 font-sans">Specialized weld, drafting, or supervision rates</p>
              </div>
              <span className="bg-slate-200 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-full font-mono">
                {config.pricing_matrix.laborRates.length} Categories
              </span>
            </div>

            {/* List */}
            <div className="p-4 space-y-2 overflow-y-auto max-h-[140px] flex-1">
              <table className="w-full text-left font-sans text-xs">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-100">
                    <th className="pb-2 font-medium">Service Name</th>
                    <th className="pb-2 font-medium text-right">Hourly Rate</th>
                    <th className="pb-2 text-right">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {config.pricing_matrix.laborRates.map((labor, i) => (
                    <tr key={i} className="hover:bg-slate-50/50">
                      <td className="py-2.5 font-medium text-slate-700">{labor.serviceName}</td>
                      <td className="py-2.5 text-right font-semibold text-slate-800 font-mono">${labor.ratePerHour.toFixed(2)}/hr</td>
                      <td className="py-2.5 text-right">
                        <button
                          onClick={() => deleteLabor(i)}
                          className="text-slate-400 hover:text-red-500 rounded p-1 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Add Form */}
            <form onSubmit={addLabor} className="p-3 bg-slate-50/50 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-2">
              <input
                type="text"
                placeholder="Labor description (e.g. Laser Op)"
                value={newLbrName}
                onChange={(e) => setNewLbrName(e.target.value)}
                required
                className="md:col-span-8 bg-white border border-slate-200 p-1.5 rounded text-xs"
              />
              <div className="md:col-span-4 flex gap-1">
                <input
                  type="number"
                  step="0.1"
                  placeholder="$ rate"
                  value={newLbrRate}
                  onChange={(e) => setNewLbrRate(e.target.value)}
                  required
                  className="w-full bg-white border border-slate-200 p-1.5 rounded text-xs font-mono"
                />
                <button type="submit" className="bg-slate-800 text-white p-1.5 rounded hover:bg-slate-950">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>

          {/* Machine Calibration Tooling Fees */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="font-semibold text-slate-800 text-sm font-sans">3. Machine Calibration Setup Fees</h3>
                <p className="text-[10px] text-slate-500 font-sans">One-time setup, tool-pathing, or offset ink charges</p>
              </div>
              <span className="bg-slate-200 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-full font-mono">
                {config.pricing_matrix.setupFees.length} Fees
              </span>
            </div>

            {/* List */}
            <div className="p-4 space-y-2 overflow-y-auto max-h-[140px] flex-1">
              <table className="w-full text-left font-sans text-xs">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-100">
                    <th className="pb-2 font-medium">Machine & Tooling Station</th>
                    <th className="pb-2 font-medium text-right">Fixed Fee</th>
                    <th className="pb-2 text-right">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {config.pricing_matrix.setupFees.map((setup, i) => (
                    <tr key={i} className="hover:bg-slate-50/50">
                      <td className="py-2.5 font-medium text-slate-700">{setup.machineName}</td>
                      <td className="py-2.5 text-right font-semibold text-slate-800 font-mono">${setup.fee.toFixed(2)}</td>
                      <td className="py-2.5 text-right">
                        <button
                          onClick={() => deleteSetup(i)}
                          className="text-slate-400 hover:text-red-500 rounded p-1 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Add Form */}
            <form onSubmit={addSetup} className="p-3 bg-slate-50/50 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-2">
              <input
                type="text"
                placeholder="Station setup (e.g. Plasma Call)"
                value={newSetupName}
                onChange={(e) => setNewSetupName(e.target.value)}
                required
                className="md:col-span-8 bg-white border border-slate-200 p-1.5 rounded text-xs"
              />
              <div className="md:col-span-4 flex gap-1">
                <input
                  type="number"
                  step="1"
                  placeholder="$ fee"
                  value={newSetupFee}
                  onChange={(e) => setNewSetupFee(e.target.value)}
                  required
                  className="w-full bg-white border border-slate-200 p-1.5 rounded text-xs font-mono"
                />
                <button type="submit" className="bg-slate-800 text-white p-1.5 rounded hover:bg-slate-950">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>

        </div>

      </div>

    </div>
  );
}
