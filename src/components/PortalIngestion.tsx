import React, { useState, useRef, useEffect } from "react";
import { Upload, FileText, Image as ImageIcon, CheckCircle, AlertTriangle, HelpCircle, HardDriveDownload } from "lucide-react";

interface PortalIngestionProps {
  onQuoteCreated: (quoteId: string) => void;
  activeConfigCompanyName?: string;
}

interface SampleItem {
  id: string;
  name: string;
  type: string;
  client: string;
  email: string;
  icon: string;
  description: string;
  // base64 mock bytes to send to server
  mockData: string;
}

// Minimal placeholder-like base64 values to represent uploaded items
const MOCK_PNG_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const MOCK_PDF_BASE64 = "JVBERi0xLjQKJbXtrv0KMSAwIG9iagogIDw8IC9UeXBlIC9DYXRhbG9nIC9QYWdlcyAyIDAgUiA+PgplbmRvYmoKMiAwIG9iagogIDw8IC9UeXBlIC9QYWdlcyAvS2lkcyBbIDMgMCBSIF0gL0NvdW50IDEgPj4KZW5kb2JqCjMgMCBvYmoKICA8PCAvVHlwZSAvUGFnZSAvUGFyZW50IDIgMCBSIC9NZWRpYUJveCBbIDAgMCA1OTUgODQyIF0gPj4KZW5kb2JqCnRyYWlsZXIKICA8PCAvU2l6ZSA0IC9Sb290IDEgMCBSID4+CiUlRU9G";

export default function PortalIngestion({ onQuoteCreated, activeConfigCompanyName }: PortalIngestionProps) {
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [selectedModel, setSelectedModel] = useState("gemini-3.5-flash");

  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Attachment state
  const [fileAttached, setFileAttached] = useState<{name: string, type: string, size?: number} | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(null);

  // Background steps tracking
  const [currentStep, setCurrentStep] = useState(0);
  const [stepsLog, setStepsLog] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const samples: SampleItem[] = [
    {
      id: "sample_bracket",
      name: "Custom-Bracket-Spec90.png",
      type: "image/png",
      client: "Precision Parts Corp",
      email: "engineering@precision-parts.com",
      icon: "bracket",
      description: "Bracket revision details requiring steel casing and custom operators setup.",
      mockData: MOCK_PNG_BASE64
    },
    {
      id: "sample_grate",
      name: "Floor_Steel_Gratings.pdf",
      type: "application/pdf",
      client: "Vulcan Heavy Metal Works",
      email: "fabrication@vulcanheavy.org",
      icon: "grate",
      description: "Heavy multi-page construction spec sheets detailing spacing parameters.",
      mockData: MOCK_PDF_BASE64
    },
    {
      id: "sample_brochure",
      name: "High_Volume_Expos_Flyer.pdf",
      type: "application/pdf",
      client: "Eldorado Events Syndicate",
      email: "logistics@eldoradoexpos.com",
      icon: "brochure",
      description: "Commercial printing blueprint detailing high-stock print runs with setup fees.",
      mockData: MOCK_PDF_BASE64
    }
  ];

  const steps = [
    "Synchronizing layout with SME supplier material indexes...",
    "Scanning drawing lines, boundaries, and spatial measurements...",
    "Evaluating surface areas & volumetric calculations...",
    "Mapping math structures to baseline pricing markups...",
    "Injecting generated line items into relational proposal columns..."
  ];

  // Incremental simulation logging for asyncio background tasks
  useEffect(() => {
    if (!uploading) return;
    setStepsLog([]);
    setCurrentStep(0);

    const runSteps = (stepIdx: number) => {
      if (stepIdx >= steps.length) return;
      
      const timer = setTimeout(() => {
        setStepsLog(prev => [...prev, `✔️ ${steps[stepIdx]}`]);
        setCurrentStep(stepIdx + 1);
        runSteps(stepIdx + 1);
      }, 1000);

      return () => clearTimeout(timer);
    };

    const cleanup = runSteps(0);
    return cleanup;
  }, [uploading]);

  const loadSample = (sample: SampleItem) => {
    setClientName(sample.client);
    setClientEmail(sample.email);
    setFileAttached({ name: sample.name, type: sample.type });
    setFileBase64(sample.mockData);
    setErrorMsg(null);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    if (!file) return;

    // Check size limit (express can receive up to 50mb, keep it sensible)
    if (file.size > 22 * 1024 * 1024) {
      setErrorMsg("File exceeds the recommended 20MB limit for parsing.");
      return;
    }

    setFileAttached({
      name: file.name,
      type: file.type,
      size: file.size
    });

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setFileBase64(base64);
      setErrorMsg(null);
    };
    reader.onerror = () => {
      setErrorMsg("Failed to read the blueprint file system array.");
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerSearch = () => {
    fileInputRef.current?.click();
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileBase64 || !fileAttached) {
      setErrorMsg("Please attach or select a blueprint image/PDF spec sheet first.");
      return;
    }

    try {
      setUploading(true);
      setErrorMsg(null);

      const res = await fetch("/api/quotes/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: clientName,
          client_email: clientEmail,
          file_name: fileAttached.name,
          file_type: fileAttached.type,
          file_data: fileBase64,
          optional_model: selectedModel
        })
      });

      if (res.ok) {
        const result = await res.json();
        // Wait another 1.2 seconds for the simulated background step ticks to finish looking beautiful
        setTimeout(() => {
          setUploading(false);
          setFileAttached(null);
          setFileBase64(null);
          setClientName("");
          setClientEmail("");
          // Callback to view quote
          onQuoteCreated(result.quote_id);
        }, 5500); // 5.5s gives ample visual space for background task steps
      } else {
        const errData = await res.json();
        setErrorMsg(errData.error || "Blueprint ingestion endpoint returned a fault code.");
        setUploading(false);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Unable to communicate with /api/quotes/upload entry endpoint.");
      setUploading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 font-sans" id="portal-ingestion">
      
      {/* File Upload & Client metadata parameters */}
      <div className="lg:col-span-8 space-y-6">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight mb-1">
            Blueprint & Specification Ingestion Portal
          </h2>
          <p className="text-xs text-slate-500 mb-6">
            Module A parses architectural blueprints, physical designs, and trade listings against the active pricing profile instantly.
          </p>

          <form onSubmit={handleUploadSubmit} className="space-y-6">
            
            {/* Metadata Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                  Client Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Lockheed Martin Corp"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full text-xs bg-slate-50 hover:bg-slate-100 focus:bg-white border border-slate-200 px-3 py-2 rounded-lg outline-none text-slate-800 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                  Client E-Mail Address
                </label>
                <input
                  type="email"
                  placeholder="e.g. procurement@lockheed.com"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  className="w-full text-xs bg-slate-50 hover:bg-slate-100 focus:bg-white border border-slate-200 px-3 py-2 rounded-lg outline-none text-slate-800 transition"
                />
              </div>
            </div>

            {/* Model Selection */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                Spatial Computer AI Engine
              </label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 font-mono p-2.5 rounded-lg text-slate-700 outline-none hover:bg-slate-100"
              >
                <optgroup label="Highly Recommended Multi-Page Vision Models">
                  <option value="gemini-3.5-flash">gemini-3.5-flash (Standard - Instant processing)</option>
                  <option value="gemini-3.1-pro-preview">gemini-3.1-pro-preview (Complex - High structural reasoning)</option>
                </optgroup>
                <optgroup label="Legacy & Advanced Spatial Platforms">
                  <option value="gemini-2.5-pro">gemini-2.5-pro (SME Blueprints Specialist)</option>
                </optgroup>
              </select>
              <p className="text-[10px] text-slate-400 mt-1.5">
                The AI Core uses spatial reasoning over architectural geometries to extract structural dimensions and calculate item rates automatically.
              </p>
            </div>

            {/* Ingestion Canvas Drop Area */}
            <div
              className={`border-2 border-dashed rounded-xl p-8 text-center transition relative ${
                dragActive ? "border-slate-800 bg-slate-50" : "border-slate-200 bg-slate-50/50 hover:border-slate-400"
              }`}
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept="image/*,application/pdf"
                onChange={handleFileInputChange}
              />

              {!fileAttached ? (
                <div className="flex flex-col items-center">
                  <Upload className="w-8 h-8 text-slate-400 mb-3" />
                  <p className="text-xs font-medium text-slate-700 mb-1">
                    Drag and drop your engineering blueprint here, or{" "}
                    <button type="button" onClick={triggerSearch} className="text-slate-900 underline font-semibold">
                      browse disk
                    </button>
                  </p>
                  <p className="text-[10px] text-slate-400">Supports design sheets, images (PNG/JPG), mechanical models or multi-page PDFs (up to 20MB)</p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  {fileAttached.type.includes("pdf") ? (
                    <FileText className="w-8 h-8 text-slate-700 mb-3" />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-slate-700 mb-3" />
                  )}
                  <p className="text-xs font-semibold text-slate-800 mb-1">{fileAttached.name}</p>
                  <p className="text-[10px] text-zinc-400 font-mono uppercase">
                    {fileAttached.type} {fileAttached.size ? `• ${(fileAttached.size / 1024).toFixed(1)} KB` : ""}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFileAttached(null);
                      setFileBase64(null);
                    }}
                    className="text-[10px] text-red-500 underline mt-3 font-semibold hover:text-red-700"
                  >
                    Remove attachment
                  </button>
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="bg-red-50 text-red-800 p-3 rounded-lg text-xs border border-red-200 flex items-center">
                <AlertTriangle className="w-4 h-4 mr-2 text-red-600 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Ingestion Submit Block */}
            {!uploading ? (
              <button
                type="submit"
                disabled={!fileAttached}
                className={`w-full py-2.5 rounded-lg text-xs font-semibold transition tracking-wider uppercase text-white bg-slate-900 hover:bg-slate-950 ${
                  !fileAttached ? "opacity-50 cursor-not-allowed" : "shadow-md active:scale-95"
                }`}
              >
                Assemble & Estimate Draft Proposal
              </button>
            ) : (
              <div className="bg-slate-900 text-white rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-white/15">
                  <div className="flex items-center space-x-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span className="text-xs font-semibold tracking-wider uppercase text-emerald-400">
                      Background worker running (async thread)
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 uppercase">
                    Task ID: #{Date.now().toString().slice(-6)}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-1000 ease-out"
                    style={{ width: `${(currentStep / steps.length) * 100}%` }}
                  ></div>
                </div>

                {/* Simulated Steps log */}
                <div className="space-y-2 mt-4 max-h-[140px] overflow-y-auto pr-1">
                  {stepsLog.map((log, i) => (
                    <p key={i} className="text-[11px] font-mono text-zinc-300 animate-slide-up">
                      {log}
                    </p>
                  ))}
                  {currentStep < steps.length && (
                    <div className="flex items-center space-x-2 text-[11px] font-mono text-emerald-400 italic">
                      <span className="animate-pulse">⏳</span>
                      <span className="animate-pulse">{steps[currentStep]}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

          </form>
        </div>
      </div>

      {/* Quick Test Blueprint Samples (Side Panel) */}
      <div className="lg:col-span-4 space-y-6">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800 text-sm">SME Blueprints Sandbox</h3>
            <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <p className="text-xs text-slate-500 mb-4 leading-relaxed">
            Don't have an industrial blueprint on hand? Load one of our pre-coded realistic specifications drafts to test the parser instantly.
          </p>

          <div className="space-y-4">
            {samples.map((sample) => (
              <button
                key={sample.id}
                onClick={() => loadSample(sample)}
                type="button"
                className="w-full text-left p-3.5 rounded-lg border border-slate-100 hover:border-slate-300 bg-slate-50 hover:bg-slate-100/50 transition duration-150 flex items-start space-x-3 group"
              >
                <div className="mt-0.5 bg-slate-200 group-hover:bg-slate-300 p-2 rounded-lg text-slate-700 transition flex-shrink-0">
                  {sample.icon === "bracket" ? (
                    <ImageIcon className="w-4 h-4" />
                  ) : sample.icon === "grate" ? (
                    <FileText className="w-4 h-4 text-blue-600" />
                  ) : (
                    <FileText className="w-4 h-4 text-emerald-600" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-xs text-slate-800 flex items-center justify-between">
                    <span className="truncate">{sample.name}</span>
                    <span className="bg-slate-200 text-slate-600 text-[9px] px-1 rounded uppercase font-mono tracking-wider font-bold">
                      {sample.type.split("/")[1]}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-sans font-semibold mt-0.5">Contact: {sample.client}</p>
                  <p className="text-[10.5px] text-slate-600 mt-1 leading-normal line-clamp-2">{sample.description}</p>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center space-x-2 text-[10.5px] text-slate-400">
            <span className="text-slate-500 font-semibold select-none">Active pricing context:</span>
            <span className="text-slate-700 font-bold bg-slate-100 px-1.5 py-0.5 rounded truncate max-w-[140px] block" title={activeConfigCompanyName}>
              {activeConfigCompanyName || "Apex Fab"}
            </span>
          </div>
        </div>
      </div>

    </div>
  );
}
