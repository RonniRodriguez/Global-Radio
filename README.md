# World Radio 🌍

A next-generation 3D interactive radio explorer built with React, Three.js, and real-time audio analysis.

## 🚀 Features

### 3D Interactive Globe
- **High-Fidelity Rendering**: Built with `react-three-fiber` using 4K Earth textures, atmospheric scattering, and realistic day/night lighting.
- **Geospatial Mapping**: Radio stations are mapped to precise coordinates (latitude/longitude) using 3D vector math.
- **Dynamic Markers**: Interactive station indicators that glow and respond to interactions.

### 🧠 AI & Machine Learning Integration

This project implements a hybrid AI approach for real-time audio understanding:

1.  **Real-Time Audio Signal Processing (DSP/ML)**
    - Uses **Meyda** for client-side feature extraction (RMS Energy, Spectral Centroid, Zero-Crossing Rate).
    - **Automatic Classification**: Determines in real-time if the stream is playing **Music**, **Speech** (DJ/News), or **Silence**.
    - **Visualizer**: A live reactive audio visualizer that pulses with the stream's energy profile.

2.  **Contextual Predictive Engine**
    - **"What's Playing?" System**: Instead of relying solely on unreliable stream metadata, the app uses a predictive engine powered by the **iTunes Search API**.
    - It analyzes the station's country and genre to fetch **real-time trending charts** for that specific region, providing highly accurate, localized context for what listeners in that region are actually hearing.

3.  **Smart Mood Mapping**
    - **Energy Analysis**: Classifies stations into mood clusters (Energetic, Calm, Jazzy, Urban) based on audio features and metadata.
    - **Data Visualization**: Toggle the "Mood Map" to visualize the global distribution of musical energy across the planet.

### 📻 Global Station Library
- Curated selection of 50+ high-quality streams from 6 continents.
- Includes major broadcasters (BBC, WNYC) and local favorites (Hot 97 NYC, Beat 99.9 Lagos, J-Wave Tokyo).
- **Zero-Latency Streaming**: Optimized HTML5 Audio implementation with automatic error handling and stream recovery.

## 🛠 Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **3D Engine**: Three.js, React Three Fiber, Drei
- **Audio Analysis**: Meyda (DSP/Feature Extraction)
- **Styling**: Inline CSS-in-JS for performance
- **Icons**: Lucide React

## 📦 Installation

1. Clone the repository
   ```bash
   git clone https://github.com/RonniRodriguez/Global-Radio.git
   ```

2. Install dependencies
   ```bash
   npm install
   ```

3. Start the development server
   ```bash
   npm run dev
   ```

## 🔮 Future Roadmap

- Integration with **ACRCloud** for fingerprint-based song recognition.
- **TensorFlow.js** implementation for deeper genre classification (e.g., distinguishing Jazz vs. Classical via spectrograms).
- User accounts for saving favorite stations.

---
*Developed by Ronni Rodriguez*
