"use client";
import React from "react";

export const ProfileStyles = () => (
  <style>{`
        /* ============================ */
        /* 1. INFERNO AURA              */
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
        /* 2. LOFI STUDY                */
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
        /* 3. BOBA CAFE                 */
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
        @keyframes kawaiiFloat {
          0%, 100% { transform: translateY(0) scale(1) rotate(-5deg); }
          50% { transform: translateY(-15px) scale(1.1) rotate(5deg); }
        }
        @keyframes steamRise {
          0% { transform: translateY(0) scale(0.8); opacity: 0.7; }
          100% { transform: translateY(-10px) scale(1.3); opacity: 0; }
        }

        /* ============================ */
        /* PIXEL COMPANION ANIMATIONS   */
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
      `}</style>
);

export default ProfileStyles;
