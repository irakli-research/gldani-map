// Weather and air quality for Gldani from Open-Meteo: yesterday to three days ahead, hourly, plus current values.
import { clamp, lerp } from '../util.js';
const LAT = 41.802, LON = 44.827, KEY = 'gldani-weather-1';
const H = 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,rain,showers,snowfall,snow_depth,weather_code,cloud_cover,visibility,wind_speed_10m,wind_direction_10m,wind_gusts_10m,direct_radiation,diffuse_radiation,surface_pressure', AQ = 'european_aqi,pm2_5,pm10,nitrogen_dioxide,ozone';
const W = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&hourly=${H}&past_days=1&forecast_days=4&timeformat=unixtime&timezone=Asia%2FTbilisi&wind_speed_unit=ms`, A = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${LAT}&longitude=${LON}&hourly=${AQ}&past_days=1&forecast_days=4&timeformat=unixtime&timezone=Asia%2FTbilisi`;

/** How far one sees, in metres, as the map draws it. The forecast's own figure drops to a few kilometres in any rain, far below what rain of that strength does to the air, and the town would vanish in a white veil. So it is taken as it stands only in fog (codes 45 and 48); otherwise the view is never shorter than the rain (mm an hour) or the snowfall (cm an hour) of that hour explains */
export const sight = (o) => { const v = o.vis ?? 24000; if (o.code === 45 || o.code === 48) return v; return Math.max(v, Math.min(9000, 11600 / Math.max(o.rain || 0, 0.3) ** 0.63, 2600 / Math.max(o.snow || 0, 0.15) ** 0.8)); };

export class Weather {
  constructor() { this.h = null; this.a = null; this.t = 0; this.error = false; }
  async load(force) {
    try {
      const c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!force && c && Date.now() - c.t < 9e5) { Object.assign(this, c); return this; }
    } catch { /* private mode */ }
    const get = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(r.status); return (await r.json()).hourly; };
    const [w, a] = await Promise.allSettled([get(W), get(A)]); this.error = w.status !== 'fulfilled';
    if (!this.error) { this.h = w.value; this.a = a.status === 'fulfilled' ? a.value : null; this.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify({ h: this.h, a: this.a, t: this.t })); } catch { /* full */ } }
    return this;
  }
  get range() { return this.h ? [this.h.time[0] * 1000, this.h.time.at(-1) * 1000] : null; }
  /** State at a moment, interpolated between hours. Rain and snow are rates for that hour. */
  at(ms) {
    const h = this.h; if (!h || ms < h.time[0] * 1000 - 36e5 || ms > h.time.at(-1) * 1000 + 36e5) return null; const i = clamp((ms / 1000 - h.time[0]) / 3600, 0, h.time.length - 1.001), k = Math.floor(i), f = i - k, v = (n) => lerp(h[n][k] ?? 0, h[n][k + 1] ?? h[n][k] ?? 0, f), step = (n) => h[n][Math.min(k + 1, h.time.length - 1)] ?? 0; // precipitation is a sum over the preceding hour
    const d0 = (h.wind_direction_10m[k] * Math.PI) / 180, d1 = ((h.wind_direction_10m[k + 1] ?? h.wind_direction_10m[k]) * Math.PI) / 180, vis = v('visibility') || 24000;
    const o = { temp: v('temperature_2m'), feels: v('apparent_temperature'), hum: v('relative_humidity_2m'), rain: step('rain') + step('showers'), snow: step('snowfall'), precip: step('precipitation'), snowDepth: v('snow_depth'), code: h.weather_code[Math.round(i)] ?? 0, cloud: v('cloud_cover'), vis, wind: v('wind_speed_10m'), gust: v('wind_gusts_10m'), windDir: ((Math.atan2(lerp(Math.sin(d0), Math.sin(d1), f), lerp(Math.cos(d0), Math.cos(d1), f)) * 180) / Math.PI + 360) % 360, direct: v('direct_radiation'), diffuse: v('diffuse_radiation'), pressure: v('surface_pressure'), fog: clamp((3600 - vis) / 3400) * 0.85 };
    if (this.a) { const j = clamp(Math.round((ms / 1000 - this.a.time[0]) / 3600), 0, this.a.time.length - 1); o.aqi = this.a.european_aqi[j]; o.pm25 = this.a.pm2_5[j]; o.pm10 = this.a.pm10[j]; o.no2 = this.a.nitrogen_dioxide[j]; o.o3 = this.a.ozone[j]; } return o;
  }
}
