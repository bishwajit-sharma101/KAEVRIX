"use client";

import React, { memo, useEffect } from "react";
import { parseMarkdownToHTML } from "../../../utils/markdown";

export const StudyNotesContent = memo(({ notes, isDarkMode, isFocusMode = false }) => {
  const sanitizeCode = (rawCode) => {
    let code = rawCode
      // Collapse multi-dash arrows first to prevent parser confusion
      .replace(/-{3,}>>/g, "->流通->") // Temporary placeholder for sequence arrow
      .replace(/-{3,}/g, "-") // Collapse all other multi-dashes to a single dash
      .replace(/->流通->/g, "->>") // Restore sequence arrow
      .replace(/={3,}>/g, "==>")
      // Normalize standard arrow styles without overriding sequence arrows
      .replace(/[\u2192\u2794\u279c\u27a1]/g, "-->") // Unicode right arrows
      .replace(/->(?!>)/g, "-->") // Standard flowchart arrow
      .replace(/=>(?!>)/g, "==>") // Thick flowchart arrow
      .replace(/[\u2190]/g, "<--") // Unicode left arrow
      .replace(/<-(?!<)/g, "<--")
      .trim();

    // Process line-by-line to sanitize nested quotes and tag-like content inside node labels
    const lines = code.split("\n");
    const processedLines = lines.map((line) => {
      return line.replace(
        /([a-zA-Z0-9_-]+)([\(\[\{])"([\s\S]*?)"([\)\}\]])/g,
        (match, nodeName, openBrack, content, closeBrack) => {
          const sanitizedContent = content
            .replace(/"/g, "'")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
          return `${nodeName}${openBrack}"${sanitizedContent}"${closeBrack}`;
        }
      );
    });

    return processedLines.join("\n");
  };

  useEffect(() => {
    if (typeof window !== "undefined" && notes && notes.includes("```mermaid")) {
      const renderMermaid = async () => {
        if (!window.mermaid) return;
        try {
          window.mermaid.initialize({
            startOnLoad: false,
            theme: isDarkMode ? "dark" : "default",
            securityLevel: "loose",
            fontFamily: "var(--font-sans)",
            flowchart: { useMaxWidth: true, htmlLabels: true },
          });

          let retries = 0;
          const attemptRender = async () => {
            const elements = document.querySelectorAll(".mermaid");
            const uncompiled = Array.from(elements).filter(
              (el) => !el.querySelector("svg") && !el.querySelector(".mermaid-error-box")
            );

            if (uncompiled.length === 0) {
              if (retries < 6) {
                retries++;
                setTimeout(attemptRender, 100);
              }
              return;
            }

            for (let i = 0; i < uncompiled.length; i++) {
              const el = uncompiled[i];
              const code = sanitizeCode(el.textContent);
              const id = `mermaid-svg-${Date.now()}-${i}`;
              try {
                const { svg } = await window.mermaid.render(id, code);
                el.innerHTML = svg;
              } catch (err) {
                console.error("Failed to render mermaid diagram:", err);
                const errEl = document.getElementById(id);
                if (errEl) errEl.remove();
                const bindEl = document.getElementById(`d${id}`);
                if (bindEl) bindEl.remove();

                el.innerHTML = `
                  <div class="mermaid-error-box" style="
                    background: ${isDarkMode ? "rgba(239, 68, 68, 0.05)" : "#fef2f2"};
                    border: 1px solid ${isDarkMode ? "rgba(239, 68, 68, 0.2)" : "#fec2c2"};
                    border-radius: 12px;
                    padding: 20px;
                    text-align: left;
                    font-family: var(--font-sans);
                    max-width: 600px;
                    margin: 0 auto;
                  ">
                    <div style="display: flex; align-items: center; gap: 8px; color: ${
                      isDarkMode ? "#f87171" : "#dc2626"
                    }; font-weight: 800; font-size: 14.5px; margin-bottom: 8px;">
                      ⚠️ Unable to Parse Diagram Syntax
                    </div>
                    <div style="font-size: 12.5px; color: ${
                      isDarkMode ? "#94a3b8" : "#475569"
                    }; line-height: 1.5; margin-bottom: 12px;">
                      The AI generated diagram contains a syntax mistake. Try using the **Regenerate** option to rebuild notes for this milestone.
                    </div>
                    <details style="cursor: pointer;">
                      <summary style="font-size: 12px; font-weight: 700; color: ${
                        isDarkMode ? "#64748b" : "#94a3b8"
                      }; outline: none;">
                        View Raw Source Code
                      </summary>
                      <pre style="
                        margin-top: 8px;
                        padding: 12px;
                        border-radius: 8px;
                        background: ${isDarkMode ? "#0d1321" : "#f8fafc"};
                        color: ${isDarkMode ? "#e2e8f0" : "#0f172a"};
                        font-size: 12px;
                        font-family: monospace;
                        overflow-x: auto;
                        white-space: pre-wrap;
                        text-align: left;
                      ">${code}</pre>
                    </details>
                  </div>
                `;
              }
            }
          };

          await attemptRender();
        } catch (err) {
          console.error("Mermaid execution failed:", err);
        }
      };

      if (window.mermaid) {
        renderMermaid();
      } else {
        const script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js";
        script.async = true;
        script.onload = async () => {
          try {
            renderMermaid();
          } catch (err) {
            console.error("Mermaid script onload run failed:", err);
          }
        };
        document.body.appendChild(script);
      }
    }
  }, [notes, isDarkMode, isFocusMode]);

  return (
    <div
      className={`study-notes-document ${isDarkMode ? "notes-dark" : "notes-light"} ${
        isFocusMode ? "focus-mode" : ""
      }`}
      style={{ lineHeight: "1.8", fontSize: "15px", textAlign: "left" }}
      dangerouslySetInnerHTML={{ __html: parseMarkdownToHTML(notes) }}
    />
  );
});

export default StudyNotesContent;
