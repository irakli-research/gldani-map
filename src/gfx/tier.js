// The step of quality everything is made for. In a file of its own: the light map and the interface ask for it too, without the rest of the 3D view.

/** Quality step the materials are made for; set by the engine before any of them exist */
export const tier = { level: 2, lean: !!globalThis.matchMedia?.('(pointer: coarse)').matches, get fine() { return this.level > 0 && !this.lean; } }; // lean: a phone or tablet, whose browser closes a page that takes too much memory, however fast the chip
