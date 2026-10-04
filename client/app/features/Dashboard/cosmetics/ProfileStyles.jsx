"use client";
import React from "react";

export const ProfileStyles = () => (
  <style>{`
        /* ============================ */
        /* 1. THUNDER STORM            */
        /* ============================ */
        @keyframes lightningFlash {
          0%, 95%, 98% { opacity: 0; background: transparent; }
          96%, 99% { opacity: 1; background: rgba(255, 255, 255, 0.8); }
          100% { opacity: 0; }
        }
        @keyframes rainFall {
          0% { transform: translate3d(0, -10vh, 0) rotate(15deg); }
          100% { transform: translate3d(0, 110vh, 0) rotate(15deg); }
        }
        @keyframes electricArc {
          0% { clip-path: polygon(0 0, 100% 0, 100% 10%, 0 10%); }
          25% { clip-path: polygon(0 20%, 100% 20%, 100% 30%, 0 30%); }
          50% { clip-path: polygon(0 50%, 100% 50%, 100% 60%, 0 60%); }
          75% { clip-path: polygon(0 80%, 100% 80%, 100% 90%, 0 90%); }
          100% { clip-path: polygon(0 100%, 100% 100%, 100% 90%, 0 90%); }
        }
        @keyframes electricSpin {
          0% { transform: rotate(0deg); filter: hue-rotate(0deg); }
          100% { transform: rotate(360deg); filter: hue-rotate(90deg); }
        }
        
        /* ============================ */
        /* 2. INFERNO AURA             */
        /* ============================ */
        @keyframes plasmaMorph {
          0% { border-radius: 40% 60% 70% 30% / 40% 40% 60% 50%; transform: rotate(0deg) scale(1); }
          34% { border-radius: 70% 30% 50% 50% / 30% 30% 70% 70%; transform: rotate(120deg) scale(1.1); }
          67% { border-radius: 100% 60% 60% 100% / 100% 100% 60% 60%; transform: rotate(240deg) scale(1.15); }
          100% { border-radius: 40% 60% 70% 30% / 40% 40% 60% 50%; transform: rotate(360deg) scale(1); }
        }
        @keyframes fireEmber {
          0% { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }
          100% { transform: translate3d(0, -40vh, 0) scale(0); opacity: 0; }
        }

        /* ============================ */
        /* 3. MAGICAL GIRL (KAWAII)    */
        /* ============================ */
        @keyframes kawaiiFloat {
          0%, 100% { transform: translateY(0) scale(1) rotate(-5deg); }
          50% { transform: translateY(-15px) scale(1.1) rotate(5deg); }
        }
        @keyframes sparkleFall {
          0% { transform: translate3d(0, -20px, 0) scale(0); opacity: 0; }
          50% { transform: translate3d(0, 150px, 0) scale(1); opacity: 1; }
          100% { transform: translate3d(0, 300px, 0) scale(0); opacity: 0; }
        }
        @keyframes sunburstSpin {
          0% { transform: rotate(0deg) scale(2); }
          100% { transform: rotate(360deg) scale(2); }
        }
        @keyframes cloudBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        @keyframes snowFall {
          0% { transform: translate3d(0, -10vh, 0) translateX(0) scale(1); opacity: 1; }
          100% { transform: translate3d(50px, 110vh, 0) scale(0.5); opacity: 0; }
        }
        @keyframes matrixScan {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes hologramFlicker {
          0%, 100% { opacity: 0.8; }
          50% { opacity: 0.3; filter: hue-rotate(90deg); }
        }

        /* ============================ */
        /* 4. SAKURA DREAM              */
        /* ============================ */
        @keyframes sakuraSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes sakuraPetalFall {
          0% { transform: translate3d(0, -10vh, 0) rotate(0deg); opacity: 0; }
          10% { opacity: 0.8; }
          90% { opacity: 0.8; }
          100% { transform: translate3d(100px, 110vh, 0) rotate(360deg); opacity: 0; }
        }
        @keyframes bunnyEarWiggle {
          0%, 100% { transform: rotate(-15deg) scale(1); }
          50% { transform: rotate(-18deg) scale(1.03); }
        }
        @keyframes bunnyEarWiggleRight {
          0%, 100% { transform: rotate(15deg) scale(1); }
          50% { transform: rotate(18deg) scale(1.03); }
        }

        /* ============================ */
        /* 5. CYBERPUNK NEON            */
        /* ============================ */
        @keyframes cyberGridScroll {
          0% { transform: perspective(200px) rotateX(60deg) translateY(0); }
          100% { transform: perspective(200px) rotateX(60deg) translateY(40px); }
        }
        @keyframes neonFlicker {
          0%, 19%, 21%, 23%, 25%, 54%, 56%, 100% {
            box-shadow: 0 0 10px #00ffff, 0 0 20px rgba(0, 255, 255, 0.4), inset 0 0 10px #00ffff;
            border-color: #00ffff;
          }
          20%, 24%, 55% {
            box-shadow: none;
            border-color: rgba(0, 255, 255, 0.2);
          }
        }
        @keyframes neonFlickerPink {
          0%, 14%, 16%, 18%, 20%, 64%, 66%, 100% {
            box-shadow: 0 0 10px #ff00ff, 0 0 20px rgba(255, 0, 255, 0.4), inset 0 0 10px #ff00ff;
            border-color: #ff00ff;
          }
          15%, 19%, 65% {
            box-shadow: none;
            border-color: rgba(255, 0, 255, 0.2);
          }
        }
        @keyframes synthwaveSunPulse {
          0%, 100% { transform: translateX(-50%) scale(1); opacity: 0.15; }
          50% { transform: translateX(-50%) scale(1.05); opacity: 0.25; }
        }

        /* ============================ */
        /* 6. LOFI STUDY                */
        /* ============================ */
        @keyframes vinylSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes lofiNotesRise {
          0% { transform: translate3d(0, 50px, 0) scale(0.8) rotate(0deg); opacity: 0; }
          10% { opacity: 0.7; }
          90% { opacity: 0.7; }
          100% { transform: translate3d(-40px, -450px, 0) scale(1.1) rotate(15deg); opacity: 0; }
        }
        @keyframes dustFloat {
          0%, 100% { transform: translate3d(0, 0, 0); opacity: 0.2; }
          50% { transform: translate3d(20px, -120px, 0); opacity: 0.7; }
        }
        @keyframes warmLightRay {
          0%, 100% { opacity: 0.08; transform: rotate(-12deg) scaleX(1); }
          50% { opacity: 0.20; transform: rotate(-10deg) scaleX(1.05); }
        }

        /* ============================ */
        /* 7. PIXEL RETRO               */
        /* ============================ */
        @keyframes pixelFloat {
          0% { transform: translate3d(0, 0, 0) scale(1); opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { transform: translate3d(0, -300px, 0) scale(1); opacity: 0; }
        }
        @keyframes pixelSpinStep {
          0% { transform: rotate(0deg); }
          12.5% { transform: rotate(45deg); }
          25% { transform: rotate(90deg); }
          37.5% { transform: rotate(135deg); }
          50% { transform: rotate(180deg); }
          62.5% { transform: rotate(225deg); }
          75% { transform: rotate(270deg); }
          87.5% { transform: rotate(315deg); }
          100% { transform: rotate(360deg); }
        }

        /* ============================ */
        /* 8. COTTAGECORE FOREST        */
        /* ============================ */
        @keyframes leafFall {
          0% { transform: translate3d(0, -10vh, 0) rotate(0deg); opacity: 0; }
          15% { opacity: 0.85; }
          85% { opacity: 0.85; }
          100% { transform: translate3d(80px, 110vh, 0) rotate(180deg); opacity: 0; }
        }
        @keyframes fireflyFloat {
          0%, 100% { transform: translate(0, 0); opacity: 0.4; }
          50% { transform: translate(10px, -20px); opacity: 0.95; }
        }

        /* ============================ */
        /* 9. BOBA CAFE                 */
        /* ============================ */
        @keyframes bobaRise {
          0% { transform: translate3d(0, 100px, 0) scale(0.6); opacity: 0; }
          20% { opacity: 0.85; }
          80% { opacity: 0.85; }
          100% { transform: translate3d(0, -300px, 0) scale(1.1); opacity: 0; }
        }
        @keyframes catEarTwitch {
          0%, 90%, 100% { transform: rotate(0deg); }
          92%, 96% { transform: rotate(-5deg); }
          94%, 98% { transform: rotate(5deg); }
        }

        /* ============================ */
        /* 10. BLACKHOLE                */
        /* ============================ */
        @keyframes singularitySwirl {
          0% { transform: rotate(0deg) scale(1); }
          50% { transform: rotate(180deg) scale(0.95); }
          100% { transform: rotate(360deg) scale(1); }
        }

        /* ============================ */
        /* 11. ABYSSAL GLOW             */
        /* ============================ */
        @keyframes jellyPulse {
          0%, 100% { transform: scaleY(1) scaleX(1); }
          50% { transform: scaleY(0.85) scaleX(1.1); }
        }
        @keyframes abyssRay {
          0%, 100% { opacity: 0.08; transform: rotate(15deg) scaleY(1); }
          50% { opacity: 0.20; transform: rotate(20deg) scaleY(1.1); }
        }

        /* ============================ */
        /* 12. STEAMPUNK GEAR           */
        /* ============================ */
        @keyframes gearSpinClockwise {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes gearSpinCounter {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(-360deg); }
        }
        @keyframes steamRise {
          0% { transform: translate3d(0, 0, 0) scale(0.8); opacity: 0; }
          10% { opacity: 0.45; }
          90% { opacity: 0.45; }
          100% { transform: translate3d(0, -200px, 0) scale(1.5); opacity: 0; }
        }

        /* ============================ */
        /* 13. CRIMSON MOON             */
        /* ============================ */
        @keyframes batWingsFlutter {
          0%, 100% { transform: scaleX(1) rotate(0deg); }
          50% { transform: scaleX(0.8) rotate(-5deg); }
        }
        @keyframes batWingsFlutterRight {
          0%, 100% { transform: scaleX(1) rotate(0deg); }
          50% { transform: scaleX(0.8) rotate(5deg); }
        }
        @keyframes eclipseGlow {
          0%, 100% { box-shadow: 0 0 20px #ff1744; }
          50% { box-shadow: 0 0 35px #ff1744, 0 0 15px #ff5252; }
        }

        /* ============================ */
        /* 14. VAPOR GLITCH             */
        /* ============================ */
        @keyframes scrollVaporGrid {
          0% { background-position: 0 0; }
          100% { background-position: 0 40px; }
        }
        @keyframes glitchSlice {
          0%, 95%, 100% { clip-path: inset(0 0 0 0); transform: translateX(0); }
          96% { clip-path: inset(20% 0 50% 0); transform: translateX(-5px); }
          98% { clip-path: inset(60% 0 10% 0); transform: translateX(5px); }
        }

        /* ============================ */
        /* PIXEL COMPANION ANIMATIONS  */
        /* ============================ */
        @keyframes catLeg1 {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        @keyframes catLeg2 {
          0%, 100% { transform: translateY(-3px); }
          50% { transform: translateY(0); }
        }
        @keyframes catBodyBob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-1px); }
        }
        @keyframes catHeadBob {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-1px) rotate(1deg); }
        }
        @keyframes catTailWiggle {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(15deg); }
        }
        @keyframes catTailWiggleFast {
          0%, 100% { transform: rotate(-10deg); }
          50% { transform: rotate(20deg); }
        }
        @keyframes catEyeBlink {
          0%, 96%, 100% { opacity: 1; }
          98% { opacity: 0.1; }
        }
        @keyframes catSleepBreath {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(0.92); }
        }
        @keyframes zzzRise {
          0% { transform: translate(0, 0) scale(0.6); opacity: 0; }
          20% { opacity: 0.8; }
          80% { opacity: 0.8; }
          100% { transform: translate(15px, -30px) scale(1.1); opacity: 0; }
        }
        @keyframes yarnBallWobble {
          0%, 100% { transform: rotate(0deg) translateY(0); }
          50% { transform: rotate(10deg) translateY(-2px); }
        }
        @keyframes speechFade {
          0% { opacity: 0; transform: translateY(10px) scale(0.8); }
          15% { opacity: 1; transform: translateY(0) scale(1); }
          85% { opacity: 1; transform: translateY(0) scale(1); }
          100% { opacity: 0; transform: translateY(-10px) scale(0.8); }
        }
        
        /* ============================ */
        /* 15. GOD TIER ANIMATIONS     */
        /* ============================ */
        @keyframes phoenixFeatherFloat {
          0%, 100% { transform: translateY(0) rotate(0deg); opacity: 0.8; }
          50% { transform: translateY(-15px) rotate(15deg); opacity: 1; }
        }
        @keyframes phoenixFly {
          0% { transform: translate3d(0, 0, 0) rotate(0deg) scale(0.6); opacity: 0; }
          15% { opacity: 0.85; }
          85% { opacity: 0.85; }
          100% { transform: translate3d(20px, -180px, 0) rotate(360deg) scale(1.1); opacity: 0; }
        }
        @keyframes timeDialSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes handRotateHour {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes handRotateMinute {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes circuitFlow {
          0% { stroke-dashoffset: 120; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes neonPulse {
          0%, 100% { filter: drop-shadow(0 0 2px #00ffcc) drop-shadow(0 0 5px rgba(0, 255, 204, 0.4)); }
          50% { filter: drop-shadow(0 0 8px #00ffcc) drop-shadow(0 0 20px rgba(0, 255, 204, 0.8)); }
        }
        @keyframes iceSharding {
          0%, 100% { transform: translate(0, 0) rotate(0deg) scale(1); }
          50% { transform: translate(6px, -8px) rotate(8deg) scale(1.05); }
        }
        @keyframes orbitCosmic {
          0% { transform: rotate(0deg) translateX(45px) rotate(0deg); }
          100% { transform: rotate(360deg) translateX(45px) rotate(-360deg); }
        }
        @keyframes dragonWhiskerSwim {
          0%, 100% { transform: rotate(0deg) scale(1); }
          50% { transform: rotate(-8deg) scale(1.05); }
        }
        @keyframes whiskerMorph {
          0%, 100% { stroke-dashoffset: 0; }
          50% { stroke-dashoffset: 50; }
        }
        @keyframes supernovaPulse {
          0%, 100% { transform: scale(1); opacity: 0.4; }
          50% { transform: scale(1.25); opacity: 0.85; }
        }
        @keyframes solarCorona {
          from { transform: rotate(0deg) scale(1); }
          to { transform: rotate(360deg) scale(1.06); }
        }
        @keyframes shadowMist {
          0%, 100% { transform: scale(1); filter: blur(6px) opacity(0.6); }
          50% { transform: scale(1.08); filter: blur(10px) opacity(0.9); }
        }
        @keyframes samuraiGlow {
          0%, 100% { box-shadow: 0 0 12px #ff007f; }
          50% { box-shadow: 0 0 25px #00f5ff, 0 0 10px #ff007f; }
        }
        @keyframes cyberGlitch {
          0%, 95%, 100% { clip-path: inset(0 0 0 0); transform: translate(0); }
          96% { clip-path: inset(15% 0 65% 0); transform: translate(-3px, 1px); }
          98% { clip-path: inset(70% 0 12% 0); transform: translate(3px, -1px); }
        }
        @keyframes arcanePulse {
          0% { transform: rotate(0deg) scale(1); opacity: 0.7; }
          50% { transform: rotate(180deg) scale(1.05); opacity: 0.95; }
          100% { transform: rotate(360deg) scale(1); opacity: 0.7; }
        }
        @keyframes runeSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(-360deg); }
        }
        @keyframes runeRise {
          0% { transform: translateY(40px) scale(0.8) rotate(0deg); opacity: 0; }
          15% { opacity: 0.75; }
          85% { opacity: 0.75; }
          100% { transform: translateY(-160px) scale(1.1) rotate(180deg); opacity: 0; }
        }
  `}</style>
);

export default ProfileStyles;
