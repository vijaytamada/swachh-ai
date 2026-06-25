import React, { useEffect, useRef, useState } from 'react';
import { Issue } from '../types';
import { MapPin, Info, Layers, RefreshCw } from 'lucide-react';

interface MapComponentProps {
  issues: Issue[];
  onSelectIssue?: (issue: Issue) => void;
  onSelectCoordinates?: (lat: number, lng: number, address: string) => void;
  interactiveMode?: boolean; // If true, citizens can click on map to set report coordinates
  selectedLat?: number;
  selectedLng?: number;
}

export default function MapComponent({
  issues,
  onSelectIssue,
  onSelectCoordinates,
  interactiveMode = false,
  selectedLat,
  selectedLng
}: MapComponentProps) {
  const [useGoogleMaps, setUseGoogleMaps] = useState<boolean>(false);
  const [mapsLoaded, setMapsLoaded] = useState<boolean>(false);
  const [heatmapEnabled, setHeatmapEnabled] = useState<boolean>(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const googleMapInstance = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const heatmapLayerRef = useRef<any>(null);

  const mapsApiKey = ((import.meta as any).env || {}).VITE_GOOGLE_MAPS_API_KEY || "";

  // Check if Google Maps should and can be loaded
  useEffect(() => {
    if (mapsApiKey && mapsApiKey !== "YOUR_GOOGLE_MAPS_API_KEY") {
      setUseGoogleMaps(true);
      loadGoogleMapsScript();
    } else {
      setUseGoogleMaps(false);
    }
  }, [mapsApiKey]);

  const loadGoogleMapsScript = () => {
    const existingScript = document.getElementById('google-maps-script');
    if (existingScript) {
      if ((window as any).google && (window as any).google.maps) {
        setMapsLoaded(true);
      }
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-maps-script';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${mapsApiKey}&libraries=visualization`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      setMapsLoaded(true);
    };
    script.onerror = () => {
      console.warn("Failed to load Google Maps script. Falling back to high-fidelity vector map.");
      setUseGoogleMaps(false);
    };
    document.head.appendChild(script);
  };

  // Initialize and update Real Google Maps
  useEffect(() => {
    if (!useGoogleMaps || !mapsLoaded || !mapRef.current) return;

    // Center of Indiranagar
    const center = { lat: 12.9716, lng: 77.6412 };
    
    // Initialize map
    if (!googleMapInstance.current) {
      googleMapInstance.current = new (window as any).google.maps.Map(mapRef.current, {
        center: center,
        zoom: 14,
        styles: [
          {
            "featureType": "all",
            "elementType": "geometry.fill",
            "stylers": [{ "weight": "2.00" }]
          },
          {
            "featureType": "landscape.man_made",
            "elementType": "geometry.fill",
            "stylers": [{ "color": "#f1f8e9" }] // Tinted green landscape
          },
          {
            "featureType": "poi.park",
            "elementType": "geometry.fill",
            "stylers": [{ "color": "#d0e7b4" }]
          }
        ]
      });

      // Handle interactive coordinate selection
      if (interactiveMode && onSelectCoordinates) {
        googleMapInstance.current.addListener('click', (mapsMouseEvent: any) => {
          const latLng = mapsMouseEvent.latLng;
          const lat = latLng.lat();
          const lng = latLng.lng();
          
          // Reverse geocoding placeholder
          const mockAddresses = [
            "HAL 2nd Stage, Indiranagar, Bengaluru, 560038",
            "Defence Colony, 6th Main Rd, Indiranagar, Bengaluru, 560038",
            "100 Feet Road, Indiranagar, Bengaluru, 560008",
            "Double Road, Indiranagar, Bengaluru, 560008"
          ];
          const randomAddress = mockAddresses[Math.floor(Math.random() * mockAddresses.length)];
          onSelectCoordinates(lat, lng, `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)} - ${randomAddress}`);
        });
      }
    }

    // Update markers
    // Clear old markers
    markersRef.current.forEach(m => m.setMap(null));
    markersRef.current = [];

    const bounds = new (window as any).google.maps.LatLngBounds();
    let hasValidPoints = false;

    // Add selected reporting pin if present
    if (selectedLat && selectedLng) {
      const reportMarker = new (window as any).google.maps.Marker({
        position: { lat: selectedLat, lng: selectedLng },
        map: googleMapInstance.current,
        title: "Selected Issue Location",
        icon: {
          path: (window as any).google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
          scale: 6,
          fillColor: '#2E7D32',
          fillOpacity: 1.0,
          strokeWeight: 1,
          strokeColor: '#ffffff'
        }
      });
      markersRef.current.push(reportMarker);
      bounds.extend({ lat: selectedLat, lng: selectedLng });
      hasValidPoints = true;
    }

    // Add issue pins
    issues.forEach(issue => {
      if (!issue.location || isNaN(issue.location.lat) || isNaN(issue.location.lng)) return;

      const latLng = { lat: issue.location.lat, lng: issue.location.lng };
      bounds.extend(latLng);
      hasValidPoints = true;

      let pinColor = '#FDD835'; // Low: Yellow
      if (issue.status === 'resolved') pinColor = '#43A047'; // Resolved: Green
      else if (issue.priorityTier === 'CRITICAL') pinColor = '#B71C1C'; // Critical: Red
      else if (issue.priorityTier === 'HIGH') pinColor = '#E53935'; // High: Red
      else if (issue.priorityTier === 'MEDIUM') pinColor = '#FB8C00'; // Medium: Orange

      const marker = new (window as any).google.maps.Marker({
        position: latLng,
        map: googleMapInstance.current,
        title: issue.title,
        icon: {
          path: (window as any).google.maps.SymbolPath.CIRCLE,
          scale: issue.priorityTier === 'CRITICAL' ? 10 : 8,
          fillColor: pinColor,
          fillOpacity: 0.9,
          strokeWeight: 2,
          strokeColor: '#ffffff'
        }
      });

      // Info Window popup on click
      const infoWindow = new (window as any).google.maps.InfoWindow({
        content: `
          <div style="font-family: sans-serif; padding: 4px; max-width: 200px;">
            <h4 style="margin: 0 0 4px; font-weight: 600; font-size: 14px; color: #1f2937;">${issue.title}</h4>
            <p style="margin: 0 0 6px; font-size: 11px; color: #4b5563;">${issue.location.address || 'No address'}</p>
            <div style="display: flex; gap: 4px; align-items: center; margin-bottom: 6px;">
              <span style="font-size: 10px; font-weight: bold; background: ${pinColor}; color: white; padding: 2px 6px; border-radius: 4px; text-transform: uppercase;">
                ${issue.priorityTier}
              </span>
              <span style="font-size: 10px; background: #f3f4f6; color: #4b5563; padding: 2px 6px; border-radius: 4px;">
                ${issue.status}
              </span>
            </div>
            <button id="info-btn-${issue.id}" style="background: #2E7D32; color: white; border: none; padding: 4px 8px; width: 100%; border-radius: 4px; font-size: 11px; cursor: pointer; font-weight: 500;">
              View Details
            </button>
          </div>
        `
      });

      marker.addListener('click', () => {
        infoWindow.open(googleMapInstance.current, marker);
        // Bind the view details button in popup
        setTimeout(() => {
          const btn = document.getElementById(`info-btn-${issue.id}`);
          if (btn && onSelectIssue) {
            btn.onclick = () => {
              onSelectIssue(issue);
              infoWindow.close();
            };
          }
        }, 150);
      });

      markersRef.current.push(marker);
    });

    // Setup Heatmap Layer
    if (heatmapLayerRef.current) {
      heatmapLayerRef.current.setMap(null);
    }

    if (heatmapEnabled) {
      const heatmapPoints = issues.map(issue => {
        return {
          location: new (window as any).google.maps.LatLng(issue.location.lat, issue.location.lng),
          weight: issue.priorityTier === 'CRITICAL' ? 5 : issue.priorityTier === 'HIGH' ? 3 : 1
        };
      });

      heatmapLayerRef.current = new (window as any).google.maps.visualization.HeatmapLayer({
        data: heatmapPoints,
        map: googleMapInstance.current,
        radius: 30
      });
    }

    if (hasValidPoints) {
      googleMapInstance.current.fitBounds(bounds);
      // Don't zoom in too much if there is only 1 point
      const listener = googleMapInstance.current.addListener('idle', () => {
        if (googleMapInstance.current.getZoom() > 16) {
          googleMapInstance.current.setZoom(16);
        }
        (window as any).google.maps.event.removeListener(listener);
      });
    }

  }, [useGoogleMaps, mapsLoaded, issues, heatmapEnabled, selectedLat, selectedLng, interactiveMode]);

  // Handle heatmap toggle click
  const toggleHeatmap = () => {
    setHeatmapEnabled(!heatmapEnabled);
  };

  // Coordinates of Indiranagar for the fallback SVG map
  // Lat: 12.9680 to 12.9800, Lng: 77.6300 to 77.6500
  const transformCoordsToSvg = (lat: number, lng: number) => {
    // Width is 800, Height is 500
    const minLat = 12.9650;
    const maxLat = 12.9820;
    const minLng = 77.6250;
    const maxLng = 77.6550;

    const x = ((lng - minLng) / (maxLng - minLng)) * 800;
    // Svg Y coordinate starts at top, so subtract from height
    const y = 500 - (((lat - minLat) / (maxLat - minLat)) * 500);

    return { x, y };
  };

  const handleSvgMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!interactiveMode || !onSelectCoordinates) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Scale click back to lat/lng
    const svgWidth = rect.width;
    const svgHeight = rect.height;
    
    const minLat = 12.9650;
    const maxLat = 12.9820;
    const minLng = 77.6250;
    const maxLng = 77.6550;

    const percentX = clickX / svgWidth;
    const percentY = 1 - (clickY / svgHeight);

    const targetLng = minLng + percentX * (maxLng - minLng);
    const targetLat = minLat + percentY * (maxLat - minLat);

    const mockAddresses = [
      "100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru, 560038",
      "Defence Colony, 4th Cross Rd, Indiranagar, Bengaluru, 560038",
      "Double Road, Indiranagar, Bengaluru, 560008",
      "HAL 3rd Stage, Jeevan Bima Nagar Main Rd, Bengaluru, 560075"
    ];
    const randomAddress = mockAddresses[Math.floor(Math.random() * mockAddresses.length)];

    onSelectCoordinates(targetLat, targetLng, randomAddress);
  };

  // Fallback vector-based interactive map of Indiranagar, Bengaluru
  return (
    <div className="relative w-full h-[450px] bg-[#E8F5E9] border-2 border-green-200 rounded-2xl overflow-hidden shadow-sm">
      {useGoogleMaps ? (
        // Real Google Map
        <div ref={mapRef} className="w-full h-full" id="google-map-canvas" />
      ) : (
        // Custom interactive high-fidelity Vector Map (Fallback)
        <div className="w-full h-full relative select-none">
          {/* Svg Canvas of Bengaluru Indiranagar Area */}
          <svg 
            viewBox="0 0 800 500" 
            className="w-full h-full object-cover cursor-crosshair"
            onClick={handleSvgMapClick}
          >
            {/* Background land */}
            <rect width="800" height="500" fill="#F1F8E9" />
            
            {/* Indiranagar Club Park & Defense Colony Playgrounds */}
            <rect x="150" y="250" width="180" height="120" rx="10" fill="#D0E7B4" opacity="0.8" />
            <circle cx="580" cy="180" r="45" fill="#D0E7B4" opacity="0.8" />
            <circle cx="280" cy="100" r="30" fill="#D0E7B4" opacity="0.8" />
            <text x="160" y="280" className="font-sans text-xs font-semibold fill-emerald-800 tracking-wider">Defence Colony Park</text>
            <text x="545" y="185" className="font-sans text-[10px] font-semibold fill-emerald-800">ESI Park</text>

            {/* Grid Lines/Road Network (Bengaluru Layout style) */}
            {/* 100 Feet Road */}
            <line x1="380" y1="0" x2="380" y2="500" stroke="#FFFFFF" strokeWidth="20" />
            <line x1="380" y1="0" x2="380" y2="500" stroke="#e2e8f0" strokeWidth="2" strokeDasharray="5,5" />
            <text x="390" y="120" transform="rotate(90, 390, 120)" className="font-sans text-[10px] font-bold fill-slate-500 tracking-wider">100 FEET ROAD</text>

            {/* 12th Main Road */}
            <line x1="220" y1="0" x2="220" y2="500" stroke="#FFFFFF" strokeWidth="12" />
            <text x="230" y="80" transform="rotate(90, 230, 80)" className="font-sans text-[9px] font-semibold fill-slate-400">12TH MAIN ROAD</text>

            {/* CMH Road */}
            <line x1="0" y1="150" x2="800" y2="150" stroke="#FFFFFF" strokeWidth="16" />
            <text x="40" y="142" className="font-sans text-[10px] font-bold fill-slate-500 tracking-wider">CMH ROAD (METRO CORRIDOR)</text>

            {/* Double Road */}
            <line x1="0" y1="360" x2="800" y2="360" stroke="#FFFFFF" strokeWidth="12" />
            <text x="600" y="352" className="font-sans text-[9px] font-semibold fill-slate-400">DOUBLE ROAD</text>

            {/* Cross Roads */}
            <line x1="0" y1="60" x2="800" y2="80" stroke="#FFFFFF" strokeWidth="8" opacity="0.7" />
            <line x1="0" y1="230" x2="800" y2="210" stroke="#FFFFFF" strokeWidth="8" opacity="0.7" />
            <line x1="0" y1="440" x2="800" y2="430" stroke="#FFFFFF" strokeWidth="8" opacity="0.7" />

            {/* Landmark Buildings */}
            <rect x="340" y="130" width="80" height="40" rx="4" fill="#0284c7" />
            <text x="350" y="154" className="font-sans text-[9px] font-bold fill-white">METRO STN</text>

            {/* Heatmap overlay (simulated) */}
            {heatmapEnabled && (
              <>
                <circle cx="380" cy="220" r="100" fill="#b71c1c" opacity="0.15" className="animate-pulse" />
                <circle cx="380" cy="220" r="60" fill="#e53935" opacity="0.2" />
                <circle cx="380" cy="220" r="30" fill="#b71c1c" opacity="0.3" />

                <circle cx="200" cy="300" r="70" fill="#e53935" opacity="0.15" />
                <circle cx="200" cy="300" r="30" fill="#fb8c00" opacity="0.25" />
              </>
            )}

            {/* Highlight Selected Pin inside Interactive Mode */}
            {selectedLat && selectedLng && (() => {
              const { x, y } = transformCoordsToSvg(selectedLat, selectedLng);
              return (
                <g key="selected-marker" className="cursor-pointer">
                  <circle cx={x} cy={y} r="18" fill="#2E7D32" opacity="0.3" className="animate-ping" />
                  <path 
                    d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" 
                    fill="#1b5e20" 
                    transform={`translate(${x - 12}, ${y - 22}) scale(1)`} 
                  />
                  <rect x={x - 45} y={y - 45} width="90" height="18" rx="3" fill="#1b5e20" />
                  <text x={x} y={y - 33} className="font-sans text-[9px] font-semibold fill-white text-center" textAnchor="middle">Selected Location</text>
                </g>
              );
            })()}

            {/* Issue markers */}
            {issues.map((issue) => {
              if (!issue.location) return null;
              const { x, y } = transformCoordsToSvg(issue.location.lat, issue.location.lng);
              
              let color = '#FDD835'; // Low: Yellow
              if (issue.status === 'resolved') color = '#43A047'; // Resolved: Green
              else if (issue.priorityTier === 'CRITICAL') color = '#B71C1C';
              else if (issue.priorityTier === 'HIGH') color = '#E53935';
              else if (issue.priorityTier === 'MEDIUM') color = '#FB8C00';

              const isCritical = issue.priorityTier === 'CRITICAL' && issue.status !== 'resolved';

              return (
                <g 
                  key={issue.id} 
                  className="cursor-pointer group"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onSelectIssue) onSelectIssue(issue);
                  }}
                >
                  {isCritical && (
                    <circle cx={x} cy={y} r="16" fill="#B71C1C" opacity="0.4" className="animate-ping" />
                  )}
                  
                  {/* Pin Body */}
                  <circle cx={x} cy={y} r="8" fill={color} stroke="#FFFFFF" strokeWidth="1.5" className="transition-all group-hover:scale-125" />
                  
                  {/* Mini pulse inside */}
                  <circle cx={x} cy={y} r="3" fill="#FFFFFF" />

                  {/* Tooltip on Hover */}
                  <g className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    <rect x={x - 60} y={y - 48} width="120" height="35" rx="4" fill="#1f2937" opacity="0.95" />
                    <text x={x} y={y - 36} className="font-sans text-[9px] font-bold fill-white" textAnchor="middle">{issue.title.slice(0, 18)}...</text>
                    <text x={x} y={y - 24} className="font-sans text-[8px] fill-amber-300" textAnchor="middle">{issue.priorityTier} · {issue.status}</text>
                  </g>
                </g>
              );
            })}
          </svg>

          {/* Interactive Mode overlays */}
          {interactiveMode && (
            <div className="absolute top-3 left-3 bg-white/95 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm border border-green-100 flex items-center gap-1.5 text-green-800">
              <MapPin className="w-3.5 h-3.5 text-green-600 animate-bounce" />
              <span>Click on the map to mark the civic issue location</span>
            </div>
          )}

          {/* Fallback Warning Flag */}
          <div className="absolute bottom-3 right-3 bg-white/90 px-2.5 py-1 rounded-md text-[10px] text-gray-500 font-mono shadow-sm flex items-center gap-1">
            <Info className="w-3 h-3 text-emerald-600" />
            <span>SwachhAI Live Engine Fallback Mode</span>
          </div>
        </div>
      )}

      {/* Layer Controls */}
      <div className="absolute top-3 right-3 flex flex-col gap-2">
        <button 
          onClick={toggleHeatmap}
          className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm border transition-all ${
            heatmapEnabled 
              ? 'bg-red-600 text-white border-red-500' 
              : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{heatmapEnabled ? "Disable Heatmap" : "Enable Heatmap"}</span>
        </button>
      </div>

      {/* Status Legend */}
      <div className="absolute bottom-3 left-3 bg-white/95 px-3 py-2 rounded-xl text-[10px] font-semibold text-gray-700 shadow-md border border-gray-100 flex flex-wrap gap-x-3 gap-y-1 max-w-[90%]">
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#B71C1C] inline-block animate-pulse"></span>
          <span>Critical</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#E53935] inline-block"></span>
          <span>High</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FB8C00] inline-block"></span>
          <span>Medium</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FDD835] inline-block"></span>
          <span>Low</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#43A047] inline-block"></span>
          <span>Resolved</span>
        </div>
      </div>
    </div>
  );
}
