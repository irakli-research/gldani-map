/**
 * Wall colours of the old blocks that no street photograph shows (src/world/looks.js has the others), by their number in OpenStreetMap.
 * Read from two photographs out of an aeroplane: James Emery, 4 May 2013, CC BY 2.0, https://www.flickr.com/photos/emeryjl/8848919545 and .../8849535844.
 * What was measured is how light the front of a block is beside the thirty blocks around it, on both pictures where both show it, and how warm it is, on the second picture alone, with the haze taken out;
 * the middle of the scale is the middle of the colours that street photographs gave for the same kinds of block. No part of the pictures is used.
 */
export const TONES = {
  58414582: '#cebfa7', 58414583: '#c9baa4', 58414584: '#cfc1aa', 58414611: '#d3c3ab', 58415812: '#c4b49c', 58421043: '#c4b59e', 61638334: '#cebfa7', 61638336: '#c3b39b', 63954761: '#ebd9be', 64941798: '#d6c6ad',
  64941799: '#dbc9ae', 64941801: '#d0c2ab', 64941803: '#c8b8a0', 64941804: '#d4c5ae', 64941942: '#c2b7a3', 64941944: '#bbaf9b', 64941945: '#d2c2ab', 64941946: '#cebea6', 64941947: '#d3c4ac', 64941981: '#dac9b1',
  64941983: '#c9b8a0', 64941984: '#cbb99f', 64948363: '#cbbaa1', 64953055: '#b9ab96', 64954293: '#b1a795', 64959540: '#dbcab0', 64961297: '#d9c8ae', 64961305: '#cdc0aa', 64961310: '#d8c8b0', 64962724: '#c6b49c',
  64962728: '#d7c6ad', 64962729: '#d9c7ae', 64962730: '#c5b6a0', 64962731: '#ccbba2', 64962937: '#c5b7a0', 64963302: '#b9aa95', 64963307: '#cfbea6', 74168469: '#cdbfa8', 74168473: '#c2b5a0', 79864178: '#cebfa8',
  79864199: '#b4a997', 79864202: '#b6a995', 79864205: '#bfb29e', 79864210: '#c1b29b', 79864212: '#b9ad9a', 79864213: '#c5b6a0', 127758106: '#ccbda6', 127758116: '#cdbea7', 127758130: '#b6ac9a', 127758134: '#d0bea4',
  127758142: '#c8b9a3', 127758153: '#d6c4aa', 127758184: '#c4b49d', 127758185: '#baac97', 127758193: '#c2b29a', 184272565: '#c5b69f', 184342110: '#d7c7af', 184342111: '#d1c1a9', 184342112: '#d0c1aa', 184345344: '#cebba2',
  184877843: '#cbbda6', 184910612: '#cab9a1', 184912535: '#c9b9a1', 184914284: '#d5c4aa', 184914286: '#cabba4', 184914287: '#ccbea7', 184915784: '#ccbda6', 184915793: '#cec0a9', 184920672: '#d6c6ad', 184920674: '#dbc8ae',
  184922357: '#cdbfa8', 187417647: '#cbbca5', 187417656: '#d5c1a6', 187417658: '#ccbca3', 188511478: '#cebda4', 188511481: '#c1b29c', 190556213: '#cab89e', 208560956: '#b0a38f', 258888111: '#d2c1a8', 291880316: '#dacbb4',
  291880317: '#d6c6ad', 291880318: '#c4b299', 291880319: '#ccbba2', 291880320: '#ccbaa1', 291880321: '#cbb9a0', 291880322: '#ddcbb1', 291880323: '#dcc9ae', 291880324: '#c4b8a4', 291880325: '#dbc9af', 291880328: '#ccbaa2',
  291892348: '#c0b099', 291892360: '#afa38f', 291892369: '#decdb4', 291892375: '#c9baa3', 291892378: '#bcaa92', 291892381: '#d6c3a9', 291892383: '#c4b49d', 291892384: '#cebba1', 291902151: '#cbbfaa', 291902153: '#d4c5ad',
  291902154: '#d6cab4', 291902156: '#d8c5ab', 291902158: '#c5b59e', 291902160: '#d7c7af', 291902162: '#c2b49e', 291903384: '#d2c1a9', 292573627: '#bbaf9b', 292573628: '#d3c5ae', 292573630: '#d0c0a8', 292573633: '#afa38f',
  292573637: '#d7c6ae', 292573640: '#cebfa8', 292573641: '#c5b69f', 292573645: '#c4b59f', 292573646: '#dac9b0', 292623963: '#d2c3ad', 292623967: '#c8baa5', 292677722: '#d0c0a8', 292677726: '#cdbfa9', 292677727: '#cec0a8',
  292677729: '#d9c7ae', 292677731: '#c2b29b', 292677733: '#cdbaa0', 292695071: '#d6c6ae', 292695073: '#d4c5ad', 292695074: '#c8b7a0', 292695075: '#c5b7a2', 292695076: '#b1a38e', 292695077: '#b3a692',
  292695079: '#cebfa8', 292695080: '#cdbfa8', 292695081: '#cdbba1', 292695082: '#c2b098', 293014455: '#dacdb6', 293014457: '#cdbea6', 293014461: '#daccb5', 293014462: '#beb09a', 293014933: '#cfbca2', 293014934: '#ccbba3',
  293014935: '#cabaa2', 293014936: '#bfb39f', 293014937: '#c8baa4', 293014939: '#b7aa95', 293014942: '#d4c2a9', 293014943: '#d6c4aa', 293014944: '#dbcbb3', 293014947: '#c7b59c', 293014950: '#d9cab3', 293014952: '#cabaa3',
  293014953: '#c6baa5', 293014954: '#cabba5', 293014955: '#ddceb7', 377885349: '#b9ac97', 377885352: '#d2bfa5', 377885353: '#e8d9c1', 377885357: '#e8d9c1', 377885359: '#dacdb7', 377885361: '#b7ad9b', 377885362: '#c7b8a1',
  476042081: '#c1af97', 476042082: '#deccb1', 476042083: '#dcccb4', 476042084: '#dfccb1', 476042086: '#d9c8af', 482731960: '#d7c3a8', 482731961: '#d7c3a8', 482731963: '#dacab1', 836413556: '#dbcdb7', 836413558: '#ded0b9',
  836413559: '#b1a38d', 836413560: '#c5b59d', 836413561: '#cbbca5', 836413562: '#c0b29d', 836413564: '#d9cbb3', 836413565: '#dacab1', 836413568: '#c5b7a2', 836413569: '#b1a38d', 836413571: '#e1ccaf', 836413572: '#e6d7be',
  836413573: '#e5d1b5', 836413574: '#dcceb6', 836413575: '#beb19c', 836413577: '#b9a890', 836413578: '#e9d9c0', 836413579: '#d2bfa6', 836413580: '#d8cab3', 1059813835: '#d8c5aa', 1061630088: '#c7b8a2', 1061630092: '#ead9c0',
  1061630094: '#b3a38c', 1066980487: '#dbc7ac', 1213808183: '#d4c1a7', 1213876319: '#cfbea6', 1222949297: '#bcae99', 1241140818: '#ada391', 1241140819: '#e2d6c0', 1241140820: '#d2c6b2', 1241140821: '#d3c1a8', 1241140822: '#ccbaa1',
  1247791911: '#cebfa8'
};

/**
 * Wall colours of the old blocks that stand out on photographs of the district from the roof of a tower, autumn 2025, under a covered sky. The photographs were looked at only, none is part of the map.
 * Measured is how a wall differs from the middle of all walls at its distance on the same photograph.
 */
export const SEEN = {
  58414611: '#cbc9c3', 64220094: '#a6a6a2', 64963307: '#c5c1b7', 184342111: '#d9d6ce', 184877843: '#c6bfb6', 184912535: '#d8ccc1', 184914284: '#b2a394', 184914287: '#c3b7aa', 184915784: '#ebe3d8', 184915793: '#fdf8ef',
  184922357: '#b7b5b2', 188511481: '#c1b5a9', 190556213: '#d3c1b2', 292677726: '#aea091', 292677731: '#b9a999', 293014457: '#c0bbb3', 293014462: '#dad2cb', 293014936: '#d1cbc3', 293014937: '#c8beb7', 293014942: '#b0a59e',
  293014947: '#c5b8ab', 293014952: '#d1c2b4', 293014953: '#cbc3bd', 293014954: '#aea6a1',
};

/** Old concrete is greyer than it looks in the sun: a beige keeps half of its colour, real paint (strong, pink, green or blue) all of it. The same photographs show it. */
export const aged = (c) => {
  const [r, g, b] = c, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, up = (v, a, z) => Math.min(Math.max((v - a) / (z - a), 0), 1), paint = r >= g && g >= b ? Math.max(up((r - b) / Math.max(r, 0.01), 0.3, 0.55), up((r - g) / Math.max(r - b, 0.01), 0.55, 0.8)) : 1;
  return c.map((v) => Y + (v - Y) * (0.5 + 0.5 * paint));
};
