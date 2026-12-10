// What Kelp is doing, worked out from the latest question and the draft.
//   listening  someone is typing a question
//   thinking   looking through the notes for an answer
//   found      came back with a note
//   empty      nothing in the notes on that
//   declined   a question it won't answer
export type KelpMood =
  | "idle"
  | "listening"
  | "thinking"
  | "found"
  | "empty"
  | "declined";
