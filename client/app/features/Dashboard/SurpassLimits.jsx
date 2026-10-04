import { useState, useEffect, useRef } from "react";

/* ─── TRACK DATA ──────────────────────────────────────────────── */
const TRACKS = [
  {
    src: "/motivation.mpeg",
    segments: [
      { start: 0, end: 3900, words: ["PEOPLE", "ARE", "NOTHING", "BUT", "TOOLS", "TO", "ME."], style: "quote", size: "lg" },
      { start: 3900, end: 5500, words: ["ALL", "OF", "THEM."], style: "impact", size: "xl" },
      { start: 5500, end: 7200, words: ["I", "DON'T", "CARE"], style: "quote", size: "lg" },
      { start: 7200, end: 9000, words: ["WHAT", "I", "HAVE", "TO", "DO", "TO", "WIN."], style: "quote", size: "lg" },
      { start: 9000, end: 10500, words: ["I", "DON'T", "CARE"], style: "quote", size: "lg" },
      { start: 10500, end: 12800, words: ["WHAT", "I", "HAVE", "TO", "SACRIFICE."], style: "quote", size: "lg" },
      { start: 12800, end: 17500, words: ["IN", "THIS", "WORLD,", "WINNING", "IS", "EVERYTHING."], style: "proclamation", size: "lg" },
      { start: 17500, end: 21500, words: ["AND", "IN", "THE", "END", "I AM", "GOING", "TO", "WIN..."], style: "whisper", size: "lg" },
      { start: 21500, end: 25000, words: ["...THAT'S", "ALL", "THAT", "MATTERS."], style: "whisper", size: "xl" },
      { start: 25000, end: 28500, words: ["SURPASS", "YOUR", "LIMITS."], style: "limitbreak", size: "hero" },
      { start: 28500, end: 32000, words: ["FOCUS.", "CONQUER."], style: "limitbreak", size: "hero" },
      { start: 32000, end: 34032, words: ["GO", "DOMINATE."], style: "limitbreak", size: "hero" },
    ],
    beatDrop: 25000,
  },
  {
    src: "/motivation2.mp3",
    segments: [
      { start: 0, end: 2400, words: ["DON'T", "YOU", "DARE", "GIVE", "UP", "AGAIN."], style: "rage", size: "hero" },
      { start: 2400, end: 3500, words: ["ALL", "YOU'VE", "DONE"], style: "quote", size: "lg" },
      { start: 3500, end: 4500, words: ["IS", "GIVE", "UP"], style: "quote", size: "lg" },
      { start: 4500, end: 5820, words: ["INSTEAD", "OF", "FACING", "YOUR", "PROBLEMS."], style: "quote", size: "lg" },
      { start: 5820, end: 6800, words: ["YOU", "LOCKED", "US", "AWAY"], style: "whisper", size: "lg" },
      { start: 6800, end: 7800, words: ["AND", "HID", "IN", "THE", "DARKNESS"], style: "whisper", size: "lg" },
      { start: 7800, end: 8800, words: ["BECAUSE", "IT", "WAS", "THE", "EASIEST"], style: "whisper", size: "lg" },
      { start: 8800, end: 10360, words: ["THING", "TO", "DO."], style: "whisper", size: "lg" },
      { start: 10360, end: 11500, words: ["AND", "NOW,"], style: "quote", size: "lg" },
      { start: 11500, end: 13000, words: ["AFTER", "ALL", "YOU", "DID,"], style: "quote", size: "lg" },
      { start: 13000, end: 14500, words: ["YOU'RE", "ACTING", "LIKE", "THIS"], style: "quote", size: "lg" },
      { start: 14500, end: 15800, words: ["JUST", "BECAUSE", "YOU", "MADE", "A", "MISTAKE"], style: "quote", size: "lg" },
      { start: 15800, end: 17280, words: ["THAT", "YOU", "CAN'T", "FIX?"], style: "quote", size: "lg" },
      { start: 17280, end: 18500, words: ["THIS", "DOESN'T", "MEAN"], style: "impact", size: "xl" },
      { start: 18500, end: 19840, words: ["YOU'RE", "ALLOWED", "TO", "RUN", "AWAY", "AND", "CRY!"], style: "impact", size: "xl" },
      { start: 20640, end: 21800, words: ["THINK", "ABOUT", "IT."], style: "proclamation", size: "lg" },
      { start: 21800, end: 23200, words: ["YOU", "HAD", "THE", "GUTS"], style: "proclamation", size: "lg" },
      { start: 23200, end: 24680, words: ["TO", "MAKE", "EVERYTHING", "ELSE", "HAPPEN,", "RIGHT?"], style: "proclamation", size: "lg" },
      { start: 25160, end: 27160, words: ["YOU", "DID", "THAT."], style: "impact", size: "xl" },
      { start: 27160, end: 28500, words: ["MAYBE", "YOU", "WEREN'T", "CHOSEN,"], style: "whisper", size: "lg" },
      { start: 28500, end: 29800, words: ["MAYBE", "NO", "ONE", "WANTED", "YOU,"], style: "whisper", size: "lg" },
      { start: 29800, end: 31320, words: ["AND", "MAYBE", "YOU", "CAN'T", "BE", "FORGIVEN."], style: "whisper", size: "lg" },
      { start: 31320, end: 33000, words: ["BUT", "YOU", "STILL", "HAVE", "TO"], style: "limitbreak", size: "xl" },
      { start: 33000, end: 34500, words: ["STAND", "YOUR", "GROUND"], style: "limitbreak", size: "hero" },
      { start: 34500, end: 36000, words: ["WITHOUT", "MAKING", "EXCUSES", "FOR", "YOURSELF!"], style: "limitbreak", size: "xl" },
    ],
    beatDrop: 31320,
  },
  {
    src: "/motivation3.mp3",
    segments: [
      { start: 0, end: 3000, words: ["VICTORY", "DOESN'T", "COME"], style: "proclamation", size: "xl" },
      { start: 3000, end: 7000, words: ["TO", "THE", "STRONGEST,", "FASTEST,", "OR", "SMARTEST."], style: "proclamation", size: "lg" },
      { start: 8000, end: 10000, words: ["IT", "COMES", "TO", "THOSE"], style: "limitbreak", size: "xl" },
      { start: 10000, end: 14000, words: ["WHO", "DO", "ANYTHING", "TO", "ACHIEVE", "IT."], style: "limitbreak", size: "hero" },
    ],
    beatDrop: 8000,
  },
  {
    src: "/motivation4.mp3",
    segments: [
      { start: 0, end: 2500, words: ["WHAT", "ARE", "YOU", "DOING?"], style: "rage", size: "xl" },
      { start: 3000, end: 5000, words: ["WHY", "ARE", "YOU"], style: "quote", size: "xl" },
      { start: 5000, end: 7000, words: ["STILL", "HOLDING", "BACK?"], style: "quote", size: "xl" },
      { start: 8000, end: 9500, words: ["HAVE", "YOU", "FORGOTTEN"], style: "whisper", size: "xl" },
      { start: 9500, end: 11000, words: ["WHAT", "THEY", "SAID","TO","US"], style: "whisper", size: "xl" },
      { start: 11000, end: 12500, words: ["WHAT", "THEY", "DID?"], style: "impact", size: "xl" },
      { start: 12500, end: 14500, words: ["THEY", "THINK", "YOU'RE A", "MONSTER."], style: "rage", size: "lg" },
      { start: 15000, end: 17500, words: ["PROVE", "THEM.", "RIGHT."], style: "command", size: "xl" },
      { start: 18000, end: 19500, words: ["FIGHT!"], style: "limitbreak", size: "hero" },
      { start: 19500, end: 26000, words: ["OR", "BE", "FORGOTTEN."], style: "limitbreak", size: "hero" },
    ],
    beatDrop: 18000,
  },
];

/* ─── COMPONENT ───────────────────────────────────────────────── */
export default function SurpassLimits({ onClose, trackIndex, isExitIntercept, onForceExit }) {
  const [trackIdx] = useState(() => (trackIndex !== undefined ? trackIndex : Math.floor(Math.random() * TRACKS.length)));
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef(null);

  const track = TRACKS[trackIdx];

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = 1.0;
      audio.play().catch(() => {});
    }

    const enterFullscreen = () => {
      const docEl = document.documentElement;
      if (docEl.requestFullscreen && !document.fullscreenElement) {
        docEl.requestFullscreen().catch((err) => {
          console.warn("Fullscreen request failed:", err);
        });
      }
      if (audioRef.current && audioRef.current.paused) {
        audioRef.current.play().catch(() => {});
      }
    };

    enterFullscreen();

    window.addEventListener("click", enterFullscreen);
    window.addEventListener("keydown", enterFullscreen);

    return () => {
      if (audio) { audio.pause(); audio.currentTime = 0; }
      window.removeEventListener("click", enterFullscreen);
      window.removeEventListener("keydown", enterFullscreen);

      if (document.fullscreenElement) {
        document.exitFullscreen().catch((err) => {
          console.warn("Exit fullscreen failed:", err);
        });
      }
    };
  }, []);

  const handleTimeUpdate = () => {
    if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
  };

  const currentMs = currentTime * 1000;
  const segment = track.segments.find(s => currentMs >= s.start && currentMs < s.end);

  const getWordDelay = (seg, index) => {
    if (seg.style === "impact" || seg.style === "limitbreak" || seg.style === "command") {
      return index * 0.06;
    } else if (seg.style === "rage") {
      return index * 0.2;
    }
    const dur = (seg.end - seg.start) / 1000;
    const baseDelay = Math.min(0.35, (dur * 0.6) / seg.words.length);
    return index * baseDelay;
  };

  const isIntense = segment && ["impact", "rage", "command", "limitbreak"].includes(segment.style);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700;900&family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Montserrat:wght@400;700;900&display=swap');

        .sl-root {
          position: fixed; inset: 0;
          background: #030303;
          z-index: 99999;
          overflow: hidden;
          display: flex; align-items: center; justify-content: center;
          flex-direction: column;
          color: #fff;
        }
        
        .sl-ambient-glow {
          position: absolute; inset: 0; pointer-events: none;
          background: radial-gradient(circle at 50% 50%, rgba(255,255,255,0.03) 0%, transparent 70%);
          z-index: 1;
        }
        .sl-vignette {
          position: absolute; inset: 0; pointer-events: none;
          background: radial-gradient(circle, transparent 40%, #000 120%);
          z-index: 10;
        }
        .sl-grain {
          position: absolute; inset: 0; pointer-events: none; z-index: 11;
          opacity: 0.04;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
        }

        .sl-exit {
          position: absolute; top: 32px; right: 32px; z-index: 50;
          background: transparent;
          border: none;
          color: rgba(255,255,255,0.3);
          font-family: 'Montserrat', sans-serif;
          font-weight: 700;
          font-size: 12px; letter-spacing: 3px;
          padding: 10px 20px;
          cursor: pointer; transition: color 0.3s ease;
        }
        .sl-exit:hover {
          color: #fff;
        }

        .sl-stage-container {
          position: relative;
          width: 100%; height: 100%;
          display: flex; align-items: center; justify-content: center;
          z-index: 5;
        }

        .sl-stage {
          width: 100%; padding: 0 4vw;
          text-align: center;
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          animation: cinematicZoom 10s ease-out forwards;
        }

        @keyframes cinematicZoom {
          0% { transform: scale(1); }
          100% { transform: scale(1.08); }
        }

        /* ─── TYPOGRAPHY STYLES ─── */
        
        .sl-line-text {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          line-height: 1.1;
        }
        
        .sl-word {
          display: inline-block;
          opacity: 0;
          margin: 0 0.15em;
          white-space: nowrap;
        }
        
        /* QUOTE */
        .style-quote .sl-line-text {
          font-family: 'Playfair Display', serif;
          font-style: italic; font-weight: 400; color: #e5e5e5;
        }
        .style-quote .sl-word {
          animation: fadeUp 1.2s cubic-bezier(0.2, 1, 0.3, 1) forwards;
        }
        @keyframes fadeUp {
          0% { opacity: 0; transform: translateY(15px); }
          100% { opacity: 1; transform: translateY(0); }
        }

        /* IMPACT */
        .style-impact .sl-line-text {
          font-family: 'Montserrat', sans-serif;
          font-weight: 900; color: #ffffff; text-transform: uppercase;
          letter-spacing: 0.1em;
          text-shadow: 0 10px 30px rgba(0,0,0,0.8);
        }
        .style-impact .sl-word {
          animation: stompIn 0.5s cubic-bezier(0.1, 0.9, 0.2, 1) forwards;
        }
        @keyframes stompIn {
          0% { opacity: 0; transform: scale(1.3); }
          50% { opacity: 1; }
          100% { opacity: 1; transform: scale(1); }
        }

        /* WHISPER */
        .style-whisper .sl-line-text {
          font-family: 'Playfair Display', serif;
          font-weight: 400; color: #a0a0a0;
          letter-spacing: 0.05em;
        }
        .style-whisper .sl-word {
          animation: slowFade 2s ease-out forwards;
        }
        @keyframes slowFade {
          0% { opacity: 0; }
          100% { opacity: 0.7; }
        }

        /* PROCLAMATION */
        .style-proclamation .sl-line-text {
          font-family: 'Cinzel', serif;
          font-weight: 700; color: #fdf5e6; text-transform: uppercase;
          letter-spacing: 0.15em;
        }
        .style-proclamation .sl-word {
          animation: riseMajestic 1.5s cubic-bezier(0.2, 1, 0.3, 1) forwards;
        }
        @keyframes riseMajestic {
          0% { opacity: 0; transform: translateY(20px) scale(0.95); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }

        /* RAGE */
        .style-rage .sl-line-text {
          font-family: 'Montserrat', sans-serif;
          font-weight: 900; color: #ff1111; text-transform: uppercase;
          letter-spacing: 0.15em;
          text-shadow: 0 0 60px rgba(255,0,0,0.7), 0 0 20px rgba(255,0,0,0.5);
        }
        .style-rage .sl-word {
          animation: rageStomp 0.4s cubic-bezier(0.1, 0.9, 0.2, 1) forwards;
        }
        @keyframes rageStomp {
          0% { opacity: 0; transform: scale(3) translateY(-10px); color: #fff; }
          40% { opacity: 1; transform: scale(0.9); }
          100% { opacity: 1; transform: scale(1); color: #ff1111; }
        }

        .rage-shake {
          animation: containerShake 0.6s cubic-bezier(.36,.07,.19,.97) both;
        }
        @keyframes containerShake {
          0% { transform: translate(0, 0); }
          10% { transform: translate(-15px, 12px); }
          20% { transform: translate(12px, -15px); }
          30% { transform: translate(-10px, 8px); }
          40% { transform: translate(8px, -10px); }
          50% { transform: translate(-6px, 4px); }
          60% { transform: translate(4px, -2px); }
          100% { transform: translate(0, 0); }
        }

        /* COMMAND */
        .style-command .sl-line-text {
          font-family: 'Cinzel', serif;
          font-weight: 900; color: #ff4444; text-transform: uppercase;
          letter-spacing: 0.2em;
        }
        .style-command .sl-word {
          animation: stompIn 0.4s cubic-bezier(0.1, 0.9, 0.2, 1) forwards;
        }

        /* LIMITBREAK */
        .style-limitbreak .sl-line-text {
          font-family: 'Montserrat', sans-serif;
          font-weight: 900; color: #ffffff; text-transform: uppercase;
          letter-spacing: 0.15em;
          text-shadow: 0 0 50px rgba(255,255,255,0.5);
        }
        .style-limitbreak .sl-word {
          animation: explodeIn 0.8s cubic-bezier(0.1, 0.9, 0.2, 1) forwards;
        }
        @keyframes explodeIn {
          0% { opacity: 0; transform: scale(0.8) translateY(20px); filter: brightness(2); }
          100% { opacity: 1; transform: scale(1) translateY(0); filter: brightness(1); }
        }
        
        /* Font Size mapping classes */
        .size-sm { font-size: clamp(18px, 2.5vw, 28px); }
        .size-md { font-size: clamp(28px, 4vw, 48px); }
        .size-lg { font-size: clamp(40px, 6vw, 70px); }
        .size-xl { font-size: clamp(55px, 9vw, 100px); }
        .size-hero { font-size: clamp(70px, 12vw, 150px); }
        
        /* Flash effect for intense segments */
        .sl-impact-flash {
          position: absolute; inset: 0; z-index: 20; pointer-events: none;
          background: #fff;
          animation: flashBang 0.7s ease-out forwards;
        }
        @keyframes flashBang {
          0% { opacity: 0.15; }
          100% { opacity: 0; }
        }

      `}</style>

      <div className="sl-root">
        <div className="sl-ambient-glow" />
        <div className="sl-vignette" />
        <div className="sl-grain" />

        {isExitIntercept ? (
          <div style={{ position: "absolute", bottom: "10%", display: "flex", gap: "20px", zIndex: 50, flexWrap: "wrap", justifyContent: "center", fontFamily: "'Montserrat', sans-serif" }}>
            <button
              onClick={onClose}
              style={{
                padding: "16px 32px",
                background: "#fff",
                border: "none",
                borderRadius: "4px",
                color: "#000",
                fontWeight: "900",
                fontSize: "14px",
                letterSpacing: "2px",
                cursor: "pointer",
                transition: "transform 0.2s, box-shadow 0.2s",
                boxShadow: "0 10px 30px rgba(255,255,255,0.2)"
              }}
              onMouseOver={e => { e.currentTarget.style.transform = "scale(1.05)"; e.currentTarget.style.boxShadow = "0 15px 40px rgba(255,255,255,0.3)"; }}
              onMouseOut={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "0 10px 30px rgba(255,255,255,0.2)"; }}
            >
              RESUME STUDY
            </button>
            <button
              onClick={onForceExit}
              style={{
                padding: "16px 32px",
                background: "transparent",
                border: "1px solid rgba(255,255,255,0.2)",
                borderRadius: "4px",
                color: "rgba(255,255,255,0.6)",
                fontWeight: "700",
                fontSize: "14px",
                letterSpacing: "2px",
                cursor: "pointer",
                transition: "all 0.2s"
              }}
              onMouseOver={e => { e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = "#fff"; }}
              onMouseOut={e => { e.currentTarget.style.color = "rgba(255,255,255,0.6)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.2)"; }}
            >
              EXIT
            </button>
          </div>
        ) : (
          <button className="sl-exit" onClick={onClose}>EXIT</button>
        )}

        <audio
          ref={audioRef}
          src={track.src}
          onTimeUpdate={handleTimeUpdate}
          onEnded={onClose}
          style={{ display: "none" }}
          autoPlay
        />

        {segment && isIntense && <div key={`flash-${segment.start}`} className="sl-impact-flash" />}

        <div className={`sl-stage-container ${segment && segment.style === "rage" ? "rage-shake" : ""}`}>
          {segment && (
            <div key={segment.start} className={`sl-stage style-${segment.style}`}>
              <div className={`sl-line-text size-${segment.size}`}>
                {segment.words.map((word, i) => (
                  <span
                    key={i}
                    className="sl-word"
                    style={{
                      animationDelay: `${getWordDelay(segment, i)}s`,
                    }}
                  >
                    {word}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
