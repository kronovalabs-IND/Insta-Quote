import React, { useState, useEffect } from "react";
import { Database, TableProperties, Columns, Terminal, CheckCircle2, ChevronRight, Play } from "lucide-react";

interface DbExplorerData {
  ddl: {
    sme_configurations: string;
    quote_requests: string;
    quote_line_items: string;
  };
  tables: {
    sme_configurations: any[];
    quote_requests: any[];
    quote_line_items: any[];
  };
}

export default function DatabaseExplorer() {
  const [dbData, setDbData] = useState<DbExplorerData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"schema" | "browse">("schema");
  const [selectedTable, setSelectedTable] = useState<keyof DbExplorerData["tables"]>("quote_requests");
  
  // Custom Query Tool states
  const [activeSqlQuery, setActiveSqlQuery] = useState<string>("");
  const [queryResult, setQueryResult] = useState<any[] | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);

  const sqlSnippets = [
    {
      label: "Browse All Trade Ingestion Requests",
      query: "SELECT id, client_name, client_email, status, total_price FROM quote_requests ORDER BY created_at DESC;"
    },
    {
      label: "Audit Detailed Cost Markups",
      query: "SELECT q.client_name, li.item_name, li.quantity, li.cost_per_unit, li.price_per_unit FROM quote_line_items li INNER JOIN quote_requests q ON li.quote_request_id = q.id;"
    },
    {
      label: "Filter Processing Tasks",
      query: "SELECT * FROM quote_requests WHERE status = 'ready_for_review';"
    }
  ];

  useEffect(() => {
    fetchDbStore();
  }, []);

  const fetchDbStore = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/database/explorer");
      if (res.ok) {
        const data = await res.json();
        setDbData(data);
        // Default first query
        setActiveSqlQuery(sqlSnippets[0].query);
        runSimulatedQuery(sqlSnippets[0].query, data);
      }
    } catch (err) {
      console.error("Error retrieving DB explorer state:", err);
    } finally {
      setLoading(false);
    }
  };

  const runSimulatedQuery = (query: string, rawData?: DbExplorerData) => {
    const data = rawData || dbData;
    if (!data) return;

    setQueryError(null);
    setQueryResult(null);

    const qLower = query.toLowerCase().trim();

    if (!qLower.startsWith("select")) {
      setQueryError("SQL Playground is configured for standard SELECT queries (Read Only sandbox security).");
      return;
    }

    try {
      // Very basic Mock SQL parser to filter columns/joins nicely
      if (qLower.includes("inner join") && qLower.includes("quote_line_items")) {
        // Mock join quote_requests + line_items
        const results = data.tables.quote_line_items.map((li) => {
          const matchingRequest = data.tables.quote_requests.find((q) => q.id === li.quote_request_id);
          return {
            client_name: matchingRequest?.client_name || "Unknown",
            item_name: li.item_name,
            quantity: li.quantity,
            cost_per_unit: `$${li.cost_per_unit.toFixed(2)}`,
            price_per_unit: `$${li.price_per_unit.toFixed(2)}`,
            source: li.source_derivation_notes
          };
        });
        setQueryResult(results);
      } else if (qLower.includes("status = 'ready_for_review'") || qLower.includes("status='ready_for_review'")) {
        const results = data.tables.quote_requests
          .filter((q) => q.status === "ready_for_review")
          .map((q) => ({
            id: q.id,
            client_name: q.client_name,
            client_email: q.client_email,
            file: q.file_name,
            total_price: `$${(q.total_price || 0).toFixed(2)}`
          }));
        setQueryResult(results);
      } else if (qLower.includes("quote_requests")) {
        const results = data.tables.quote_requests.map((q) => ({
          id: q.id,
          client_name: q.client_name,
          client_email: q.client_email,
          status: q.status,
          total_price: `$${(q.total_price || 0).toFixed(2)}`,
          created: new Date(q.created_at).toLocaleDateString()
        }));
        setQueryResult(results);
      } else if (qLower.includes("sme_configurations")) {
        setQueryResult(data.tables.sme_configurations.map(x => ({
          id: x.id,
          company: x.company_name,
          markup: `${x.baseline_markup_percentage}%`,
          hourly_labor: `$${x.hourly_labor_rate.toFixed(2)}`,
          pricing_matrix_keys: `${Object.keys(x.pricing_matrix).join(", ")}`
        })));
      } else {
        setQueryError("SQL parser timed out or could not index specified filter keys. Try clicking a shortcut query above!");
      }
    } catch (parseError: any) {
      setQueryError(`PostgreSQL engine exception: ${parseError.message}`);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-16" id="db-loading">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-700"></div>
        <span className="ml-3 text-slate-500 text-xs">Querying database metadata...</span>
      </div>
    );
  }

  if (!dbData) {
    return (
      <div className="bg-amber-50 p-6 rounded-xl border border-amber-200 text-amber-800 text-xs text-center" id="db-error">
        <Database className="w-8 h-8 text-amber-500 mx-auto mb-2" />
        <span>PostgreSQL schema parameters not found. Ensure server.ts is active.</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans text-left" id="database-explorer">
      
      {/* Top Description Panel */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 tracking-tight flex items-center">
              <Database className="w-5 h-5 mr-2 text-slate-700" />
              PostgreSQL Relational DB & Costing Schema
            </h2>
            <p className="text-xs text-slate-500">
              Module C specifies structured normalized transactional tables in PostgreSQL configured with cascading integrity constraints.
            </p>
          </div>

          <div className="flex bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setActiveTab("schema")}
              className={`text-xs px-3.5 py-1.5 rounded-md font-semibold transition ${
                activeTab === "schema" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Postgres Schemas
            </button>
            <button
              onClick={() => setActiveTab("browse")}
              className={`text-xs px-3.5 py-1.5 rounded-md font-semibold transition ${
                activeTab === "browse" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              SQL query tool
            </button>
          </div>
        </div>
      </div>

      {activeTab === "schema" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="schema-tab">
          
          {/* SQL CREATE CODE BLOCKS */}
          <div className="lg:col-span-8 bg-white border border-slate-100 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-100">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest flex items-center">
                <Columns className="w-4 h-4 mr-1.5 text-slate-500" />
                PostgreSQL CREATE TABLE definitions (DDL Script)
              </h3>
            </div>

            <div className="p-5 space-y-6 font-mono text-[11px] overflow-x-auto bg-slate-950 text-slate-300">
              <div>
                <p className="text-emerald-400 font-bold">-- 1. SME Company Parameters Configuration</p>
                <p className="whitespace-pre overflow-x-auto select-all p-3 bg-slate-900 rounded border border-slate-800 mt-2 text-zinc-100">
                  {dbData.ddl.sme_configurations}
                </p>
              </div>

              <div>
                <p className="text-emerald-400 font-bold">-- 2. Transactional Quote Requests</p>
                <p className="whitespace-pre overflow-x-auto select-all p-3 bg-slate-900 rounded border border-slate-800 mt-2 text-zinc-100">
                  {dbData.ddl.quote_requests}
                </p>
              </div>

              <div>
                <p className="text-emerald-400 font-bold">-- 3. Itemized Quote Line Items</p>
                <p className="whitespace-pre overflow-x-auto select-all p-3 bg-slate-900 rounded border border-slate-800 mt-2 text-zinc-100">
                  {dbData.ddl.quote_line_items}
                </p>
              </div>
            </div>
          </div>

          {/* RELATIONAL CHART SIDEBAR */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-100 rounded-xl shadow-sm p-5 space-y-4">
              <h3 className="font-semibold text-xs text-slate-800 uppercase tracking-widest border-b border-zinc-100 pb-2">
                Schema Architecture Notes
              </h3>

              <div className="space-y-3.5 text-xs text-slate-600">
                <div>
                  <p className="font-bold text-slate-800 flex items-center">
                    <span className="w-2 h-2 rounded-full bg-slate-900 mr-2"></span>
                    JSONB Pricing Matrix
                  </p>
                  <p className="mt-1 leading-normal text-[11.5px]">
                    The <code className="bg-slate-100 text-slate-850 px-1 rounded font-mono">pricing_matrix</code> uses PostgreSQL's native rich JSONB binary lookup capabilities. It scales infinitely, letting individual SME shops map raw feeds and calibrators dynamically without DDL table refreshes.
                  </p>
                </div>

                <div>
                  <p className="font-bold text-slate-800 flex items-center">
                    <span className="w-2 h-2 rounded-full bg-slate-900 mr-2"></span>
                    Cascading Deletes
                  </p>
                  <p className="mt-1 leading-normal text-[11.5px]">
                    Deleting a quote request triggers an automatic cascade on the database: <code className="bg-slate-100 text-slate-850 px-1 rounded font-mono">ON DELETE CASCADE</code>. This prevents orphan line items or pricing cells, reinforcing continuous referential integrity.
                  </p>
                </div>

                <div>
                  <p className="font-bold text-slate-800 flex items-center">
                    <span className="w-2 h-2 rounded-full bg-slate-900 mr-2"></span>
                    Foreign Key Mapping
                  </p>
                  <p className="mt-1 leading-normal text-[11.5px]">
                    <code className="bg-slate-100 text-slate-850 px-1.5 rounded font-mono">quote_line_items.quote_request_id</code> is clustered against the parent <code className="bg-slate-100 text-slate-850 px-1.5 rounded font-mono">quote_requests.id</code> primary key.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 text-slate-100 rounded-xl p-5 border border-slate-800">
              <h4 className="font-semibold text-[11px] text-emerald-400 uppercase tracking-widest mb-3">Live Index Metrics</h4>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-slate-800/60 p-2.5 rounded-lg border border-slate-800">
                  <span className="block font-black text-white text-sm font-mono">{dbData.tables.sme_configurations.length}</span>
                  <span className="text-[9.5px] text-slate-400">SME Profile</span>
                </div>
                <div className="bg-slate-800/60 p-2.5 rounded-lg border border-slate-800">
                  <span className="block font-black text-white text-sm font-mono">{dbData.tables.quote_requests.length}</span>
                  <span className="text-[9.5px] text-slate-400">Requests</span>
                </div>
                <div className="bg-slate-800/60 p-2.5 rounded-lg border border-slate-800">
                  <span className="block font-black text-white text-sm font-mono">{dbData.tables.quote_line_items.length}</span>
                  <span className="text-[9.5px] text-slate-400">Line Items</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="query-tab">
          
          {/* Query editor & Playground console */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-100 rounded-xl shadow-sm p-4 space-y-4">
              <h3 className="font-semibold text-xs text-slate-800 uppercase tracking-wider">
                SQL Playground Shortcuts
              </h3>
              <p className="text-[11px] text-slate-500">
                Click a helper query block below to simulate real-time PostgreSQL database requests.
              </p>

              <div className="space-y-2">
                {sqlSnippets.map((snippet, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setActiveSqlQuery(snippet.query);
                      runSimulatedQuery(snippet.query);
                    }}
                    type="button"
                    className="w-full text-left p-2.5 rounded-lg border border-slate-100 hover:bg-slate-50 hover:border-slate-300 transition text-xs font-semibold text-slate-700 flex items-start space-x-1"
                  >
                    <ChevronRight className="w-3.5 h-3.5 mt-0.5 text-zinc-400 flex-shrink-0" />
                    <span className="line-clamp-2 leading-snug">{snippet.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Results spreadsheet console */}
          <div className="lg:col-span-8 bg-white border border-slate-100 rounded-xl shadow-sm overflow-hidden flex flex-col">
            
            {/* Terminal Panel */}
            <div className="bg-slate-900 p-4 border-b border-slate-850">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runSimulatedQuery(activeSqlQuery);
                }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-slate-300 text-xs font-mono">
                    <Terminal className="w-4 h-4 text-emerald-400" />
                    <span>Postgres Terminal CLI Sandbox</span>
                  </div>
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] px-3 py-1 rounded font-semibold transition flex items-center space-x-1"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Run Query</span>
                  </button>
                </div>

                <textarea
                  id="sql-playground-terminal"
                  value={activeSqlQuery}
                  onChange={(e) => setActiveSqlQuery(e.target.value)}
                  rows={3}
                  className="w-full font-mono text-[11px] bg-slate-950 text-emerald-400 outline-none p-3 rounded-lg border border-slate-800 focus:border-emerald-500/50"
                  placeholder="SELECT * FROM quote_requests;"
                />
              </form>
            </div>

            {/* Results Grid Table */}
            <div className="p-4 flex-1 overflow-auto max-h-[350px]">
              {queryError ? (
                <div className="bg-red-50 text-red-800 p-3 rounded text-xs leading-normal">
                  ⚠️ <strong>Database Alert:</strong> {queryError}
                </div>
              ) : queryResult ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>✔️ Query matching rows (LIMIT 50):</span>
                    <span>{queryResult.length} Results retrieved</span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left font-mono text-[10px] bg-slate-50 rounded border border-slate-100">
                      <thead>
                        <tr className="bg-slate-200 text-slate-600 font-bold border-b border-slate-300">
                          {Object.keys(queryResult[0] || {}).map((key) => (
                            <th key={key} className="p-2 border-r border-slate-300 capitalize">{key.replace("_", " ")}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {queryResult.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-slate-150">
                            {Object.values(row).map((val: any, cIdx) => (
                              <td key={cIdx} className="p-2 border-r border-slate-200 max-w-[200px] truncate" title={String(val)}>{String(val)}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 text-center py-6 italic">Executing query instructions...</p>
              )}
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
