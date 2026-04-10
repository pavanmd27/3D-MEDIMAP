# MediMap 3D — Symptom Mapper
### A 3D Telemedicine Prototype for Code for Care Hackathon

---

## 🚀 Quick Start

> **Requires a local server** (browsers block ES module loading from `file://` protocol)

### Option 1 — Python (recommended, no install needed)
```bash
cd symptom-mapper
python3 -m http.server 8080
# Open: http://localhost:8080
```

### Option 2 — Node.js (npx)
```bash
cd symptom-mapper
npx serve .
# Follow the URL it prints
```

### Option 3 — VS Code Live Server
Install the "Live Server" extension, right-click `index.html` → **Open with Live Server**

---

## 📁 File Structure

```
symptom-mapper/
├── index.html      — Main UI layout & HTML structure
├── style.css       — Dark medical theme (CSS variables, animations)
├── symptoms.js     — Medical rules engine + runDiagnosis() function
├── bodyModel.js    — Three.js geometric body builder (BodyModel class)
├── ui.js           — UI controller (UIController class)
├── app.js          — Three.js app (App class, renderer, raycasting)
└── README.md       — This file
```

---

## 🎮 How to Use

1. **Choose Gender** — Toggle Male / Female in the left panel
2. **Click a body part** — The 3D model highlights the selected region
3. **Select symptom type** — Pain, Swelling, Burning, etc.
4. **Select severity** — Mild / Moderate / Severe
5. **Optionally** set duration and add notes
6. **Click "Add Symptom"** — The body part turns yellow/orange/red (heatmap)
7. **See diagnosis** — The right panel shows possible conditions and advice
8. **Export** — Click "Export JSON" to download a full session report

---

## 🧠 Technical Architecture

### 3D Model
- Built with **Three.js r128** using geometric primitives (spheres, cylinders, boxes)
- Each body part is a named `THREE.Mesh` with its own `MeshStandardMaterial`
- Male vs Female body differ in shoulder width, hip width, and proportions
- Raycasting (`THREE.Raycaster`) detects clicks on individual meshes

### Body Parts
| Part | Type |
|------|------|
| Head, Neck | Sphere, Cylinder |
| Chest, Abdomen, Pelvis | Box |
| Shoulders, Elbows, Knees | Sphere |
| Upper Arms, Forearms, Thighs, Shins | Cylinder |
| Hands, Feet | Box |

### Rule-Based Inference Engine
Located in `symptoms.js`. Contains 30+ rules mapping:
`bodyPart + symptom + severity → [conditions] + warning level + advice`

Warning levels: `Low` 🟢 | `Medium` 🟡 | `High` 🔴

### Heatmap Coloring
- **Mild** → Yellow (`#ffd740`)
- **Moderate** → Orange (`#ff9100`)
- **Severe** → Red (`#ff1744`)

---

## ⚠️ Medical Disclaimer

> **This application is a prototype demonstration only.**  
> It does NOT provide real medical diagnoses.  
> Always consult a licensed physician for any health concerns.

---

## 🔧 Tech Stack

- **3D Engine**: Three.js r128 (CDN)
- **Frontend**: Vanilla HTML5 + CSS3 + JavaScript (ES6 classes)
- **Fonts**: Syne + DM Sans + DM Mono (Google Fonts)
- **No backend required** — runs entirely in the browser

---

## 🏆 Hackathon Notes

- All code written on-site during the 6-hour window
- Modular ES6 class architecture (App, BodyModel, UIController)
- Edge cases handled: duplicate body-part/symptom entries update instead of duplicate
- Multi-part fever detection: systemic infection warning if fever + multiple body parts
- Emergency warnings (High risk) have a pulsing red glow animation
