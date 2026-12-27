// The south end of Khizanishvili street, y -1757 to -1420: trees, lamps, waste containers, parked cars, ground. Read off thirty street photographs of June 2024
// (KartaView, CC BY-SA 4.0) whose cameras were worked out; which cars stand there is made up.
const HALF = Math.PI / 2;
/** A pine by the billboard, a row of dark firs behind the island, clipped ball trees, the linden and the cypresses by the clinic, firs across the road */
export const TREES = [[-138.2, -1432.8, 'N', 10.5, 0.36], ...[[-116.8, -1510, 8.4], [-114.6, -1513.4, 9.6], [-116.4, -1517.2, 7.8], [-113.8, -1520.6, 10.6], [-115.6, -1524.4, 9.4], [-113.2, -1528.2, 11], [-114.4, -1532.2, 9], [-112.6, -1536.6, 7]].map(([x, y, h]) => [x, y, 'D', h, 0.23]),
  [-117.6, -1529.8, 'B', 2.7, 0.42], [-116.2, -1534, 'B', 3.1, 0.42], [-118.2, -1521.4, 'B', 2.6, 0.42], [-116.3, -1601, 'B', 5, 0.36], [-120.8, -1599.9, 'B', 4.8, 0.36], [-118.2, -1597.6, 'E', 1.9, 0.55], [-122.6, -1602.4, 'E', 1.8, 0.55],
  [-169.8, -1695.2, 'B', 8.2, 0.34], [-169.2, -1686.9, 'C', 3.6], [-167.5, -1682.2, 'C', 3.2], [-148.3, -1701.6, 'D', 12.5, 0.24], [-163.3, -1724.6, 'D', 14, 0.25], [-160.6, -1721.4, 'D', 11, 0.24],
  // behind the hoarding before City Mall and beside the front with the orange panes, clipped bushes before it
  [-129.3, -1682.4, 'D', 14, 0.27], [-132.6, -1681, 'D', 11, 0.27], [-135.4, -1680.4, 'D', 13, 0.26], [-141.6, -1704.4, 'D', 12.4, 0.27], [-130.8, -1675, 'E', 1.7, 0.4], [-133.4, -1674.8, 'E', 1.9, 0.4], [-126.4, -1647.8, 'B', 3, 0.42]];
export const BARE = [[-140.7, -1452, -135.5, -1420], [-139, -1527, -136, -1451], [-140, -1610, -135.8, -1540], [-124, -1562, -109, -1544],
  [-353, -1434, -330, -1419.5]]; // nothing stands before the front of the theatre but a tree at its left end
/** West kerb, the arms over the road */
export const LAMPS = [[-136.6, -1459, 0], [-137, -1488, 0], [-137.2, -1518, 0], [-136.9, -1549.8, 0], [-136.8, -1584.7, 0], [-118.4, -1603], [-126.4, -1656, Math.PI, 110], [-136.2, -1676, 2.68, 110], [-170.9, -1733, 2.66, 110]];
export const LAMPED = [[-139.6, -1611, -112, -1512], [-176, -1736, -120, -1640]];
export const CARS = [[-137.6, -1437.6, HALF + 0.35], [-137.7, -1441.4, HALF + 0.3], [-137.9, -1445.6, HALF + 0.38]];
export const BINS = [[-137.1, -1536.6, HALF], [-137.1, -1534.8, HALF], [-144, -1646.4, HALF + 0.3]];
export const SURFACES = [['slabs', [[-179.2, -1711], [-192.4, -1737.8], [-205.4, -1735.2], [-193, -1703.6], [-186.6, -1701]]], ['verge', [[-119.4, -1508.4], [-120.6, -1523.6], [-117.6, -1537], [-111.4, -1540.4], [-111, -1508.4]]]];
export const AWAY = [], OPEN = [[-141, -1620, -128, -1420]], FRONT = [[-142, -1610, -135, -1405], [-352, -1470, -275, -1433], [-180, -1700, -150, -1650]];
