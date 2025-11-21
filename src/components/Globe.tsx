import { useRef, useMemo, useState } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { TextureLoader } from 'three';
import type { Station } from '../data/stations';
import { stations } from '../data/stations';

// Helper to convert lat/lng to 3D position
function getPosition(lat: number, lng: number, radius: number) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = (radius * Math.sin(phi) * Math.sin(theta));
  const y = (radius * Math.cos(phi));
  return new THREE.Vector3(x, y, z);
}

// Marker Component
const Marker = ({ station, radius, onClick }: { station: Station; radius: number, onClick: (station: Station) => void }) => {
  const position = useMemo(() => getPosition(station.lat, station.lng, radius), [station, radius]);
  const [hovered, setHovered] = useState(false);
  const scale = useMemo(() => 0.015 + (station.broadcasters / 4000), [station.broadcasters]);

  return (
    <group position={position}>
        <mesh onClick={(e) => { e.stopPropagation(); onClick(station); }}
              onPointerOver={() => setHovered(true)}
              onPointerOut={() => setHovered(false)}
              visible={false}>
            <sphereGeometry args={[scale * 3, 8, 8]} />
        </mesh>
        <mesh>
            <sphereGeometry args={[scale, 16, 16]} />
            <meshBasicMaterial color={hovered ? "#00ff00" : "#32cd32"} toneMapped={false} />
        </mesh>
        <mesh scale={[2, 2, 2]}>
            <sphereGeometry args={[scale, 16, 16]} />
            <meshBasicMaterial color="#32cd32" transparent opacity={0.3} toneMapped={false} />
        </mesh>
        {hovered && (
            <Html distanceFactor={1.5} position={[0, 0.05, 0]}>
            <div style={{ 
                background: 'rgba(0,0,0,0.9)', 
                color: '#32cd32', 
                padding: '4px 8px', 
                borderRadius: '4px',
                whiteSpace: 'nowrap',
                fontSize: '10px',
                fontWeight: 'bold',
                pointerEvents: 'none',
                border: '1px solid #32cd32',
                transform: 'translate3d(-50%, -100%, 0)'
            }}>
                {station.city}
            </div>
            </Html>
        )}
    </group>
  );
};

export default function Globe({ onSelect }: { onSelect?: (station: Station) => void }) {
  const globeRef = useRef<THREE.Mesh>(null);
  
  // 1. GENERATE TEXTURE PROGRAMMATICALLY
  // This bypasses all file loading, network, and caching issues.
  // We create a simple canvas texture in memory.
  const texture = useMemo(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      if (ctx) {
          // Ocean
          ctx.fillStyle = '#1a3355';
          ctx.fillRect(0, 0, 512, 256);
          
          // Fake Continents (Green blobs)
          ctx.fillStyle = '#228833';
          
          // Americas
          ctx.beginPath();
          ctx.arc(150, 100, 40, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(180, 180, 30, 0, Math.PI * 2);
          ctx.fill();

          // Europe/Africa
          ctx.beginPath();
          ctx.arc(280, 100, 35, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(290, 160, 40, 0, Math.PI * 2);
          ctx.fill();

          // Asia
          ctx.beginPath();
          ctx.arc(380, 90, 50, 0, Math.PI * 2);
          ctx.fill();

          // Australia
          ctx.beginPath();
          ctx.arc(420, 190, 20, 0, Math.PI * 2);
          ctx.fill();
          
          // Grid lines
          ctx.strokeStyle = 'rgba(255,255,255,0.1)';
          ctx.lineWidth = 1;
          for(let i=0; i<512; i+=50) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,256); ctx.stroke(); }
          for(let i=0; i<256; i+=50) { ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(512,i); ctx.stroke(); }
      }
      const t = new THREE.CanvasTexture(canvas);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
  }, []);

  const radius = 1;

  const handleStationClick = (station: Station) => {
    console.log("Clicked station:", station.name);
    if (onSelect) onSelect(station);
  };

  useFrame(() => {
    if (globeRef.current) {
        globeRef.current.rotation.y += 0.0005;
    }
  });

  return (
    <group>
      <ambientLight intensity={1.5} />
      <directionalLight position={[5, 3, 5]} intensity={1.5} />

      <mesh ref={globeRef} rotation={[0, 0, 0]}>
        <sphereGeometry args={[radius, 64, 64]} />
        {/* Using StandardMaterial now that we have a guaranteed texture and light */}
        <meshStandardMaterial 
            map={texture} 
            roughness={0.4}
            metalness={0.2}
        />
      </mesh>
      
      {stations.map(station => (
        <Marker 
          key={station.id} 
          station={station} 
          radius={radius} 
          onClick={handleStationClick}
        />
      ))}
    </group>
  );
}
