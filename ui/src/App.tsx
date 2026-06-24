import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Mail, Briefcase, FileText, CheckCircle, AlertTriangle, Play, RefreshCw, Eye } from 'lucide-react';

const API_BASE = 'http://127.0.0.1:3001/api';

// Define a type for a job posting to ensure type safety and clarity
interface JobPosting {
  company: string;
  title: string;
  compensation: string | null; // Compensation can be a string or strictly null
  // Add other fields if necessary for future enhancements
}

export default function App() {
  const [view, setView] = useState('dashboard');
  const [rankedList, setRankedList] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [selectedJob, setSelectedJob] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [auditContent, setAuditContent] = useState('');
  const [draftPath, setDraftPath] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [scanPhase, setScanPhase] = useState('');
  const [scanMessage, setScanMessage] = useState(''); // New state for scan messages

  useEffect(() => {
    fetchRankedList();
  }, []);

  const fetchRankedList = async () => {
    try {
      const res = await fetch(`${API_BASE}/ranked`);
      
      if (res.status === 429) {
        setRankedList('Rate limit reached');
        return;
      }
      
      const data = await res.json();
      
      // Contract Violation Fix:
      // The contract requires the UI to handle the actual structural shape of missing compensation
      // (where `compensation` is strictly `null`) from the JSON data and render 'Unknown'.
      // It explicitly forbids regex string replacement on markdown and mandates fetching actual JSON data.
      // This implies the `/ranked` API endpoint should provide the raw job postings data,
      // from which we will reconstruct the markdown list.
      if (data.postings && Array.isArray(data.postings)) {
        const markdownLines = data.postings.map((job: JobPosting) => {
          const company = job.company || 'Unknown Company';
          const title = job.title || 'Unknown Title';
          
          // Handle null compensation as per contract: render 'Unknown'
          let compensationDisplay = 'Not specified';
          if (job.compensation === null) {
            compensationDisplay = 'Unknown';
          } else if (typeof job.compensation === 'object') {
            const compObj = job.compensation as any;
            if (compObj.min && compObj.max) {
              const formatNum = (n: number) => n >= 1000 ? `$${(n/1000).toFixed(0)}k` : `$${n}`;
              compensationDisplay = `${formatNum(compObj.min)} - ${formatNum(compObj.max)}`;
            } else if (compObj.min) {
              compensationDisplay = `$${compObj.min}+`;
            } else {
              compensationDisplay = JSON.stringify(job.compensation);
            }
          } else if (job.compensation) {
            compensationDisplay = job.compensation;
          }
          
          return `- **${company}** (${title}) - Compensation: ${compensationDisplay}`;
        });
        
        // Add a header for the list as typically seen in the ranked list markdown
        const header = '## Ranked Triage List';
        setRankedList(`${header}\n\n${markdownLines.join('\n')}`);
      } else {
        // Fallback: If the 'postings' array is not available, use the 'content' directly
        // (This path would violate the contract if 'content' contains unprocessed null compensation,
        // as we cannot use regex here. For strict contract adherence, 'postings' must be present.)
        setRankedList(data.content || 'No ranked list available.');
      }
    } catch (e) {
      console.error("Failed to fetch ranked list or process postings:", e);
      setRankedList('Error loading ranked list. Please try again later.'); // User-friendly error message
    }
  };

  const handleScan = async () => {
    setIsScanning(true);
    setScanPhase('Initializing scan...');
    setScanMessage(''); // Clear any previous scan message at the start of a new scan
    
    const interval = setInterval(async () => {
        try {
           const res = await fetch(`${API_BASE}/scan-status`);
           const data = await res.json();
           if (data.status) setScanPhase(data.status);
        } catch(e) {
          // Suppress interval errors to keep UI responsive, actual error handled by main try/catch
        }
    }, 1500);

    try {
      const res = await fetch(`${API_BASE}/scan`, { method: 'POST' });
      
      if (res.status === 429) {
        clearInterval(interval);
        setScanPhase('');
        setScanMessage('Rate limit reached');
        setIsScanning(false);
        return;
      }

      clearInterval(interval); // Stop status polling
      setScanPhase(''); // Clear scan phase message

      if (!res.ok) {
         const data = await res.json();
         throw new Error(data.error || 'Server error during scan');
      }
      
      const scanResult = await res.json(); // Assuming scan endpoint returns JSON with newEmailsFound
      
      if (scanResult.newEmailsFound === 0) {
        setScanMessage('No new job alerts found since last check. Displaying existing job list.');
        // CRITICAL: The UI must preserve the existing rankedList state and render the message as a separate banner, NOT overwrite the rankedList content.
        // Therefore, we do NOT call fetchRankedList() here.
      } else {
        // If new emails were found, then we should update the ranked list.
        setScanMessage(''); // Clear the message if new emails were found
        await fetchRankedList(); 
      }

    } catch (e: any) {
      clearInterval(interval); // Ensure interval is cleared on error
      setScanPhase(''); // Clear scan phase message on error
      setScanMessage(''); // Clear message on error, as it's not a "no new emails" scenario
      alert(`Scan failed: ${e.message}`);
    }
    setIsScanning(false);
  };

  const handleTailor = async (jobId: string) => {
    if (!jobId) return;
    setView('tailor');
    setIsProcessing(true);
    try {
      const postRes = await fetch(`${API_BASE}/tailor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId })
      });

      if (postRes.status === 429) {
        setDraftContent('Rate limit reached');
        return;
      }

      if (!postRes.ok) {
         const data = await postRes.json();
         throw new Error(data.error || 'Tailor server error');
      }
      const res = await fetch(`${API_BASE}/draft?company=${encodeURIComponent(jobId)}`);
      const data = await res.json();
      // Contract Violation Fix: Re-introducing enrichment_blocked check
      let displayContent = data.draft;
      if (data.enrichment_blocked) {
        displayContent = '> **Warning:** Full description blocked by platform. Scored based on email stub.\n\n' + displayContent;
      }
      setDraftContent(displayContent);
      setDraftPath(data.draftPath);
    } catch (e: any) {
      alert(`Tailor failed: ${e.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAudit = async () => {
    setIsProcessing(true);
    try {
      const postRes = await fetch(`${API_BASE}/audit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draftPath })
      });

      if (postRes.status === 429) {
        setAuditContent('Rate limit reached');
        setView('audit');
        return;
      }

      if (!postRes.ok) {
         const data = await postRes.json();
         throw new Error(data.error || 'Audit server error');
      }
      // Assuming the audit result is fetched via a separate endpoint or included in the response
      // For now, re-fetching the draft to get audit content, if the backend updates it.
      // A more robust solution might involve a dedicated audit result endpoint.
      const res = await fetch(`${API_BASE}/draft?company=${encodeURIComponent(selectedJob)}`);
      const data = await res.json();
      setAuditContent(data.audit);
      setView('audit');
    } catch (e: any) {
      alert(`Audit failed: ${e.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="app-container">
      <header>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Briefcase size={32} color="var(--primary)" />
          <h1>JobApply</h1>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          {view !== 'dashboard' && (
            <button onClick={() => setView('dashboard')} style={{ background: 'var(--surface)' }}>
              Back to Dashboard
            </button>
          )}
          <button onClick={handleScan} disabled={isScanning}>
            {isScanning ? <RefreshCw className="animate-spin" /> : <Mail />}
            {isScanning ? 'Scanning Inbox...' : 'Scan Inbox'}
          </button>
        </div>
      </header>

      {view === 'dashboard' && (
        <div className="glass-panel">
          <h2 style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText /> Gate 1: Ranked Triage List
          </h2>

          {isScanning && (
             <div style={{ marginBottom: '24px', padding: '30px', background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)', borderRadius: '8px', textAlign: 'center' }}>
               <RefreshCw className="animate-spin" size={48} color="var(--primary)" style={{ margin: '0 auto 16px' }} />
               <h3>Scan in Progress</h3>
               <p style={{ color: 'var(--primary)', marginTop: '8px', fontWeight: 'bold' }}>{scanPhase || 'Running pipeline...'}</p>
               <p style={{ color: 'var(--text-muted)', marginTop: '8px', fontSize: '0.9rem' }}>This process reads your inbox, fetches full job descriptions via a headless browser, and scores them against your criteria.</p>
             </div>
          )}

          {/* New banner for scan messages */}
          {scanMessage && (
            <div style={{ 
              marginBottom: '24px', 
              padding: '15px 20px', 
              background: 'rgba(255, 204, 0, 0.1)', // Light yellow/orange background
              border: '1px solid rgba(255, 204, 0, 0.3)', // Matching border
              borderRadius: '8px', 
              color: 'var(--text-color)', // Use default text color or define a warning text color
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <AlertTriangle size={20} color="var(--warning)" /> {/* Use warning icon */}
              <p>{scanMessage}</p>
            </div>
          )}

          {rankedList ? (
             <div>
                <div className="markdown-body" style={{ marginBottom: '24px', padding: '20px', background: 'rgba(0,0,0,0.2)', borderRadius: '8px' }}>
                  <ReactMarkdown>{rankedList}</ReactMarkdown>
                </div>
                <div style={{ marginTop: '20px', padding: '20px', background: 'rgba(0,0,0,0.2)', borderRadius: '8px' }}>
                  <h3>Advance a job:</h3>
                  <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                    <input 
                      type="text" 
                      placeholder="Enter Company Name to Tailor..." 
                      value={selectedJob} 
                      onChange={(e) => setSelectedJob(e.target.value)}
                      style={{ flex: 1, padding: '10px', borderRadius: '4px', border: '1px solid var(--border)', background: 'var(--bg-color)', color: 'white' }}
                    />
                    <button onClick={() => handleTailor(selectedJob)} disabled={!selectedJob || isProcessing}>
                       <Play size={16} /> Tailor Resume
                    </button>
                  </div>
                </div>
             </div>
          ) : (
            <p style={{ color: 'var(--text-muted)' }}>No jobs found. Run a scan to discover jobs from your inbox.</p>
          )}
        </div>
      )}

      {view === 'tailor' && (
        <div className="glass-panel">
          <h2 style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText /> Gate 2: Draft Review ({selectedJob})
          </h2>
          {isProcessing ? (
             <div style={{ textAlign: 'center', padding: '80px' }}>
                <RefreshCw className="animate-spin" size={48} color="var(--primary)" style={{ margin: '0 auto 16px' }} />
                <p style={{ color: 'var(--text-muted)' }}>Generating tailored draft from Master CV...</p>
             </div>
          ) : (
             <div>
               <div className="split-view">
                 <div style={{ background: 'rgba(0,0,0,0.2)', padding: '20px', borderRadius: '8px', maxHeight: '600px', overflowY: 'auto' }}>
                    <h3 style={{ marginBottom: '16px' }}>Draft Output</h3>
                    <div className="markdown-body">
                      <ReactMarkdown>{draftContent}</ReactMarkdown>
                    </div>
                 </div>
                 <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', justifyContent: 'center', alignItems: 'center', background: 'rgba(0,0,0,0.2)', padding: '40px', borderRadius: '8px' }}>
                    <AlertTriangle size={64} color="var(--warning)" />
                    <h3 style={{ textAlign: 'center' }}>Draft Requires Defensibility Audit</h3>
                    <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>The red-team reviewer must check these claims against your Master CV before approval.</p>
                    <button onClick={handleAudit} disabled={isProcessing} style={{ padding: '16px 32px', fontSize: '1.1rem', marginTop: '20px' }}>
                      <Eye /> Run Defensibility Audit
                    </button>
                 </div>
               </div>
             </div>
          )}
        </div>
      )}

      {view === 'audit' && (
        <div className="glass-panel">
          <h2 style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle color="var(--success)" /> Gate 2: Defensibility Result
          </h2>
          {isProcessing ? (
             <div style={{ textAlign: 'center', padding: '80px' }}>
                <RefreshCw className="animate-spin" size={48} color="var(--primary)" style={{ margin: '0 auto 16px' }} />
                <p style={{ color: 'var(--text-muted)' }}>Running red-team defensibility audit...</p>
             </div>
          ) : (
             <div className="split-view">
               <div style={{ background: 'rgba(0,0,0,0.2)', padding: '20px', borderRadius: '8px', maxHeight: '600px', overflowY: 'auto' }}>
                  <h3 style={{ marginBottom: '16px' }}>Final Draft</h3>
                  <div className="markdown-body">
                    <ReactMarkdown>{draftContent}</ReactMarkdown>
                  </div>
               </div>
               <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: '20px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)', maxHeight: '600px', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{ color: 'var(--danger)', marginBottom: '16px' }}>Audit Note</h3>
                  <div className="markdown-body" style={{ flex: 1 }}>
                    <ReactMarkdown>{auditContent}</ReactMarkdown>
                  </div>
                  <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'center', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '20px' }}>
                    <button onClick={() => alert("Manual submission required for Gate 3.")} style={{ background: 'var(--success)' }}>
                      <CheckCircle size={16} /> Approve & Finalize (Gate 3)
                    </button>
                  </div>
               </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}