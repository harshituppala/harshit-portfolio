import type { Persona } from "./types";

// The words around the chat for each of the two voices. The answers
// themselves come from the backend, which has its own voice for each.
export type Voice = {
  persona: Persona;
  name: string;
  speaker: string;
  logLabel: string;
  inputLabel: string;
  placeholder: string;
  waiting: string;
  handoff: string;
  suggestions: string[];
  // Extra questions Kelp can suggest when it's poked.
  ideas: string[];
};

export const HARSHIT: Voice = {
  persona: "harshit",
  name: "Ask Harshit",
  speaker: "Harshit's AI",
  logLabel: "Conversation with Harshit's AI",
  inputLabel: "Your question for Harshit's AI",
  placeholder: "Ask me something",
  waiting: "Looking through Harshit's notes",
  handoff: "Ask the real Harshit:",
  suggestions: [
    "What did you build at Zump?",
    "Why did you pick computer science?",
    "How do you feel about AI?",
    "What do you do outside work?",
  ],
  ideas: [],
};

export const KELP: Voice = {
  persona: "kelp",
  name: "Kelp",
  speaker: "Kelp, an AI puffin",
  logLabel: "Conversation with Kelp, an AI puffin",
  inputLabel: "Your question for Kelp",
  placeholder: "Ask Kelp about Harshit",
  waiting: "Kelp is looking through Harshit's notes",
  handoff: "Ask Harshit himself:",
  suggestions: [
    "What did Harshit build at Zump?",
    "Why did he pick computer science?",
    "Who are you?",
    "What does he do outside work?",
  ],
  ideas: [
    "How does he feel about AI?",
    "What is he looking for in his first role?",
    "Tell me about ATLAS.",
    "What went wrong on a project, and what did he learn?",
    "What's his favourite language?",
    "Why is there a puffin on this site?",
    "What is he working on right now?",
  ],
};
