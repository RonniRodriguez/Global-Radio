import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import type { Station } from '../data/stations';
import { useEffect, useRef } from 'react';

// Helper (duplicated from Globe for now, should be in utils)
function getPosition(lat: number, lng: number, radius: number) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = (radius * Math.sin(phi) * Math.sin(theta));
  const y = (radius * Math.cos(phi));
  return new Vector3(x, y, z);
}

export default function CameraController({ selectedStation }: { selectedStation: Station | null }) {
  const { camera, controls } = useThree();
  const targetPosition = useRef<Vector3 | null>(null);
  const targetLookAt = useRef<Vector3 | null>(null);
  const isAnimating = useRef(false);

  useEffect(() => {
    if (selectedStation) {
      const radius = 1; // Globe radius
      const stationPos = getPosition(selectedStation.lat, selectedStation.lng, radius);
      
      // Calculate camera position: zoom in to radius + 0.5
      const direction = stationPos.clone().normalize();
      const camPos = direction.multiplyScalar(radius + 0.5);
      
      targetPosition.current = camPos;
      targetLookAt.current = stationPos;
      isAnimating.current = true;
    }
  }, [selectedStation]);

  useFrame((_state, delta) => {
    if (!isAnimating.current || !targetPosition.current || !targetLookAt.current) return;

    const step = 4 * delta; // Animation speed

    // Interpolate camera position
    camera.position.lerp(targetPosition.current, step);
    
    // Interpolate controls target (where camera looks)
    // @ts-ignore
    if (controls) {
        // @ts-ignore
        controls.target.lerp(targetLookAt.current, step);
        // @ts-ignore
        controls.update();
    }

    // Stop animating when close enough
    if (camera.position.distanceTo(targetPosition.current) < 0.01) {
      isAnimating.current = false;
    }
  });

  return null;
}

