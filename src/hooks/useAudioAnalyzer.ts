import { useEffect, useRef, useState } from 'react';
import Meyda from 'meyda';

export interface AudioFeatures {
  rms: number; // Energy / Volume
  spectralCentroid: number; // Brightness / Timbre
  zcr: number; // Zero Crossing Rate (Noise/Speech)
  isSpeech: boolean;
  isMusic: boolean;
}

export function useAudioAnalyzer(audioElement: HTMLAudioElement | null) {
  const [features, setFeatures] = useState<AudioFeatures>({
    rms: 0,
    spectralCentroid: 0,
    zcr: 0,
    isSpeech: false,
    isMusic: false,
  });

  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const analyzerRef = useRef<any>(null);
  const frameIdRef = useRef<number>(0);

  useEffect(() => {
    if (!audioElement) return;

    // Initialize Audio Context (must be after user interaction usually, handled by UI play click)
    const initAudio = () => {
      if (!audioContextRef.current) {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        audioContextRef.current = new AudioContext();
      }

      const ctx = audioContextRef.current;

      // Prevent multiple sources for same element
      if (!sourceRef.current) {
        try {
            sourceRef.current = ctx.createMediaElementSource(audioElement);
            sourceRef.current.connect(ctx.destination);
        } catch (e) {
            console.warn("Audio source already connected or CORS issue", e);
            return; // Likely CORS issue with stream
        }
      }

      if (analyzerRef.current) {
        analyzerRef.current.stop();
      }

      analyzerRef.current = Meyda.createMeydaAnalyzer({
        audioContext: ctx,
        source: sourceRef.current,
        bufferSize: 512,
        featureExtractors: ['rms', 'spectralCentroid', 'zcr'],
        callback: (data: any) => {
          if (!data) return;
          
          // Simple Heuristics for Classification
          const isSpeech = data.zcr > 100 && data.rms > 0.05; // High ZCR often means speech
          const isMusic = data.rms > 0.1 && data.zcr < 80;   // High Energy + Lower ZCR usually music

          setFeatures({
            rms: data.rms,
            spectralCentroid: data.spectralCentroid,
            zcr: data.zcr,
            isSpeech,
            isMusic
          });
        },
      });

      analyzerRef.current.start();
    };

    // Attach to play event to ensure context is allowed
    audioElement.addEventListener('play', initAudio);

    return () => {
      audioElement.removeEventListener('play', initAudio);
      if (analyzerRef.current) analyzerRef.current.stop();
      if (audioContextRef.current) audioContextRef.current.close();
      audioContextRef.current = null;
      sourceRef.current = null;
    };
  }, [audioElement]);

  return features;
}

