// What the face can do. The order is that of MORPH in pipeline/couple.py.
export const FACE = ['blink', 'jaw', 'smile', 'round', 'wide', 'press', 'up', 'knit', 'squint', 'part'], MOVE = Object.fromEntries(FACE.map((n, i) => [n, i]));
