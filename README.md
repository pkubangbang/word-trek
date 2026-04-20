# Word-Trek 🚀

**Navigate the cosmos of language, one token at a time.**

Word-Trek is an immersive first-person spaceship game that gamifies LLM token prediction. Fly through streams of words, make choices that shape generated text, and train your "LLM instinct" while learning languages along the way.

---

## 🎮 Concept

Ever wondered what it feels like to *be* an LLM? Word-Trek puts you in the pilot seat of a spaceship cockpit, where you navigate through tokens flying toward you. Each word you "fly through" becomes part of the generated text. Your steering choices determine what comes next.

**It's like being the autocomplete engine yourself.**

---

## 🎯 Purpose

Word-Trek serves dual purposes:

- **Language Learning** — Develop intuition for word patterns, grammar, and vocabulary by actively predicting next tokens in context.
- **LLM Instinct Training** — Understand how large language models "think" by experiencing token prediction firsthand. Build intuition for prompt engineering and AI behavior.

---

## 🕹️ How It Works

```
                    ┌─────────────────────────────────────────┐
                    │           INCOMING TOKENS               │
                    │                                         │
                    │      🌀 wormhole    ┌─────┐              │
                    │         ○          │ the │ ← options   │
                    │                    └─────┘              │
                    │            ┌──────────────┐            │
                    │            │   SPACESHIP   │            │
                    │            │      🚀       │            │
                    │            │   [temperature│ 0.7]       │
                    │            └──────────────┘            │
                    └─────────────────────────────────────────┘
                    
        ┌─────────────────────────────────────────────────────────┐
        │ Generated Text:                                         │
        │ "Once upon a time in a distant galaxy, where stars..."  │
        └─────────────────────────────────────────────────────────┘
```

### Core Loop

1. **Tokens approach** — Words/tokens fly toward your cockpit from the distance
2. **Steer to select** — Navigate your spaceship over the word you choose
3. **Text builds** — Your selections form a growing text stream at the bottom
4. **End of generation** — Hit the EOF token to complete your journey

---

## 🎛️ Controls

### Navigation

| Key | Action |
|-----|--------|
| `W` | Move **up** |
| `A` | Move **left** |
| `S` | Move **down** |
| `D` | Move **right** |

### Temperature Control

Temperature affects how "creative" or "predictable" the LLM's word choices are:

| Key | Action |
|-----|--------|
| `J` | **Increase** temperature (+0.1) — more creative, unpredictable |
| `K` | **Decrease** temperature (-0.1) — more focused, deterministic |

*Temperature range: 0.1 → 2.0*

### Special Abilities

| Key | Action |
|-----|--------|
| `Space` | **Bullet Time** — Slow motion for 5s (actual 0.5s) to make precise selections |

---

## 🌀 Wormholes: Divergence Points

Wormholes are rare artifacts scattered throughout your journey. When collected:

1. **Map View opens** — See all accessible "destinations" as road signs
2. **Choose a path** — Click a destination to diverge
3. **Conversation branches** — Generation continues from that point, creating a new timeline

```
        ╔══════════════════════════════════════════╗
        ║           WORMHOLE MAP                    ║
        ║                                           ║
        ║    ┌────────────┐                         ║
        ║    │ 📍 Start   │  ← Current position     ║
        ║    └────────────┘                         ║
        ║           │                               ║
        ║    ┌──────┼──────┐                        ║
        ║    ▼      ▼      ▼                        ║
        ║ ┌──────┐ ┌──────┐ ┌──────┐               ║
        ║ │advent│ │romant│ │thrill│ ← Destinations║
        ║ │ ure  │ │  ic  │ │  er  │   (click one)  ║
        ║ └──────┘ └──────┘ └──────┘               ║
        ╚══════════════════════════════════════════╝
```

**Use cases:**
- Explore different narrative branches
- Compare how temperature affects outcomes
- "Undo" by returning to earlier divergence points

---

## 🛠️ Tech Stack

**100% Frontend** — No backend required. Everything runs in your browser.

| Layer | Technology |
|-------|------------|
| **3D Rendering** | Three.js — WebGL-powered 3D cockpit and space environment |
| **UI/Controls** | Vanilla JS / TypeScript + HTML5 Canvas |
| **LLM Engine** | [WebLLM.js](https://github.com/mlc-ai/web-llm) — In-browser LLM inference via WebGPU |
| **Styling** | CSS / Tailwind (TBD) |

### Why WebLLM.js?

- **Zero latency** — LLM runs locally, no API calls
- **Privacy** — Everything stays on your device
- **Offline capable** — Works without internet after model download
- **Token probabilities** — Access to raw logits for word prediction visualization

---

## ⚡ Getting Started

### Prerequisites

Before installing Word-Trek, ensure you have:

- **Node.js** v18.0.0 or higher
- **npm** v9.0.0 or higher (comes with Node.js)
- **A WebGPU-compatible browser** (see Browser Compatibility below)
- **At least 4GB RAM** (8GB recommended for LLM model loading)
- **A dedicated GPU** recommended for smooth performance

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/word-trek.git
cd word-trek

# Install dependencies
npm install

# Start the development server
npm run dev
```

The game will be available at `http://localhost:5173`

### First-Time Setup

When you first launch Word-Trek:

1. **WebGPU Check** — The game automatically checks for WebGPU support
2. **Model Download** — On first run, the LLM model downloads to your browser cache (~500MB-1GB depending on model)
3. **GPU Initialization** — WebGPU initializes your GPU for inference

> **Note**: Model download happens once and is cached in your browser. Subsequent loads are much faster.

---

## 🌐 Browser Compatibility

Word-Trek requires **WebGPU** for in-browser LLM inference.

| Browser | Version | Support |
|---------|---------|---------|
| Chrome | 113+ | ✅ Full support |
| Edge | 113+ | ✅ Full support |
| Chrome Canary | Latest | ✅ Full support |
| Firefox Nightly | Latest | ⚠️ Requires `dom.webgpu.enabled` flag |
| Safari | 17+ | ⚠️ Experimental, may have issues |
| Firefox Stable | Any | ❌ Not supported |
| Safari < 17 | Any | ❌ Not supported |

### Enabling WebGPU in Firefox Nightly

1. Open `about:config`
2. Search for `dom.webgpu.enabled`
3. Set to `true`
4. Restart Firefox

### Checking WebGPU Support

Visit `chrome://gpu` in Chrome to verify WebGPU is enabled and see your GPU details.

---

## 🏗️ Architecture Overview

Word-Trek is built with a modular architecture:

```
┌─────────────────────────────────────────────────────────────┐
│                        Word-Trek                             │
├──────────────┬──────────────┬──────────────┬────────────────┤
│   3D World   │  LLM Engine  │   Game UI    │  Input/Events  │
│   (Three.js) │  (WebLLM)    │   (DOM)      │   (Handlers)   │
├──────────────┼──────────────┼──────────────┼────────────────┤
│              │              │              │                │
│  • Scene     │  • Model     │  • HUD       │  • Keyboard    │
│  • Camera    │  • Sampling  │  • Text      │  • Mouse       │
│  • Tokens    │  • Streaming │  • Score    │  • Events      │
│  • Stars     │  • Probabilt │  • Controls │                │
│  • Ship      │              │              │                │
└──────────────┴──────────────┴──────────────┴────────────────┘
                           │
                    ┌──────┴──────┐
                    │   WebGPU    │
                    │  (Browser)  │
                    └─────────────┘
```

### Key Modules

| Module | Location | Purpose |
|--------|----------|---------|
| `GameEngine` | `src/game/` | Main game loop, state management |
| `World` | `src/game/` | Three.js scene, rendering |
| `LLMEngine` | `src/llm/` | WebLLM integration, token prediction |
| `TokenSampler` | `src/llm/` | Temperature scaling, sampling |
| `UIManager` | `src/ui/` | HUD overlays, display updates |
| `GameUI` | `src/ui/` | Detailed HUD components |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed technical documentation.

---

## 🔧 Troubleshooting

### "WebGPU not supported" error

**Cause**: Your browser doesn't support WebGPU or it's disabled.

**Solutions**:
- Use Chrome 113+ or Edge 113+
- In Firefox Nightly, enable `dom.webgpu.enabled` in `about:config`
- Update your GPU drivers
- Check `chrome://gpu` for WebGPU status

### Model loading fails

**Cause**: Insufficient memory or network issues.

**Solutions**:
- Close other tabs/applications to free RAM
- Check your internet connection
- Clear browser cache and retry
- Try a smaller model (if configurable)

### Low FPS / Stuttering

**Cause**: GPU can't keep up with rendering + LLM inference.

**Solutions**:
- Reduce browser window size
- Close other GPU-intensive applications
- Update GPU drivers
- Check `chrome://gpu` for any errors

### Black screen on start

**Cause**: WebGL/WebGPU initialization failed.

**Solutions**:
- Check browser console for errors (F12)
- Verify GPU is not blocked (`chrome://gpu`)
- Try disabling browser extensions
- Restart browser

### Controls not responding

**Cause**: Focus not on game canvas.

**Solutions**:
- Click on the game area to focus
- Check if keyboard is captured by another element
- Try pressing Tab to cycle focus

---

## 🚧 Status

**Early Development** — Project is in the ideation and prototyping phase.

---

## 🤝 Contributing

Contributions welcome! This is an experimental project exploring the intersection of gaming and AI education.

---

## 📄 License

MIT

---

*"Fly through language. Land on understanding."*