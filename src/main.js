// The first thing that runs: which map this device gets (ui/choice.js). Only the chosen one is fetched.
import { choose, handheld, kept } from './ui/choice.js';

const light = choose(location.hash, kept(), handheld()) === 'light';
document.documentElement.classList.toggle('lite', light); (light ? import('./lite/main.js') : import('./full.js')).catch((e) => { console.error(e); const s = document.querySelector('#veil span'); if (s) s.textContent = 'რუკა ვერ ჩაიტვირთა. სცადეთ თავიდან. The map did not load. Please try again.'; });
