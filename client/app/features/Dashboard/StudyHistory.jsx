import { useState, useEffect, useMemo } from "react";
import { Download, RotateCcw } from "lucide-react";
import * as sound from "../../utils/audio";
import { parseMarkdownToHTML } from "../../utils/markdown";

export default function StudyHistory({ username, isDarkMode, onStartSoloStudy }) {
  const [historyList, setHistoryList] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [historyQuery, setHistoryQuery] = useState("");

  useEffect(() => {
    document.documentElement.classList.add("study-history-page-lock");
    document.body.classList.add("study-history-page-lock");
    return () => {
      document.documentElement.classList.remove("study-history-page-lock");
      document.body.classList.remove("study-history-page-lock");
    };
  }, []);

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const historyKey = `kaevrix_study_history_${username}`;
      const savedHistory = localStorage.getItem(historyKey);
      if (savedHistory) {
        let parsed = JSON.parse(savedHistory);
        if (Array.isArray(parsed)) {
          let migrated = false;
          parsed = parsed.map(item => {
            if (item.notes && (item.notes.includes("→") || item.notes.includes("->") || item.notes.includes("=>"))) {
              item.notes = item.notes
                .replace(/[\u2192\u2794\u279c\u27a1]/g, "-->")
                .replace(/->/g, "-->")
                .replace(/=>/g, "==>");
              migrated = true;
            }
            return item;
          });
          if (migrated) {
            localStorage.setItem(historyKey, JSON.stringify(parsed));
          }

          setHistoryList(parsed);
          if (parsed.length > 0) {
            setSelectedItem(parsed[0]);
          }
        }
      }
    } catch (e) {
      console.error("Failed to load study history:", e);
    }
  }, [username]);

  // Telemetry Readouts
  const stats = useMemo(() => {
    if (historyList.length === 0) return { totalTopics: 0, totalVideos: 0, lastStudyDate: "N/A" };
    const topicsSet = new Set(historyList.map(h => h.topic));
    const dates = historyList.map(h => new Date(h.timestamp));
    const latestDate = new Date(Math.max(...dates));

    return {
      totalTopics: topicsSet.size,
      totalVideos: historyList.length,
      lastStudyDate: latestDate.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "2-digit" })
    };
  }, [historyList]);

  const filteredHistory = useMemo(() => {
    const query = historyQuery.trim().toLowerCase();
    if (!query) return historyList;
    return historyList.filter(item =>
      [item.topic, item.video?.title, item.video?.channel]
        .some(value => String(value || "").toLowerCase().includes(query))
    );
  }, [historyList, historyQuery]);

  // Handle PDF Print/Download for saved notes
  const handleDownloadNotes = (item) => {
    if (!item) return;
    sound.playClockTick();

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.zIndex = "-9999";
    document.body.appendChild(iframe);

    const htmlContent = parseMarkdownToHTML(item.notes);
    const doc = iframe.contentWindow.document;

    doc.open();
    doc.write(`
      <html>
        <head>
          <title>${item.video.title.replace(/[^a-z0-9]/gi, "_")} - Study Guide</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@400;500;700;900&display=swap');
            body {
              font-family: 'Inter', sans-serif;
              padding: 40px;
              color: #0f172a;
              line-height: 1.8;
              font-size: 14px;
            }
            h1, h2, h3 {
              font-family: 'Outfit', sans-serif;
              font-weight: 900;
              letter-spacing: -0.02em;
              line-height: 1.2;
              color: #ea580c;
              border-bottom: 2px solid #ffedd5;
              padding-bottom: 8px;
              margin-top: 30px;
            }
            h1 { font-size: 28px; }
            h2 { font-size: 22px; }
            h3 { font-size: 18px; color: #f97316; border-bottom: none; }
            code {
              font-family: 'Menlo', 'Monaco', 'Courier New', monospace;
              background: #f1f5f9;
              padding: 2px 6px;
              border-radius: 4px;
              color: #ef4444;
              font-size: 13px;
            }
            pre {
              background: #0f172a;
              color: #f8fafc;
              padding: 16px;
              border-radius: 12px;
              overflow-x: auto;
              border: 1px solid #1e293b;
            }
            pre code {
              background: transparent;
              color: #e2e8f0;
              padding: 0;
            }
            blockquote {
              border-left: 4px solid #ff6a00;
              background: #fff7ed;
              margin: 1.5em 0;
              padding: 12px 20px;
              border-radius: 0 8px 8px 0;
              color: #475569;
              font-style: italic;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 20px 0;
            }
            th, td {
              border: 1px solid #e2e8f0;
              padding: 12px;
              text-align: left;
            }
            th {
              background-color: #f8fafc;
              font-weight: 700;
              color: #0f172a;
            }
            ul, ol {
              padding-left: 24px;
            }
            li {
              margin-bottom: 8px;
            }
            a {
              color: #ff6a00;
              text-decoration: none;
            }
            @media print {
              body { padding: 0; }
              pre { white-space: pre-wrap; word-wrap: break-word; }
            }
          </style>
        </head>
        <body>
          ${htmlContent}
        </body>
      </html>
    `);
    doc.close();

    iframe.contentWindow.focus();

    iframe.contentWindow.addEventListener("afterprint", () => {
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 2000);
    });

    setTimeout(() => {
      iframe.contentWindow.print();
    }, 500);
  };

  const handleItemSelect = (item) => {
    sound.playClockTick();
    setSelectedItem(item);
  };

  const handleRevisitClick = (item) => {
    if (onStartSoloStudy && item) {
      sound.playMatchFound();
      // Pass the video details structure matching standard video object
      onStartSoloStudy({
        id: item.video.id || item.video.videoId,
        videoId: item.video.videoId || item.video.id,
        title: item.video.title,
        channel: item.video.channel,
        url: item.video.url
      });
    }
  };

  return (
    <div style={{
      fontFamily: "var(--font-gamer)",
      color: "var(--text-light)",
      display: "flex",
      flexDirection: "column",
      gap: "24px",
      width: "100%"
    }} className="study-history-page">
      <style>{`
        @keyframes sweepLine {
          0% { left: -100%; }
          100% { left: 150%; }
        }
        .chrono-card {
          border: 0;
          border-left: 2px solid ${isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.14)"};
          background: transparent;
          border-radius: 0;
          padding: 14px 12px 14px 16px;
          cursor: pointer;
          transition: background 0.2s ease, border-color 0.2s ease;
          position: relative;
          overflow: visible;
        }
        .chrono-card:hover {
          background: ${isDarkMode ? "rgba(255, 106, 0, 0.055)" : "rgba(234,88,12,0.045)"};
          border-left-color: rgba(255,106,0,.65);
        }
        .chrono-card-active {
          border-left: 3px solid #ff6a00 !important;
          background: ${isDarkMode ? "linear-gradient(90deg, rgba(255,106,0,.12), transparent)" : "linear-gradient(90deg, rgba(234,88,12,.1), transparent)"} !important;
          box-shadow: none;
        }
        .study-history-search:focus {
          border-bottom-color: #ff6a00 !important;
        }
        .chrono-card::after {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 50%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255, 106, 0, 0.1), transparent);
          transform: skewX(-25deg);
          transition: 0.75s;
        }
        .chrono-card:hover::after {
          animation: sweepLine 1.2s ease-in-out forwards;
        }
        .history-hud-panel {
          position: relative;
          padding: 20px 0;
          background: transparent;
          border: 0;
          border-radius: 0;
        }
        .history-corner-bracket {
          position: absolute;
          width: 10px;
          height: 10px;
          border-color: #ff6a00;
          border-style: solid;
          opacity: 0.35;
          pointer-events: none;
          transition: all 0.3s ease;
        }
        .history-hud-panel:hover .history-corner-bracket {
          opacity: 0.85;
          filter: drop-shadow(0 0 4px #ff6a00);
        }
        .hist-bracket-tl { top: -1px; left: -1px; border-width: 2px 0 0 2px; }
        .hist-bracket-tr { top: -1px; right: -1px; border-width: 2px 2px 0 0; }
        .hist-bracket-bl { bottom: -1px; left: -1px; border-width: 0 0 2px 2px; }
        .hist-bracket-br { bottom: -1px; right: -1px; border-width: 0 2px 2px 0; }

      `}</style>

      {/* 1. High-Tech Header Section */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-end",
        borderBottom: isDarkMode ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.08)",
        paddingBottom: "16px",
        flexWrap: "wrap",
        gap: "16px"
      }}>
        <div>
          <h2 style={{
            fontSize: "36px",
            fontWeight: "900",
            margin: "6px 0 0 0",
            fontFamily: "var(--font-outfit)",
            letterSpacing: "-1.5px",
            background: "linear-gradient(135deg, #ff6a00, #ffb300)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            color: isDarkMode ? "transparent" : "#ea580c"
          }}>
            Study History
          </h2>
          <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: "4px 0 0 0", fontFamily: "sans-serif" }}>
            Every completed solo-study run, ready to review or resume.
          </p>
        </div>

        {/* Telemetry Stats widgets */}
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <div className="history-hud-panel" style={{ position: "relative", padding: "8px 12px", minWidth: "80px", borderRight: "1px solid rgba(148,163,184,.2)" }}>
            <div className="history-corner-bracket hist-bracket-tl" />
            <div className="history-corner-bracket hist-bracket-tr" />
            <div style={{ fontSize: "9px", color: "var(--text-muted)", letterSpacing: "1.5px", fontWeight: 800 }}>TOPICS</div>
            <div style={{ fontSize: "18px", fontWeight: "900", color: "#ff6a00", marginTop: "2px" }}>{stats.totalTopics}</div>
          </div>
          <div className="history-hud-panel" style={{ position: "relative", padding: "8px 12px", minWidth: "80px", borderRight: "1px solid rgba(148,163,184,.2)" }}>
            <div className="history-corner-bracket hist-bracket-tl" />
            <div className="history-corner-bracket hist-bracket-tr" />
            <div style={{ fontSize: "9px", color: "var(--text-muted)", letterSpacing: "1.5px", fontWeight: 800 }}>RUNS SAVED</div>
            <div style={{ fontSize: "18px", fontWeight: "900", color: "#ff6a00", marginTop: "2px" }}>{stats.totalVideos}</div>
          </div>
          <div className="history-hud-panel" style={{ position: "relative", padding: "8px 12px", minWidth: "120px" }}>
            <div className="history-corner-bracket hist-bracket-tl" />
            <div className="history-corner-bracket hist-bracket-tr" />
            <div style={{ fontSize: "9px", color: "var(--text-muted)", letterSpacing: "1.5px", fontWeight: 800 }}>LAST RUN</div>
            <div style={{ fontSize: "16px", fontWeight: "900", color: "var(--text-light)", marginTop: "4px" }}>{stats.lastStudyDate}</div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {historyList.length === 0 ? (
        <div style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          padding: "44px 0 32px",
          textAlign: "left",
          borderTop: "1px solid rgba(148,163,184,.18)"
        }}>
          <span style={{ color: "#ff6a00", fontSize: "10px", fontWeight: 900, letterSpacing: "2px" }}>NO RUNS LOGGED</span>
          <h3 style={{ fontSize: "24px", fontWeight: "900", margin: "10px 0 8px", fontFamily: "var(--font-outfit)" }}>Your next study run starts a new record.</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "13px", maxWidth: "460px", margin: 0, fontFamily: "sans-serif", lineHeight: "1.6" }}>
            You haven't completed any Solo Study guides yet. Complete study videos in the Pathfinder module to compile guides.
          </p>
        </div>
      ) : (
        /* 2. Main Double-Panel HUD Layout */
        <div className="study-history-grid">
          {/* LEFT SIDEBAR: Timeline List */}
          <div style={{
            display: "flex",
            flexDirection: "column",
            gap: "2px",
            minWidth: 0
          }} className="study-history-list custom-scrollbar">
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", paddingBottom: "14px", borderBottom: "1px solid rgba(148,163,184,.18)", marginBottom: "8px" }}>
              <div style={{ color: "var(--text-light)", fontSize: "13px", fontWeight: 800, letterSpacing: ".4px" }}>YOUR STUDY RUNS</div>
              <input
                className="study-history-search"
                type="search"
                value={historyQuery}
                onChange={event => setHistoryQuery(event.target.value)}
                placeholder="Search topic, lesson, or creator"
                aria-label="Search study history"
                style={{ width: "100%", boxSizing: "border-box", padding: "10px 2px", border: 0, borderBottom: "1px solid rgba(148,163,184,.28)", borderRadius: 0, outline: "none", background: "transparent", color: "var(--text-light)", font: "13px var(--font-sans)" }}
              />
            </div>
            {filteredHistory.length === 0 && (
              <div style={{ color: "var(--text-muted)", fontSize: "13px", padding: "16px 0" }}>
                {historyQuery ? "No study runs match that search." : "No study runs yet."}
              </div>
            )}
            {filteredHistory.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              const dateStr = new Date(item.timestamp).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric"
              });

              return (
                <div
                  key={item.id}
                  onClick={() => handleItemSelect(item)}
                  className={`chrono-card ${isSelected ? "chrono-card-active" : ""}`}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                    <span style={{
                      fontSize: "9px",
                      background: "rgba(255, 106, 0, 0.12)",
                      color: "#ff6a00",
                      padding: "2px 8px",
                      borderRadius: "10px",
                      fontWeight: "900",
                      letterSpacing: "0.5px"
                    }}>
                      {item.topic && item.topic.toUpperCase().substring(0, 16)}
                    </span>
                    <span style={{ fontSize: "10px", color: "var(--text-muted)", fontWeight: "600" }}>
                      {dateStr}
                    </span>
                  </div>

                  <h4 style={{
                    fontSize: "13px",
                    fontWeight: "800",
                    margin: "0 0 4px 0",
                    color: isSelected ? "#ff6a00" : "var(--text-light)",
                    lineHeight: "1.4",
                    fontFamily: "var(--font-outfit)",
                    display: "-webkit-box",
                    WebkitLineClamp: "2",
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden"
                  }}>
                    {item.video.title}
                  </h4>
                  <div style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>
                    📺 {item.video.channel}
                  </div>
                </div>
              );
            })}
          </div>

          {/* RIGHT VIEWPORT: Content Detail View */}
          <div style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            boxSizing: "border-box"
          }} className="history-detail-panel history-hud-panel">
            <div className="history-corner-bracket hist-bracket-tl" />
            <div className="history-corner-bracket hist-bracket-tr" />
            <div className="history-corner-bracket hist-bracket-bl" />
            <div className="history-corner-bracket hist-bracket-br" />

            {selectedItem ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div style={{ width: "100%" }}>
                  {selectedItem.video.videoId && (
                    <div style={{ width: "100%", aspectRatio: "16 / 9" }}>
                      <iframe
                        width="100%"
                        height="100%"
                        src={`https://www.youtube.com/embed/${selectedItem.video.videoId}`}
                        title="YouTube video player"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        style={{
                          display: "block",
                          width: "100%",
                          height: "100%",
                          borderRadius: "12px",
                          border: "1px solid rgba(255, 106, 0, 0.22)"
                        }}
                      />
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", flexWrap: "wrap" }}>
                    <button
                      onClick={() => handleRevisitClick(selectedItem)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "9px 14px",
                        borderRadius: "8px",
                        background: "linear-gradient(135deg, #ff6a00, #ea580c)",
                        border: "none",
                        color: "#fff",
                        fontSize: "12px",
                        fontWeight: "900",
                        cursor: "pointer",
                        boxShadow: "0 4px 12px rgba(255, 106, 0, 0.25)",
                        transition: "all 0.2s"
                      }}
                      onMouseOver={e => e.currentTarget.style.filter = "brightness(1.1)"}
                      onMouseOut={e => e.currentTarget.style.filter = "none"}
                    >
                      <RotateCcw size={15} strokeWidth={2.5} aria-hidden="true" />
                      <span>Revisit Training</span>
                    </button>
                    <button
                      onClick={() => handleDownloadNotes(selectedItem)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "9px 14px",
                        borderRadius: "8px",
                        background: "transparent",
                        border: isDarkMode ? "1px solid rgba(255,255,255,0.14)" : "1px solid rgba(15,23,42,0.18)",
                        color: "var(--text-light)",
                        fontSize: "12px",
                        fontWeight: "800",
                        cursor: "pointer",
                        transition: "all 0.2s"
                      }}
                      onMouseOver={e => e.currentTarget.style.background = isDarkMode ? "rgba(255,255,255,0.08)" : "#f1f5f9"}
                      onMouseOut={e => e.currentTarget.style.background = "transparent"}
                    >
                      <Download size={15} strokeWidth={2.25} aria-hidden="true" />
                      <span>Download Notes PDF</span>
                    </button>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", minHeight: "350px", color: "var(--text-muted)" }}>
                Select a completed study deck from the list to view its details.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
