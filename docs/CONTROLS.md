# Word-Trek Controls Reference

Complete guide to navigating the cosmos of language.

---

## Quick Reference

| Key | Action | Description |
|-----|--------|-------------|
| `W` | Move Up | Navigate to higher token options |
| `A` | Move Left | Navigate to left token options |
| `S` | Move Down | Navigate to lower token options |
| `D` | Move Right | Navigate to right token options |
| `J` | Temperature Up | Increase creativity (+0.1) |
| `K` | Temperature Down | Decrease creativity (-0.1) |
| `Space` | Bullet Time | Slow motion for precise selection |

---

## Navigation Controls

### WASD Movement

Your spaceship responds to WASD keys like a flight stick:

```
           W (Up)
             ▲
             │
    A (Left) ◄───► D (Right)
             │
             ▼
           S (Down)
```

**Movement Characteristics:**

- **Instant response** — Ship moves immediately when key is pressed
- **Smooth movement** — Continuous movement while key is held
- **Boundary limits** — Ship cannot exit the playable area
- **Visual feedback** — Ship tilts slightly in direction of movement

**Tips:**
- Use small taps for precise positioning
- Hold keys for faster travel across the screen
- Combine keys (W+D, A+S) for diagonal movement

### Movement Bounds

The spaceship is constrained to a rectangular play area:

```
┌─────────────────────────────────────────┐
│  Y = +6                                  │
│     ┌───────────────────────────┐        │
│     │                           │        │
│     │       PLAY AREA           │        │
│     │                           │        │
│     │           🚀              │ ← You  │
│     │                           │        │
│     │                           │        │
│     └───────────────────────────┘        │
│  Y = -6                       X: -10→10  │
└─────────────────────────────────────────┘
```

- **Horizontal (X)**: -10 to +10 units
- **Vertical (Y)**: -6 to +6 units

---

## Temperature Control

Temperature controls how "creative" or "predictable" the LLM's word choices are.

### Keys

| Key | Action | Range |
|-----|--------|-------|
| `J` | Increase temperature (+0.1) | Max: 2.0 |
| `K` | Decrease temperature (-0.1) | Min: 0.1 |

### Temperature Effects

```
┌─────────────────────────────────────────────────────────────┐
│                    TEMPERATURE SPECTRUM                      │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  0.1        0.5        1.0        1.5        2.0            │
│   │          │          │          │          │              │
│   ▼          ▼          ▼          ▼          ▼              │
│                                                             │
│  ❄️ COLD              ⚖️ BALANCED              🔥 HOT        │
│  Deterministic       Moderate variety      Highly random   │
│  Repetitive          Natural flow          Surprising       │
│  Predictable         Good storytelling      Creative chaos   │
│                                                             │
│  "The cat sat     "The curious cat     "The mystical feline │
│   on the mat."     wandered through     tumbled through    │
│                     the garden."        cosmic gardens."   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### When to Use Each Range

**Low Temperature (0.1 - 0.4)** ❄️
- Learning grammar patterns
- Technical or factual content
- Consistent, predictable output
- When you want the "expected" next word

**Medium Temperature (0.5 - 1.0)** ⚖️
- Natural storytelling
- Balanced variety
- General gameplay
- Most situations

**High Temperature (1.1 - 2.0)** 🔥
- Creative writing
- Unexpected plot twists
- Exploring wild possibilities
- When you want surprises

### Visual Feedback

The temperature display shows:
- Current value (e.g., "0.7")
- Color-coded bar (blue → green → red)
- Cold/hot indicators (❄️ / 🔥)

---

## Special Abilities

### Bullet Time (Space)

Press `Space` to activate slow motion:

```
┌─────────────────────────────────────────────────────────────┐
│                     BULLET TIME                              │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Press SPACE → Time slows to 10% speed                       │
│                                                              │
│  Normal:    Tokens fly toward you at full speed             │
│  Bullet Time: Tokens crawl, giving time to aim               │
│                                                              │
│  Duration:    5 seconds (game time)                          │
│  Real time:   0.5 seconds                                    │
│  Cooldown:    30 seconds before next use                     │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

**How It Works:**

1. Press `Space` when you see a token you want
2. Time slows dramatically (10% normal speed)
3. You have 5 seconds (game time) to position perfectly
4. Real-time duration is ~0.5 seconds
5. After use, wait 30 seconds cooldown

**When to Use:**
- Multiple tokens clustered together
- A rare/valuable token appears
- You spot a wormhole
- Need precise positioning

**Strategic Tips:**
- Save for critical moments
- Don't waste on easy tokens
- Watch your cooldown timer
- The visual slowdown is dramatic - use it!

---

## Game Mechanics Explained

### Token Selection

Tokens fly toward you from the distance. Your goal is to "fly through" the word you want:

```
    Time = 0s          Time = 2s          Time = 4s
        │                  │                  │
        ▼                  ▼                  ▼
    ┌───────┐          ┌───────┐              
    │  the  │          │       │              
    │       │          │       │              
    │       │          │       │              
    └───────┘          └───┬───┘              
                            │                  
    Tokens approach         │     ┌───────┐    
    from distance           │     │   🚀  │    
                            │     │       │    
                            ▼     └───────┘    
                        Collection zone       
```

**Collision Detection:**
- Tokens have a collision radius (~0.8 units)
- If your ship overlaps with a token when it reaches Z=0
- That token is "collected" and added to your text
- Other tokens are "missed"

### Scoring System

| Action | Points |
|--------|--------|
| Token collected | +10 |
| High-probability token | +20 (2x multiplier) |
| Wormhole collected | +100 |
| Token missed | -5 penalty |

**Probability Multiplier:**
Tokens with high probability (the "expected" word) give bonus points!

### Wormholes

Rare artifacts that let you branch the narrative:

```
        ┌─────────────────────────────────────────┐
        │         WORMHOLE COLLECTED!             │
        │                                         │
        │   Choose your path:                     │
        │                                         │
        │   ┌─────────┐  ┌─────────┐  ┌─────────┐ │
        │   │ ADVENT  │  │ ROMANCE │  │ THRILL  │ │
        │   │  🔮     │  │   💕    │  │   ⚡    │ │
        │   └─────────┘  └─────────┘  └─────────┘ │
        │                                         │
        │   Click a destination to diverge        │
        └─────────────────────────────────────────┘
```

**When You Collect a Wormhole:**
1. Game pauses
2. Map view opens
3. Choose a narrative branch
4. Generation continues with new direction

---

## Beginner Tips

### Getting Started

1. **Start with medium temperature** (0.7)
   - Good balance of predictability and variety
   - Easier to anticipate word choices

2. **Learn token positions**
   - Tokens appear in lanes
   - Memorize which lane has which word

3. **Use bullet time sparingly**
   - Save it for tricky situations
   - 30-second cooldown is significant

4. **Read ahead**
   - Watch incoming tokens
   - Plan your path early

### Common Mistakes

❌ **Chasing every token**
- Focus on one token per wave
- Pick your target and commit

❌ **Ignoring temperature**
- Adjust temperature for your goal
- Low = learning, High = creative

❌ **Wasting bullet time**
- Use strategically
- Don't panic-use it

❌ **Missing wormholes**
- They're worth 100 points!
- Change your path for them

### Advanced Techniques

**The "Lead" Method:**
```
Token approaching at 2 o'clock position
→ Start moving before it reaches you
→ Arrive at collection point as it arrives
→ Smooth, efficient movement
```

**The "Hover" Strategy:**
```
Stay in center of play area
→ Minimum distance to any token
→ React to last moment changes
→ Good for beginners
```

**The "Lane Lock" Technique:**
```
Identify your target token's lane
→ Match your Y position to its lane
→ Adjust X position only
→ Reduces decision complexity
```

---

## Keyboard Layout

For reference, here's the key layout:

```
    ┌───┬───┬───┬───┬───┬───┬───┬───┬───┬───┬───┬───┬───┬───────┐
    │ ` │ 1 │ 2 │ 3 │ 4 │ 5 │ 6 │ 7 │ 8 │ 9 │ 0 │ - │ = │ Back  │
    ├───┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─────┤
    │ Tab │ Q │ W │ E │ R │ T │ Y │ U │ I │ O │ P │ [ │ ] │  \  │
    ├─────┴┬──┴┬──┴┬──┴┬──┴┬──┴┬──┴┬──┴┬──┴┬──┴┬──┴┬──┴┬──┴┬─────┤
    │ Caps │ A │ S │ D │ F │ G │ H │ J │ K │ L │ ; │ ' │   Enter│
    ├──────┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─┴─┬─┴───┴─────┤
    │ Shift  │ Z │ X │ C │ V │ B │ N │ M │ , │ . │ / │   Shift   │
    └────────┴───┴───┴───┴───┴───┴───┴───┴───┴───┴───┴───────────┘
    
    GAME KEYS HIGHLIGHTED:
    
    ┌───┐
    │ W │ ← UP
    ├───┤
    │A│S│D│ ← LEFT/DOWN/RIGHT
    └─┴─┴─┘
    
    ┌───┬───┐
    │ J │ K │ ← TEMPERATURE UP/DOWN
    └───┴───┘
    
    ┌───────┐
    │ SPACE │ ← BULLET TIME
    └───────┘
```

---

## Accessibility

### Alternative Controls (Future)

The game may support alternative input methods:

- Arrow keys for movement (future update)
- Mouse positioning (future update)
- Touch/screen controls (mobile - future)

### Visual Aids

- High contrast tokens available (settings)
- Larger text options (settings)
- Colorblind-friendly palette (settings)

---

## Troubleshooting Controls

### Keys Not Responding

1. Click on the game area to give it focus
2. Check if any browser extensions intercept keys
3. Try refreshing the page
4. Ensure keyboard is connected

### Sticky Movement

- Check for debris under keys
- Release all keys and repress
- The game may have missed a key-up event

### Input Delay

- Close CPU-intensive applications
- Check if browser is in power-saving mode
- Verify 60+ FPS in performance stats

---

*"Master the controls. Master the language."*