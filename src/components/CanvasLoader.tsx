import { Html, useProgress } from '@react-three/drei';

export default function CanvasLoader() {
  const { progress } = useProgress();
  return (
    <Html center>
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'column',
      }}>
        <span style={{ 
          fontSize: 14,
          color: '#F1F1F1',
          fontWeight: 800,
          marginTop: 40 
        }}>
          {progress.toFixed(2)}%
        </span>
      </div>
    </Html>
  );
}

