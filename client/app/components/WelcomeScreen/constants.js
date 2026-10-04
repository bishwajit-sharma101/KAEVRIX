import { CHARACTER_CLASSES } from "../../utils/characterClasses";

export const BACKEND_URL = typeof window !== "undefined" && ["localhost", "127.0.0.1", "::1", "[::1]"].includes(window.location.hostname)
  ? `http://${window.location.hostname === "localhost" ? "127.0.0.1" : window.location.hostname}:5000`
  : "";

import { getBlobatarUrl } from "../../utils/avatar";

export const getAvatarUrl = (seed) => getBlobatarUrl(seed);

export const CLASS_COLORS = [
  "#a855f7", // Purple (Doomscroller)
  "#f97316", // Orange (Speedrunner)
  "#3b82f6", // Blue (Streamsniper)
  "#ef4444", // Red (Edgelord)
  "#22c55e", // Green (Vibechecker)
  "#06b6d4", // Cyan (Glitchmancer)
  "#eab308", // Yellow (Sigmagrinder)
  "#8b5cf6", // Violet (NPC)
  "#f43f5e", // Rose (Brainiac)
  "#ec4899"  // Pink (Gachaaddict)
];

export const CLASS_ICONS = ["🧠", "⚡", "🛡️", "👾", "🎯", "👁️", "⚔️", "🤖", "🧬", "🎲"];

export const CLASS_STATS = {
  doomscroller: { focus: 40, speed: 50, disruption: 85, defense: 30, chaos: 60 },
  speedrunner: { focus: 75, speed: 99, disruption: 45, defense: 40, chaos: 50 },
  streamsniper: { focus: 80, speed: 60, disruption: 70, defense: 30, chaos: 65 },
  edgelord: { focus: 45, speed: 70, disruption: 90, defense: 20, chaos: 75 },
  vibechecker: { focus: 90, speed: 50, disruption: 10, defense: 99, chaos: 20 },
  glitchmancer: { focus: 50, speed: 60, disruption: 98, defense: 35, chaos: 80 },
  sigmagrinder: { focus: 95, speed: 75, disruption: 50, defense: 60, chaos: 30 },
  npc: { focus: 30, speed: 40, disruption: 75, defense: 50, chaos: 70 },
  brainiac: { focus: 99, speed: 65, disruption: 30, defense: 70, chaos: 25 },
  gachaaddict: { focus: 35, speed: 55, disruption: 60, defense: 40, chaos: 99 }
};

export const QUICK_QUESTIONS = [
  {
    id: "topic",
    question: "What do you want to learn?",
    hint: "Be specific — e.g. 'React & Next.js', 'Python Data Science', 'Guitar basics'",
    placeholder: "I want to learn..."
  },
  {
    id: "why",
    question: "Why do you want to learn this?",
    hint: "Your reason shapes the path — job, hobby, building a startup?",
    placeholder: "Because I want to..."
  },
  {
    id: "time",
    question: "How much time can you dedicate daily?",
    hint: "Be realistic — 30 min? 1 hour? 3 hours?",
    placeholder: "About... hours/day..."
  },
  {
    id: "background",
    question: "What is your current level with this?",
    hint: "Beginner? Some basic familiarity? Stuck at intermediate?",
    placeholder: "Right now I..."
  },
  {
    id: "goal",
    question: "What does success look like in 3 months?",
    hint: "A working project? Passing an interview? Freelance client?",
    placeholder: "In 3 months I want to..."
  }
];

export const DETAILED_QUESTIONS = [
  {
    id: "problem",
    question: "What exactly are you trying to achieve, and what problem is driving you?",
    hint: "Tell me the specific reason or frustration pushing you to learn this right now.",
    placeholder: "I want to achieve... because I am currently facing..."
  },
  {
    id: "history",
    question: "What have you tried so far, and where did you get stuck?",
    hint: "Did you watch videos? Read books? What confused or frustrated you the most?",
    placeholder: "So far I have tried... and I usually get stuck when..."
  },
  {
    id: "dream",
    question: "What is your ultimate 'dream outcome' if you master this?",
    hint: "How would this change your day-to-day life, career, or personal satisfaction?",
    placeholder: "My dream outcome is..."
  },
  {
    id: "constraints",
    question: "What are your biggest distractions or time constraints?",
    hint: "Be honest. Social media? Work? Procrastination? How much time can you really commit?",
    placeholder: "My biggest distraction is... I can realistically commit..."
  },
  {
    id: "style",
    question: "How do you learn best?",
    hint: "Visual examples? Building projects? Reading docs? Let the AI know your style.",
    placeholder: "I learn best when..."
  }
];

export const RETRO_TIPS = [
  "TIP: CORRECT ANSWERS YIELD 50 XP BASE + SPEED BONUS UP TO 10% PER REMAINING SECOND!",
  "TIP: DOOMSCROLLER CLASS SPECIALIZES IN VISUAL DISRUPTION AND CHAOS!",
  "TIP: STREAMSIPER CAN FREEZE OPPONENTS TO DELAY THEIR VIDEO PLAYBACK!",
  "TIP: KEEP AN EYE ON YOUR WATCH ENERGY BAR TO ACTIVATE POWERFUL SIGNATURE ACTIONS!",
  "TIP: QUESTIONS POP UP DYNAMICALLY BASED ON VIDEO LENGTH IN THE SECOND HALF!",
  "TIP: REROLL YOUR AVATAR MATRIX SEED TO GENERATE UNIQUE BOT DETAILS!"
];

export const ENHANCED_CLASSES = Object.values(CHARACTER_CLASSES).map((cls, index) => ({
  ...cls,
  themeColor: CLASS_COLORS[index % CLASS_COLORS.length],
  icon: CLASS_ICONS[index % CLASS_ICONS.length]
}));
