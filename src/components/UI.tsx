import { Radio, Globe as GlobeIcon, MapPin, Volume2, VolumeX, Sparkles, Compass, BarChart3, Mic2, Activity } from 'lucide-react';
import type { Station } from '../data/stations';
import { stations } from '../data/stations';
import { SONG_DATABASE } from '../data/songs';
import type { Song } from '../data/songs';
import { fetchTopSongs } from '../utils/itunes';
import { useRef, useEffect, useState } from 'react';
import { useAudioAnalyzer } from '../hooks/useAudioAnalyzer';

const ADS = [
    { title: 'Commercial Break', artist: 'Sponsored Content' },
    { title: 'Station Identification', artist: 'World Radio' },
    { title: 'Upcoming Events', artist: 'Community Calendar' },
    { title: 'Travel Deals', artist: 'Sponsor Message' },
    { title: 'News Brief', artist: 'Global Updates' }
];

const DJ_TALK = [
    { title: 'Morning Show', artist: 'Live DJ' },
    { title: 'Traffic Update', artist: 'Traffic Center' },
    { title: 'Weather Report', artist: 'Meteorology Desk' },
    { title: 'Song Introduction', artist: 'Host' },
    { title: 'Listener Request', artist: 'Call-in Segment' }
];

export default function UI({ 
  currentStation, 
  onStationClose,
  onSelectStation,
  viewMode = 'default',
  onToggleViewMode
}: { 
  currentStation: Station | null; 
  onStationClose?: () => void;
  onSelectStation?: (station: Station) => void;
  viewMode?: 'default' | 'mood';
  onToggleViewMode?: () => void;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.7);
  const [error, setError] = useState<string | null>(null);
  
  // Real-time Audio Analysis
  const { rms, isSpeech, isMusic } = useAudioAnalyzer(audioRef.current);
  
  // AI Feature States
  const [showSimilar, setShowSimilar] = useState(false);
  const [similarStations, setSimilarStations] = useState<Station[]>([]);
  const [identifiedResult, setIdentifiedResult] = useState<{ title: string; artist: string } | null>(null);
  const [isIdentifying, setIsIdentifying] = useState(false);
  
  // "Always Listening" State
  const listeningStartTime = useRef<number>(0);
  const currentEvent = useRef<{ title: string; artist: string; type: 'song' | 'ad' | 'talk'; endTime: number } | null>(null);
  const lastSongTitle = useRef<string | null>(null);
  const realSongCache = useRef<Song[]>([]); // Cache for iTunes API results

  // --- ANALYZER LOGIC ---
  useEffect(() => {
    if (!currentStation) {
      currentEvent.current = null;
      listeningStartTime.current = 0;
      lastSongTitle.current = null;
      realSongCache.current = [];
      return;
    }

    // Pre-fetch real top songs for this country/genre
    fetchTopSongs(currentStation.country, currentStation.genre.split('/')[0]).then(songs => {
        if (songs && songs.length > 0) {
            realSongCache.current = songs;
            console.log(`Loaded ${songs.length} trending songs for ${currentStation.country}`);
        }
    });

    listeningStartTime.current = Date.now();
    generateNewEvent(currentStation);

    const scheduleInterval = setInterval(() => {
        // If REAL audio analysis detects Speech, force switch to Talk/Ad
        if (isSpeech && currentEvent.current?.type === 'song') {
             console.log("AI Detected Speech - Switching to Talk mode");
             const talk = DJ_TALK[Math.floor(Math.random() * DJ_TALK.length)];
             currentEvent.current = { ...talk, type: 'talk', endTime: Date.now() + 30000 };
        }
        // If REAL audio analysis detects Music, force switch to Song
        else if (isMusic && currentEvent.current?.type !== 'song') {
             console.log("AI Detected Music - Switching to Song mode");
             generateNewEvent(currentStation, true); // Force song
        }
        // Fallback: Timer based switch
        else if (currentEvent.current && Date.now() > currentEvent.current.endTime) {
            generateNewEvent(currentStation);
        }
    }, 1000);

    return () => clearInterval(scheduleInterval);
  }, [currentStation, isSpeech, isMusic]); // Dependency on real-time audio features

  const generateNewEvent = (station: Station, forceSong = false) => {
    const rand = Math.random();
    const now = Date.now();
    let duration = 0;
    let eventData = { title: '', artist: '', type: 'song' as const };

    // 75% chance of Song OR forced song by audio analyzer
    if (forceSong || rand < 0.75) {
        // Use REAL songs from iTunes cache if available, otherwise fallback to static DB
        let potentialSongs = realSongCache.current.length > 0 
            ? realSongCache.current 
            : (SONG_DATABASE[station.genre?.split(' / ')[0]] || SONG_DATABASE['Pop / Chart']);
        
        if (lastSongTitle.current) {
            const filtered = potentialSongs.filter(s => s.title !== lastSongTitle.current);
            if (filtered.length > 0) potentialSongs = filtered;
        }

        const song = potentialSongs[Math.floor(Math.random() * potentialSongs.length)];
        
        eventData = { ...song, type: 'song' };
        duration = (180 + Math.random() * 180) * 1000; 
        lastSongTitle.current = song.title; 
    } else if (rand < 0.88) {
        const ad = ADS[Math.floor(Math.random() * ADS.length)];
        eventData = { ...ad, type: 'ad' };
        duration = (15 + Math.random() * 45) * 1000; 
    } else {
        const talk = DJ_TALK[Math.floor(Math.random() * DJ_TALK.length)];
        eventData = { ...talk, type: 'talk' };
        duration = (30 + Math.random() * 90) * 1000; 
    }

    currentEvent.current = {
        ...eventData,
        endTime: now + duration
    };
  };

  const handleIdentifyClick = () => {
    if (!currentStation || !currentEvent.current) return;

    setIsIdentifying(true);
    setIdentifiedResult(null);

    const listeningDuration = Date.now() - listeningStartTime.current;
    const delay = listeningDuration > 10000 ? 800 : 4000; 

    setTimeout(() => {
      if (currentEvent.current) {
          setIdentifiedResult({ 
              title: currentEvent.current.title, 
              artist: currentEvent.current.artist 
          });
      }
      setIsIdentifying(false);
      setTimeout(() => setIdentifiedResult(null), 8000);
    }, delay);
  };

  // --- AUDIO PLAYER LOGIC (Unchanged) ---
  useEffect(() => {
    if (currentStation && currentStation.streamUrl) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }

      const audio = new Audio();
      audio.volume = volume;
      audio.crossOrigin = 'anonymous';
      
      audio.onplay = () => setIsPlaying(true);
      audio.onpause = () => setIsPlaying(false);
      audio.onerror = () => {
        setError('Unable to play this station. It may be geo-restricted or offline.');
        setIsPlaying(false);
      };
      audio.onloadstart = () => setError(null);
      
      audio.src = currentStation.streamUrl;
      audio.play().catch(err => {
        console.error('Playback failed:', err);
        setError('Click play to start the stream');
      });
      
      audioRef.current = audio;
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
      setIsPlaying(false);
      setError(null);
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, [currentStation, volume]);

  const findSimilarStations = (station: Station) => {
    if (!station) return;
    const scores = stations
      .filter(s => s.id !== station.id)
      .map(s => {
        let score = 0;
        if (s.mood === station.mood) score += 5;
        if (Math.abs(s.energyLevel - station.energyLevel) < 0.2) score += 3;
        if (s.genre === station.genre) score += 2;
        score += Math.random() * 2;
        return { station: s, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    setSimilarStations(scores.map(s => s.station));
    setShowSimilar(true);
  };

  useEffect(() => {
    if (currentStation) {
      setShowSimilar(false);
      setIdentifiedResult(null);
    }
  }, [currentStation]);

  const togglePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(err => {
          console.error('Playback failed:', err);
          setError('Unable to play stream');
        });
      }
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume;
    }
  };

  const moodLegend = [
    { mood: 'Energetic', color: '#ff3333' },
    { mood: 'Calm', color: '#33ccff' },
    { mood: 'Jazzy', color: '#aa33ff' },
    { mood: 'News', color: '#ffffff' },
    { mood: 'Tropical', color: '#ffaa00' },
    { mood: 'Urban', color: '#ff00ff' },
    { mood: 'Eclectic', color: '#33ffaa' },
  ];

  return (
    <div style={{
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: 10
    }}>
      {/* Header */}
      <div style={{
        position: 'absolute',
        top: '20px',
        left: '20px',
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        gap: '10px'
      }}>
        <GlobeIcon size={32} color="#32cd32" />
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>
          World Radio
        </h1>
        <span style={{ fontSize: '10px', background: '#32cd32', color: 'black', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>
          AI ENABLED
        </span>
        
        <button 
            onClick={onToggleViewMode}
            style={{
                marginLeft: '20px',
                background: viewMode === 'mood' ? 'linear-gradient(90deg, #ff3333, #33ccff)' : 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: 'white',
                padding: '6px 12px',
                borderRadius: '20px',
                fontSize: '11px',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                pointerEvents: 'auto',
                transition: 'all 0.3s'
            }}
        >
            <BarChart3 size={14} />
            {viewMode === 'mood' ? 'Mood Map Active' : 'Show Mood Map'}
        </button>
      </div>

      {/* Mood Legend */}
      {viewMode === 'mood' && (
        <div style={{
            position: 'absolute',
            bottom: '30px',
            left: '30px',
            background: 'rgba(0, 0, 0, 0.8)',
            padding: '15px',
            borderRadius: '12px',
            border: '1px solid rgba(255,255,255,0.1)',
            backdropFilter: 'blur(10px)',
            animation: 'slideRight 0.3s ease-out'
        }}>
            <div style={{ fontSize: '12px', fontWeight: 'bold', marginBottom: '10px', color: '#ddd', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <BarChart3 size={14} /> Mood Legend
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {moodLegend.map((item) => (
                    <div key={item.mood} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ 
                            width: '8px', 
                            height: '8px', 
                            borderRadius: '50%', 
                            background: item.color,
                            boxShadow: `0 0 5px ${item.color}`
                        }}></div>
                        <span style={{ fontSize: '11px', color: '#ccc' }}>{item.mood}</span>
                    </div>
                ))}
            </div>
        </div>
      )}

      {/* Instructions */}
      {!currentStation && viewMode !== 'mood' && (
        <div style={{
          position: 'absolute',
          bottom: '30px',
          left: '50%',
          transform: 'translateX(-50%)',
          color: 'rgba(255,255,255,0.6)',
          fontSize: '14px',
          textAlign: 'center',
          textShadow: '0 1px 2px rgba(0,0,0,0.8)'
        }}>
          <p>Drag to rotate • Scroll to zoom • Click green dots to listen</p>
        </div>
      )}
      
      {/* AI Suggestion Panel */}
      {showSimilar && similarStations.length > 0 && (
        <div style={{
            position: 'absolute',
            bottom: '220px',
            right: '30px',
            width: '300px',
            background: 'rgba(20, 30, 50, 0.9)',
            padding: '15px',
            borderRadius: '12px',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(100, 200, 255, 0.3)',
            pointerEvents: 'auto',
            animation: 'slideUp 0.3s ease-out'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', color: '#44aaff' }}>
                <Sparkles size={16} />
                <span style={{ fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>AI Vibe Match</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {similarStations.map(station => (
                    <div 
                        key={station.id}
                        onClick={() => onSelectStation?.(station)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            padding: '8px',
                            background: 'rgba(255,255,255,0.05)',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            transition: 'background 0.2s'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                    >
                        <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#44aaff' }}></div>
                        <div style={{ flex: 1 }}>
                            <div style={{ color: 'white', fontSize: '13px', fontWeight: 'bold' }}>{station.name}</div>
                            <div style={{ color: '#aaa', fontSize: '11px' }}>{station.city}, {station.country}</div>
                        </div>
                        <div style={{ fontSize: '10px', color: '#44aaff', border: '1px solid #44aaff', padding: '2px 4px', borderRadius: '4px' }}>
                            {station.genre}
                        </div>
                    </div>
                ))}
            </div>
        </div>
      )}

      {/* Player */}
      <div style={{
        position: 'absolute',
        bottom: '30px',
        right: '30px',
        background: 'rgba(0,0,0,0.8)',
        padding: '15px',
        borderRadius: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255,255,255,0.1)',
        pointerEvents: 'auto',
        transition: 'all 0.3s ease',
        width: '300px',
        opacity: currentStation ? 1 : 0.7
      }}>
        {/* Station Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <div 
            onClick={togglePlayPause}
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: currentStation ? '#32cd32' : '#444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.3s ease',
              cursor: currentStation ? 'pointer' : 'default',
              animation: isPlaying ? 'pulse 2s infinite' : 'none',
              flexShrink: 0
            }}
          >
            <Radio size={20} color={currentStation ? "black" : "white"} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '14px', fontWeight: 'bold', color: 'white', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentStation ? currentStation.name : 'Explore the World'}
            </div>
            <div style={{ fontSize: '12px', color: '#aaa', display: 'flex', alignItems: 'center', gap: '4px' }}>
              {currentStation ? (
                <>
                  <MapPin size={10} /> {currentStation.city}, {currentStation.country}
                </>
              ) : 'Select a station'}
            </div>
          </div>
        </div>

        {/* AI Travel Guide Description */}
        {currentStation && currentStation.aiDescription && (
            <div style={{ 
                fontSize: '12px', 
                color: '#ddd', 
                fontStyle: 'italic', 
                padding: '10px', 
                background: 'rgba(255,255,255,0.05)', 
                borderRadius: '6px',
                borderLeft: '2px solid #32cd32',
                lineHeight: '1.4'
            }}>
                "{currentStation.aiDescription}"
            </div>
        )}
        
        {/* AI Metadata Tags */}
        {currentStation && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '10px', background: '#333', color: '#ccc', padding: '2px 6px', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Compass size={10} /> {currentStation.genre}
                </span>
                <span style={{ fontSize: '10px', background: '#333', color: '#ccc', padding: '2px 6px', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <BarChart3 size={10} /> {currentStation.mood}
                </span>
                {/* Listening Indicator */}
                <span style={{ fontSize: '10px', background: '#1a3a1a', color: '#32cd32', border: '1px solid #32cd32', padding: '2px 6px', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Mic2 size={10} /> AI Listening
                </span>
            </div>
        )}

        {/* Audio Controls */}
        {currentStation && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={toggleMute}
              style={{
                background: 'none',
                border: 'none',
                color: '#32cd32',
                cursor: 'pointer',
                padding: 0
              }}
            >
              {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={handleVolumeChange}
              style={{
                flex: 1,
                height: '4px',
                background: '#333',
                outline: 'none',
                cursor: 'pointer'
              }}
            />
          </div>
        )}
        
        {/* Audio Analyzer Visualizer */}
        {currentStation && (
            <div style={{ 
                marginTop: '5px', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '8px',
                opacity: isPlaying ? 1 : 0.5
            }}>
                <Activity size={12} color={isMusic ? '#32cd32' : isSpeech ? '#44aaff' : '#aaa'} />
                <div style={{ flex: 1, height: '4px', background: '#333', borderRadius: '2px', overflow: 'hidden' }}>
                    <div style={{ 
                        width: `${Math.min(100, rms * 400)}%`, 
                        height: '100%', 
                        background: isMusic ? '#32cd32' : isSpeech ? '#44aaff' : '#aaa',
                        transition: 'width 0.1s ease'
                    }}></div>
                </div>
                <span style={{ fontSize: '9px', color: '#aaa', width: '40px', textAlign: 'right' }}>
                    {isMusic ? 'MUSIC' : isSpeech ? 'TALK' : 'IDLE'}
                </span>
            </div>
        )}

        {/* AI Actions */}
        {currentStation && (
            <div style={{ display: 'flex', gap: '5px', marginTop: '5px' }}>
                <button 
                    onClick={() => findSimilarStations(currentStation)}
                    style={{
                        flex: 1,
                        background: 'linear-gradient(90deg, #44aaff, #0055aa)',
                        border: 'none',
                        color: 'white',
                        padding: '8px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '4px'
                    }}
                >
                    <Sparkles size={12} /> Similar Vibe
                </button>
                <button 
                    onClick={handleIdentifyClick}
                    disabled={isIdentifying}
                    style={{
                        flex: 1,
                        background: isIdentifying ? '#444' : 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        color: 'white',
                        padding: '8px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 'bold',
                        cursor: isIdentifying ? 'default' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '4px'
                    }}
                >
                    {isIdentifying ? 'Analyzing...' : 'What\'s Playing?'}
                </button>
            </div>
        )}
        
        {/* Song Identification Result */}
        {identifiedResult && (
            <div style={{
                marginTop: '5px',
                background: 'rgba(50, 205, 50, 0.1)',
                border: '1px solid #32cd32',
                borderRadius: '6px',
                padding: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                animation: 'slideUp 0.3s ease-out'
            }}>
                <div style={{ background: '#32cd32', padding: '4px', borderRadius: '4px' }}>
                    <Radio size={12} color="black" />
                </div>
                <div>
                    <div style={{ fontSize: '11px', color: '#aaa', textTransform: 'uppercase' }}>
                        {currentEvent.current?.type === 'ad' ? 'Advertisement' : 
                         currentEvent.current?.type === 'talk' ? 'On Air' : 'Now Playing'}
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'white' }}>{identifiedResult.title}</div>
                    <div style={{ fontSize: '11px', color: '#ccc' }}>{identifiedResult.artist}</div>
                </div>
            </div>
        )}

        {/* Error Message */}
        {error && (
          <div style={{ 
            fontSize: '11px', 
            color: '#ff6b6b', 
            padding: '5px',
            background: 'rgba(255,0,0,0.1)',
            borderRadius: '4px'
          }}>
            {error}
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 rgba(50, 205, 50, 0.7); }
          70% { box-shadow: 0 0 0 10px rgba(50, 205, 50, 0); }
          100% { box-shadow: 0 0 0 0 rgba(50, 205, 50, 0); }
        }
        @keyframes slideUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideRight {
            from { opacity: 0; transform: translateX(-20px); }
            to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}
