# 화산 동역학 실험실 · Volcano Dynamics Lab

Self-contained educational instrument. Open `index.html` or serve this folder as static files. No build step, no CDN, no network.

This is a **bounded classroom model**, not a forecast and not an operational hazard tool.

## Public API

After the page loads:

```js
window.VolcanoLab.simulate(input) // -> output (pure, deterministic)
window.VolcanoLab.defaults        // baseline input
window.VolcanoLab.presets         // { shield, stratovolcano, caldera }
```

### Input (all nine fields)

| Field | Range | Unit |
| --- | --- | --- |
| `silicaPct` | 45–75 | wt% SiO₂ |
| `temperatureC` | 700–1250 | °C |
| `waterWtPct` | 0.1–7 | wt% H₂O |
| `chamberPressureMPa` | 20–300 | MPa |
| `ventRadiusM` | 5–100 | m |
| `magmaVolumeKm3` | 0.01–100 | km³ |
| `windSpeedMps` | 0–40 | m/s |
| `windDirectionDeg` | 0–359 | ° toward (0 = north, clockwise) |
| `seed` | any finite number | deterministic visual seed |

Missing or non-finite values fall back to `defaults` and are clamped to the table.

### Output

Echoed inputs plus:

| Field | Range | Meaning |
| --- | --- | --- |
| `viscosityPaS` | 10¹–10¹² | melt viscosity |
| `gasPressureMPa` | 1–280 | pedagogical gas pressure |
| `eruptionStyle` | `effusive` \| `mixed` \| `explosive` | style class |
| `veiEstimate` | 0–8 | integer VEI-like index |
| `plumeHeightKm` | 0.1–50 | plume height |
| `lavaRunoutKm` | 0.05–180 | lava reach |
| `pyroclasticFlowKm` | 0–80 | pyroclastic-flow reach |
| `ashfallRadiusKm` | 0.2–420 | characteristic ash distance |
| `hazardScore` | 0–100 | composite teaching score |
| `explanations` | non-empty string[] | causal story |

## Equations (pedagogical)

Normalized coordinates, all in [0, 1] unless noted:

- \(S = (C_{\mathrm{SiO_2}} - 45)/30\)
- \(\Theta = (T - 700)/550\)
- \(w\) = dissolved water in wt%
- \(P\) = chamber pressure in MPa
- \(R = (r - 5)/95\)
- \(V = \log_{10}(V_{\mathrm{km^3}})\) mapped from \(\log_{10} 0.01\) to \(\log_{10} 100\)
- \(W = u / 40\) wind-speed fraction

### Viscosity

\[
\log_{10}\eta = 2.35 + 7.55\,S - 3.55\,\Theta - 1.15\log_{10}(1 + 2.1 w)
\]

then clamp \(\log_{10}\eta\) to \([1, 12]\).  
Silica coefficient is positive; temperature coefficient is negative. Water lowers viscosity (depolymerization cartoon) but is a separate axis from the required silica/temperature tests.

### Gas pressure

\[
P_{\mathrm{gas}} = 4 + 0.42\,P + 11.5\,w \quad \in [1, 280]
\]

Both partial derivatives are positive, so more water or more chamber pressure cannot decrease gas pressure.

### Style

\[
\phi = 0.66\,\widehat{P}_{\mathrm{gas}} + 0.34\,\widehat{\log\eta}
\]

- \(\phi < 0.36\) → `effusive`
- \(0.36 \le \phi < 0.56\) → `mixed`
- \(\phi \ge 0.56\) → `explosive`

The gas weight is large enough that raising water (which raises \(P_{\mathrm{gas}}\) and slightly lowers \(\eta\)) still cannot make the style less explosive. Raising chamber pressure at fixed chemistry only raises \(\phi\).

### VEI, plume, lava, PF, ash, hazard

\[
\mathrm{VEI} = \mathrm{round}\bigl(5.05 V + 3.15\phi + 0.25 R\bigr) \in [0,8]
\]

Plume height grows with volume, \(\phi\), and conduit radius (mass-eruption-rate cartoon). Effusive plumes stay low.

Lava runout uses a Jeffreys-like mobility \(1 / (1 + (\eta / 10^5)^{0.34})\) times volume and an effusion factor (1 / 0.42 / 0.07 for effusive / mixed / explosive). **Wind is not a term.**

Pyroclastic reach grows with volume and \(\phi\), and is almost zero for purely effusive cases.

Ash characteristic radius grows with plume, \(\phi\), volume, and \(1 + 1.35 W\). On the map the same radius is drawn as a **downwind ellipse** (0° = north, clockwise, wind *toward*). Stronger wind elongates and shifts ash; it does not increase lava runout.

Hazard is a clamped 0–100 mix of VEI, \(\phi\), ash, PF, lava, and volume.

`seed` does not enter the science outputs. It only seeds particle placement and map-lobe angles so two runs with the same seed look alike.

## Simulation phases

Transport time \(t \in [0, 60]\) s (scaled by speed):

| Window | Phase |
| --- | --- |
| 0–8 s | unrest |
| 8–16 s | ascent |
| 16–24 s | fragmentation / effusion |
| 24–42 s | climax |
| 42–60 s | waning |

Start / pause, single-step, reset, and speed do not leak animation frames: reset and pause cancel `requestAnimationFrame`. Particle lists are capped.

## Presets

- **Shield** — low silica, hot, dry, wide conduit, modest volume.
- **Stratovolcano** — intermediate-silicic, wetter, narrower conduit.
- **Caldera** — high silica, cool, wet, large chamber and volume.

Each preset writes every input and therefore every output.

## Assumptions and limits

- One well-mixed magma; no crystal cargo, no crustal assimilation, no 3-D topography.
- No conduit-wall friction solution, no genuine solubility law, no atmospheric sounding.
- Wind direction is a teaching compass heading **toward which ash is blown**, not a meteorological “from” convention.
- VEI here is a rounded teaching index, not Newhall & Self applied to a real deposit.
- Relative trends are intended to be physically *plausible*, not numerically accurate.

Do not use this lab for evacuation, aviation, or any real-world warning.

## Files

- `index.html` — structure and landmarks
- `styles.css` — observatory console layout
- `app.js` — model, API, canvases, transport
- `README.md` — this note
