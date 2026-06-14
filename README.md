# Futuristic Stopwatch Web Application

A premium, production-ready stopwatch web application inspired by modern, futuristic UI design (glassmorphism, neon effects, dark/light modes).

## Features

- **Massive Timer Display**: Scaled up, highly visible digits and progress ring.
- **Micro-interactions**: Button ripples, hover lifts, and smooth transitions.
- **Lap Tracking**: Record laps with exact difference calculation between laps. Fastest and slowest laps are highlighted.
- **Data Persistence**: Automatically saves your sessions, laps, and preferences via Local Storage.
- **Statistics Dashboard**: Track your all-time total laps, longest session, and fastest lap.
- **Shortcuts**: Full keyboard control (`Space`, `L`, `R`, `M`, `F`, `D`).
- **Sound Effects**: Synthesized audio for timer events (start, pause, reset, lap) with mute support.
- **Achievements**: Unlockable badges for usage milestones.
- **Export Data**: Export recorded laps to CSV.
- **Easter Eggs**: Secret modes unlocked via specific interactions (e.g., Konami code, repetitive clicking).

## Keyboard Shortcuts

- `Space`: Start / Pause
- `L`: Record Lap
- `R`: Reset Timer
- `F`: Toggle Fullscreen
- `D`: Toggle Dark/Light Theme
- `M`: Toggle Mute

## Running Locally

To run this application locally, you can use any static file server:

```bash
# Using Python
python -m http.server 3000

# Using Node (npx)
npx serve -l 3000
```
Then navigate to `http://localhost:3000/Stopwatch%20Web%20Application.html`.

## Built With
- Vanilla HTML5
- CSS3 (Variables, Grid, Flexbox, Animations, Glassmorphism)
- Vanilla JavaScript (ES6+, Web Audio API, Local Storage)
