import React, { useState, useEffect } from "react";
import { QuoteRequest, QuoteLineItem, SmeConfig } from "../types";
import { 
  Eye, CheckSquare, Trash2, Coins, Calendar, Mail, FileText, CheckCircle2, 
  X, AlertCircle, Sparkles, Send, Copy, ArrowRight, Printer 
} from "lucide-react";

interface ReviewDashboardProps {
  selectedQuoteId: string | null;
  onClearSelectedQuote: () => void;
  activeConfig: SmeConfig | null;
}

export default function ReviewDashboard({ selectedQuoteId, onClearSelectedQuote, activeConfig }: ReviewDashboardProps) {
  const [quotes, setQuotes] = useState<QuoteRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Selected single quote detail state
  const [selectedDetails, setSelectedDetails] = useState<{
    quote_request: QuoteRequest;
    line_items: QuoteLineItem[];
  } | null>(null);
  const [detailsLoading, setDetailsLoading] = useState<boolean>(false);

  // Approval flow states
  const [approving, setApproving] = useState<boolean>(false);
  const [approvedHtml, setApprovedHtml] = useState<string | null>(null);
  const [showEmailPreview, setShowEmailPreview] = useState<boolean>(false);

  useEffect(() => {
    fetchQuotes();
  }, []);

  useEffect(() => {
    if (selectedQuoteId) {
      fetchQuoteDetails(selectedQuoteId);
    }
  }, [selectedQuoteId]);

  const fetchQuotes = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/quotes");
      if (res.ok) {
        const data = await res.json();
        setQuotes(data);
      }
    } catch (err) {
      console.error("Error fetching quotes list:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchQuoteDetails = async (id: string) => {
    try {
      setDetailsLoading(true);
      setSelectedDetails(null);
      const res = await fetch(`/api/quotes/${id}/details`);
      if (res.ok) {
        const data = await res.json();
        setSelectedDetails(data);
      }
    } catch (err) {
      console.error("Error retrieving quote details:", err);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      setApproving(true);
      const res = await fetch(`/api/quotes/${id}/approve`, {
        method: "PATCH"
      });
      if (res.ok) {
        const result = await res.json();
        setApprovedHtml(result.invoice_html);
        setShowEmailPreview(true);
        // Refresh items
        fetchQuotes();
        fetchQuoteDetails(id);
      }
    } catch (err) {
      console.error("Failed to approve quote:", err);
    } finally {
      setApproving(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to remove this calculation from database records?")) return;
    try {
      const res = await fetch(`/api/quotes/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        fetchQuotes();
        if (selectedDetails?.quote_request.id === id) {
          setSelectedDetails(null);
          onClearSelectedQuote();
        }
      }
    } catch (err) {
      console.error("Failed to delete quote:", err);
    }
  };

  // UI state colors helper
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "processing":
        return (
          <span className="bg-amber-100 text-amber-800 text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-full flex items-center justify-center w-fit animate-pulse">
            <span className="inline-block w-1.5 h-1.5 bg-amber-500 rounded-full mr-1.5"></span>
            Queued Scan
          </span>
        );
      case "ready_for_review":
        return (
          <span className="bg-orange-100 text-orange-850 text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-full flex items-center justify-center w-fit">
            <span className="inline-block w-1.5 h-1.5 bg-orange-600 rounded-full mr-1.5"></span>
            Ready Review
          </span>
        );
      case "sent":
        return (
          <span className="bg-green-150 text-green-800 text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-full flex items-center justify-center w-fit">
            <span className="inline-block w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5"></span>
            Sent to Client
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 font-sans" id="review-dashboard">
      
      {/* Column 1: Historical List of proposals in SQL DB */}
      <div className={`${selectedDetails ? "xl:col-span-5" : "xl:col-span-12"} space-y-4 transition-all duration-300`}>
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 tracking-tight">Trade Estimation Logs</h2>
              <p className="text-xs text-slate-500">Live PostgreSQL `quote_requests` table index</p>
            </div>
            <button 
              onClick={fetchQuotes}
              className="text-xs text-slate-500 underline font-semibold hover:text-slate-800"
            >
              Refresh Table
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-12" id="logs-loading">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-slate-700"></div>
            </div>
          ) : quotes.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 border border-dashed rounded-lg" id="logs-empty">
              <FileText className="w-8 h-8 text-slate-350 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-600">No quotes ingested yet</p>
              <p className="text-[10px] text-slate-400 mt-1">Upload an industrial blueprint above to populate metrics.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[550px] overflow-y-auto pr-1">
              {quotes.map((q) => (
                <div
                  key={q.id}
                  onClick={() => {
                    fetchQuoteDetails(q.id);
                    onClearSelectedQuote();
                  }}
                  className={`p-3.5 rounded-lg border text-left transition duration-150 cursor-pointer flex flex-col justify-between hover:bg-slate-50 ${
                    selectedDetails?.quote_request.id === q.id
                      ? "border-slate-800 bg-slate-50/50 shadow-sm"
                      : "border-slate-100 bg-white"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-xs text-slate-800 truncate">{q.client_name}</p>
                      <p className="text-[10px] text-slate-400 truncate">{q.client_email}</p>
                    </div>
                    {getStatusBadge(q.status)}
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-50 flex items-center justify-between text-[11px]">
                    <div className="flex items-center space-x-1.5 text-slate-500">
                      <FileText className="w-3 h-3 text-slate-400" />
                      <span className="truncate max-w-[150px]" title={q.file_name}>{q.file_name}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      {q.total_price ? (
                        <span className="font-bold text-slate-900 font-mono">
                          ${q.total_price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      ) : (
                        <span className="text-[10px] text-zinc-400 italic font-mono">Calculating...</span>
                      )}
                      
                      <button
                        onClick={(e) => handleDelete(q.id, e)}
                        className="text-slate-300 hover:text-red-500 rounded p-1 transition"
                        title="Delete from PostgreSQL archive"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Column 2: Audit Worksheet Panel (Detailed spreadsheet for selected quote) */}
      {selectedDetails && (
        <div className="xl:col-span-7 space-y-4 animate-fade-in" id="review-worksheet">
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
            
            {/* Header */}
            <div className="p-4 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <span className="text-[10px] font-bold bg-slate-800 text-slate-300 uppercase px-2 py-0.5 rounded font-mono">
                  PROPOSAL #{selectedDetails.quote_request.id}
                </span>
                <h3 className="font-semibold text-sm mt-1">{selectedDetails.quote_request.client_name}</h3>
              </div>
              <button
                onClick={() => {
                  setSelectedDetails(null);
                  onClearSelectedQuote();
                }}
                className="text-slate-400 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* AI Estimation Note summary card */}
            <div className="p-5 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-start space-x-2.5">
                <Sparkles className="w-4.5 h-4.5 text-zinc-600 mt-0.5 flex-shrink-0" />
                <div className="text-xs">
                  <p className="font-bold text-slate-800">Gemini Meticulous Space reasoning Summary:</p>
                  <p className="text-slate-600 italic leading-relaxed mt-1 line-clamp-3 select-all" title={selectedDetails.quote_request.raw_analysis_summary}>
                    {selectedDetails.quote_request.raw_analysis_summary || "Mathematical drafting analysis results empty/uncalculated."}
                  </p>
                </div>
              </div>
            </div>

            {/* Detail Tables spreadsheet */}
            <div className="p-5 space-y-5">
              <div className="overflow-x-auto">
                <table className="w-full text-left font-sans text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider text-[10px] bg-slate-50">
                      <th className="p-3">Component / Labor Service</th>
                      <th className="p-3 text-center">Qty</th>
                      <th className="p-3 text-right">SME Base Cost</th>
                      <th className="p-3 text-right">Price Charged (Markup)</th>
                      <th className="p-3 text-right">Draft Row Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedDetails.line_items.map((li) => (
                      <tr key={li.id} className="hover:bg-slate-50/30">
                        <td className="p-3">
                          <p className="font-semibold text-slate-800">{li.item_name}</p>
                          <p className="text-[10px] text-slate-400 italic mt-0.5 leading-normal">{li.source_derivation_notes}</p>
                        </td>
                        <td className="p-3 text-center font-semibold font-mono text-slate-700">{li.quantity}</td>
                        <td className="p-3 text-right text-slate-500 font-mono">
                          ${li.cost_per_unit.toFixed(2)}
                        </td>
                        <td className="p-3 text-right text-slate-700 font-mono font-semibold">
                          ${li.price_per_unit.toFixed(2)}
                        </td>
                        <td className="p-3 text-right font-bold text-slate-900 font-mono">
                          ${(li.price_per_unit * li.quantity).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mathematical breakdown board */}
              <div className="bg-slate-50 rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-4 border border-slate-100 text-xs font-sans">
                <div className="border-b md:border-b-0 md:border-r border-slate-200/60 pb-3 md:pb-0 md:pr-4">
                  <p className="text-slate-400 font-semibold uppercase tracking-wide text-[9.5px]">Calculated Base Cost</p>
                  <p className="text-lg font-bold text-slate-850 font-mono mt-1">
                    ${selectedDetails.quote_request.total_cost?.toLocaleString(undefined, { minimumFractionDigits: 2 }) || "0.00"}
                  </p>
                </div>

                <div className="border-b md:border-b-0 md:border-r border-slate-200/60 pb-3 md:pb-0 md:px-4">
                  <p className="text-slate-400 font-semibold uppercase tracking-wide text-[9.5px]">Markup Percentage</p>
                  <p className="text-lg font-bold text-amber-600 font-mono mt-1">
                    +{activeConfig?.baseline_markup_percentage || 35}%
                  </p>
                </div>

                <div className="md:pl-4">
                  <p className="text-slate-400 font-semibold uppercase tracking-wide text-[10px]">Client Target Price</p>
                  <p className="text-xl font-black text-slate-900 font-mono mt-0.5">
                    ${selectedDetails.quote_request.total_price?.toLocaleString(undefined, { minimumFractionDigits: 2 }) || "0.00"}
                  </p>
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="pt-3 border-t border-slate-100 flex justify-between items-center gap-2">
                <div className="text-[10px] text-slate-400">
                  Created at {new Date(selectedDetails.quote_request.created_at).toLocaleString()}
                </div>
                
                {selectedDetails.quote_request.status !== "sent" ? (
                  <button
                    onClick={() => handleApprove(selectedDetails.quote_request.id)}
                    disabled={approving}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-4 py-2 rounded-lg flex items-center space-x-1.5 transition active:scale-95 shadow-md shadow-emerald-100"
                  >
                    <CheckSquare className="w-4 h-4" />
                    <span>{approving ? "Dispatching..." : "One-Click Approve & Dispatches"}</span>
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        // Re-trigger visual preview
                        handleApprove(selectedDetails.quote_request.id);
                      }}
                      className="bg-zinc-800 text-white font-semibold text-xs px-3 py-2 rounded-lg hover:bg-zinc-950 flex items-center space-x-1.5 transition"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Re-Preview invoice</span>
                    </button>
                    <span className="bg-emerald-100 text-emerald-800 border border-emerald-250 px-3 py-2 rounded-lg text-xs font-semibold flex items-center font-sans">
                      ✔️ Email finalized
                    </span>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Slide overlay / Modal: E-Mail & HTML Invoice SendGrid preview */}
      {showEmailPreview && approvedHtml && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center p-4 transition-all"
          id="email-modal"
          onClick={() => setShowEmailPreview(false)}
        >
          <div 
            className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="bg-slate-900 p-4 text-white flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <Send className="w-4 h-4 text-emerald-400" />
                <span className="font-semibold text-xs tracking-wider uppercase font-sans">
                  Resend System Gateway - Broadcast Transmission Log
                </span>
              </div>
              <button 
                onClick={() => setShowEmailPreview(false)}
                className="text-slate-400 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Email dispatch parameters metadata banner */}
            <div className="bg-slate-100 p-4 border-b border-slate-200 text-xs text-slate-600 space-y-1.5 font-mono">
              <div className="flex"><span className="w-20 font-semibold text-slate-500">Subject:</span> B2B Manufacturing Proposal • Ready for approval</div>
              <div className="flex"><span className="w-20 font-semibold text-slate-500">Recipient:</span> {selectedDetails?.quote_request.client_email}</div>
              <div className="flex"><span className="w-20 font-semibold text-slate-500">Gateway:</span> sendgrid-api-pool [Sandbox Simulation]</div>
              <div className="flex"><span className="w-20 font-semibold text-slate-500">Status:</span> Broadcast Successful (200 OK)</div>
            </div>

            {/* Render HTML representation in scroll frame */}
            <div className="flex-1 overflow-y-auto bg-slate-50 p-6 flex justify-center">
              <div 
                className="w-full select-all shadow-md bg-white rounded-lg p-2"
                dangerouslySetInnerHTML={{ __html: approvedHtml }}
              />
            </div>

            {/* Modal actions */}
            <div className="bg-slate-50 border-t border-slate-200 p-4 flex justify-between items-center">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(approvedHtml);
                  alert("Raw HTML Invoice template copied to clipboard!");
                }}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center space-x-1 underline"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy HTML Code</span>
              </button>

              <button
                onClick={() => {
                  const printWin = window.open("", "_blank");
                  if (printWin) {
                    printWin.document.write(approvedHtml);
                    printWin.document.close();
                    printWin.focus();
                    printWin.print();
                  }
                }}
                className="bg-slate-900 text-white font-semibold text-xs px-4 py-2 rounded-lg hover:bg-slate-950 flex items-center space-x-1.5 transition"
              >
                <Printer className="w-4 h-4" />
                <span>Print Invoice</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
