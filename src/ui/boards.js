// Which kinds of things have a dashboard. Each function gets the app and what is chosen ({kind, id}) and returns columns(left, right) of board.js.
import { district } from './hub.js';
import { lake } from '../lake/gate.js';

export const BOARD = { md: district, lake };
