import { generateRoadmapFromAnswers } from "./geminiService.js";

const answers = [
  { question: "What do you want to learn?", answer: "i wanna get a job as a fullstack developer and the problem is too much stuff to learn , i just wanna learn the minimun and get the maximun result and get a good paying job" },
  { question: "What is your biggest obstacle?", answer: "idk , just tried learned but never reached that point where i'm confindened" },
  { question: "What is your dream outcome?", answer: "get a job" },
  { question: "How much time can you commit?", answer: "i can give 3-4 hours daily in styduying but i want result quick, like i can spend 5h for 7 days but 8th i may give up" },
  { question: "How do you prefer to learn?", answer: "learning and doing" }
];

async function run() {
  try {
    const roadmap = await generateRoadmapFromAnswers(answers, 'detailed', { isEngineer: false }, null);
    console.log("Success! Roadmap generated.");
  } catch (err) {
    console.error("Test failed:", err);
  }
}

run();
