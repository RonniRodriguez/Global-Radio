// Version 4.1 - Debugging Mood Map
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Suspense, useState, useRef, useEffect } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { TextureLoader } from 'three';
import UI from './components/UI';
import type { Station } from './data/stations';
import { stations } from './data/stations';

// Import the texture from assets
import earthTexture from './assets/textures/8081_earthmap4k.jpg';

// Helper to convert lat/lng to 3D position
function getPosition(lat: number, lng: number, radius: number) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = (radius * Math.sin(phi) * Math.sin(theta));
  const y = (radius * Math.cos(phi));
  return new THREE.Vector3(x, y, z);
}

// Station Marker
function StationMarker({ station, onClick, colorMode }: { station: Station; onClick: (station: Station) => void; colorMode: 'default' | 'mood' }) {
  const position = getPosition(station.lat, station.lng, 1.01);
  const [hovered, setHovered] = useState(false);
  
  // Determine color based on mood
  const getMoodColor = (mood: string) => {
    if (!mood) return '#32cd32';
    switch(mood) {
      case 'Energetic': return '#ff3333'; // Red
      case 'Calm': return '#33ccff';      // Blue
      case 'Jazzy': return '#aa33ff';     // Purple
      case 'News': return '#ffffff';      // White
      case 'Tropical': return '#ffaa00';  // Orange
      case 'Urban': return '#ff00ff';     // Magenta
      case 'Eclectic': return '#33ffaa';  // Teal
      default: return '#32cd32';          // Green
    }
  };

  const baseColor = colorMode === 'mood' ? getMoodColor(station.mood) : '#32cd32';
  
  return (
    <group position={position}>
      <mesh 
        onClick={(e) => { e.stopPropagation(); onClick(station); }}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[0.015, 16, 16]} />
        {/* Using StandardMaterial to respond to light, but with emissive for visibility */}
        <meshStandardMaterial 
            color={hovered ? "#ffff00" : baseColor} 
            emissive={hovered ? "#ffff00" : baseColor}
            emissiveIntensity={0.5}
            roughness={0.2}
            metalness={0.5}
        />
      </mesh>
      {/* Glow */}
      <mesh>
        <sphereGeometry args={[0.025, 16, 16]} />
        <meshBasicMaterial color={baseColor} transparent opacity={0.3} />
      </mesh>
    </group>
  );
}

// Realistic Globe Component
function RealisticGlobe({ onSelect, viewMode }: { onSelect?: (station: Station) => void; viewMode: 'default' | 'mood' }) {
  const globeRef = useRef<THREE.Mesh>(null);
  const texture = useLoader(TextureLoader, earthTexture);
  
  return (
    <group>
      {/* Main Globe */}
      <mesh ref={globeRef} receiveShadow castShadow>
        <sphereGeometry args={[1, 128, 64]} />
        <meshStandardMaterial 
          map={texture}
          roughness={0.3}
          metalness={0.1}
          emissive="#112244"
          emissiveIntensity={0.05}
        />
      </mesh>
      
      {/* Atmosphere Glow */}
      <mesh scale={[1.02, 1.02, 1.02]}>
        <sphereGeometry args={[1, 64, 32]} />
        <meshBasicMaterial 
          color="#4488ff" 
          transparent 
          opacity={0.08}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      
      {/* Station Markers */}
      {stations.map(station => (
        <StationMarker 
          key={station.id} 
          station={station} 
          colorMode={viewMode}
          onClick={(s) => {
            console.log('Selected station:', s.name);
            onSelect?.(s);
          }}
        />
      ))}
    </group>
  );
}

// Sun Component
function Sun() {
  const sunRef = useRef<THREE.Mesh>(null);
  
  useFrame(({ clock }) => {
    if (sunRef.current) {
      const scale = 1 + Math.sin(clock.elapsedTime * 2) * 0.05;
      sunRef.current.scale.setScalar(scale);
    }
  });
  
  return (
    <group position={[5, 3, 5]}>
      <mesh ref={sunRef}>
        <sphereGeometry args={[0.3, 32, 32]} />
        <meshBasicMaterial color="#ffffaa" toneMapped={false} />
      </mesh>
      <mesh scale={[2, 2, 2]}>
        <sphereGeometry args={[0.3, 32, 32]} />
        <meshBasicMaterial color="#ffff00" transparent opacity={0.3} toneMapped={false} />
      </mesh>
      <mesh scale={[3, 3, 3]}>
        <sphereGeometry args={[0.3, 32, 32]} />
        <meshBasicMaterial color="#ffaa00" transparent opacity={0.1} toneMapped={false} />
      </mesh>
      <pointLight intensity={2} color="#ffffcc" />
    </group>
  );
}

function App() {
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [viewMode, setViewMode] = useState<'default' | 'mood'>('default');
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleDoubleClick = (e: MouseEvent) => {
      if (e.target === canvasRef.current || (e.target as HTMLElement).tagName === 'CANVAS') {
        setSelectedStation(null);
      }
    };
    window.addEventListener('dblclick', handleDoubleClick);
    return () => window.removeEventListener('dblclick', handleDoubleClick);
  }, []);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', background: '#000' }}>
      <UI 
        currentStation={selectedStation} 
        onStationClose={() => setSelectedStation(null)} 
        onSelectStation={setSelectedStation}
        viewMode={viewMode}
        onToggleViewMode={() => {
            console.log("Toggling view mode from", viewMode);
            setViewMode(v => v === 'default' ? 'mood' : 'default');
        }}
      />
      
      <div ref={canvasRef} style={{ width: '100%', height: '100%' }}>
        <Canvas camera={{ position: [0, 0, 2.5], fov: 45 }}>
          <color attach="background" args={['#000511']} />
          <ambientLight intensity={0.8} />
          <directionalLight position={[5, 3, 5]} intensity={2.5} color="#ffffee" castShadow />
          <directionalLight position={[-5, -3, -5]} intensity={0.5} color="#6699ff" />
          <directionalLight position={[0, 0, -5]} intensity={0.3} color="#4488ff" />
          
          <Suspense fallback={null}>
            <Sun />
            <RealisticGlobe onSelect={setSelectedStation} viewMode={viewMode} />
          </Suspense>
          
          <OrbitControls 
            enablePan={false}
            minDistance={1.5}
            maxDistance={4}
            rotateSpeed={0.5}
            enableDamping
            dampingFactor={0.05}
          />
        </Canvas>
      </div>
    </div>
  );
}

export default App;