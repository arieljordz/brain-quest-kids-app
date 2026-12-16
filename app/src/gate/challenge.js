// Parental gate challenges (SRS §8.2): a multiplication written in words, 6–9 × 6–9, so it can't
// be solved by recognising digits and is hard for young children.

const WORDS = { 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine' };

const pick = () => 6 + Math.floor(Math.random() * 4);

export function newChallenge() {
  const a = pick();
  const b = pick();
  return { question: `${WORDS[a]} times ${WORDS[b]}`, answer: a * b };
}

export const MAX_TRIES = 3;

// Gated destinations the gate may send the parent on to (never an arbitrary link).
export function safeNext(next) {
  const path = typeof next === 'string' ? next : '';
  return /^\/(parent(\/[\w/-]*)?|profiles\/[\w-]+)$/.test(path) ? path : '/parent';
}
