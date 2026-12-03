// frontend/src/components/MapView.jsx
import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, WMSTileLayer, GeoJSON } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

// All GeoServer requests use relative URLs, so the Vite proxy
// (dev) or a Vercel rewrite (production) forwards them to GeoServer.
const WMS_URL = '/geoserver/otavi/wms';
const WFS_URL =
  '/geoserver/otavi/ows?service=WFS&version=1.0.0&request=GetFeature' +
  '&typeName=otavi:maize_prices&outputFormat=application/json&srsName=EPSG:4326';

const CROPS = {
  maize:   { label: 'Maize',   layer: 'otavi:maize_prices',   field: 'maize_avg_', unit: 'N$/kg' },
  mahangu: { label: 'Mahangu', layer: 'otavi:mahangu_prices', field: 'mahangu_av', unit: 'N$/kg' },
  cattle:  { label: 'Cattle',  layer: 'otavi:cattle_prices',  field: 'cattle_avg', unit: 'N$/head' },
};

const BBOX = '11,-29,26,-16';
const NAMIBIA_CENTER = [-22.0, 17.5];

const fmt = (v) => (v === null || v === undefined ? 'N/A' : `N$${Number(v).toFixed(2)}`);

const MapView = () => {
  const [selectedCrop, setSelectedCrop] = useState('maize');
  const [regionData, setRegionData] = useState(null);
  const [error, setError] = useState(null);

  // Fetch region polygons + attributes from GeoServer via WFS
  useEffect(() => {
    fetch(WFS_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`WFS request failed: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setRegionData(data);
        setError(null);
      })
      .catch((err) => {
        console.error('WFS error:', err);
        setError(err.message);
      });
  }, []);

  // Each region: invisible outline, hover highlight, popup with all three prices
  const onEachFeature = (feature, layer) => {
    const p = feature.properties || {};
    layer.bindPopup(`
      <div style="min-width:180px;">
        <h3 style="margin:0 0 8px 0;">${p.name} Region</h3>
        <div><strong>Maize avg:</strong> ${fmt(p.maize_avg_)}</div>
        <div><strong>Mahangu avg:</strong> ${fmt(p.mahangu_av)}</div>
        <div><strong>Cattle avg:</strong> ${fmt(p.cattle_avg)}</div>
      </div>
    `);
    layer.on({
      mouseover: (e) => e.target.setStyle({ weight: 3, color: '#000' }),
      mouseout: (e) => e.target.setStyle({ weight: 1, color: '#333' }),
    });
  };

  const crop = CROPS[selectedCrop];

  const legendUrl =
    `${WMS_URL}?service=WMS&version=1.1.0&request=GetLegendGraphic` +
    `&format=image/png&layer=${crop.layer}`;

  const staticMapUrl =
    `${WMS_URL}?service=WMS&version=1.1.0&request=GetMap&layers=${crop.layer}` +
    `&bbox=${BBOX}&width=900&height=800&srs=EPSG:4326&format=image/png`;

  return (
    <div style={{ width: '100%' }}>
      {error && (
        <div style={{ background: '#f8d7da', color: '#721c24', padding: '10px', marginBottom: '8px', borderRadius: '4px' }}>
          Could not load region data from GeoServer ({error}). Make sure GeoServer is running.
        </div>
      )}

      {/* Crop selector */}
      <div style={{ marginBottom: '8px' }}>
        <label style={{ fontWeight: 'bold', marginRight: '8px' }}>Select crop:</label>
        <select
          value={selectedCrop}
          onChange={(e) => setSelectedCrop(e.target.value)}
          style={{ padding: '5px' }}
        >
          {Object.entries(CROPS).map(([key, c]) => (
            <option key={key} value={key}>{c.label}</option>
          ))}
        </select>
      </div>

      <div style={{ height: '600px', width: '100%' }}>
        <MapContainer
          center={NAMIBIA_CENTER}
          zoom={6}
          style={{ height: '100%', width: '100%' }}
        >
          {/* Base map */}
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />

          {/* WMS: styled choropleth drawn by GeoServer (SLD) */}
          <WMSTileLayer
            key={selectedCrop}
            url={WMS_URL}
            layers={crop.layer}
            format="image/png"
            transparent={true}
            opacity={0.8}
          />

          {/* WFS: invisible polygons on top for hover + popups */}
          {regionData && (
            <GeoJSON
              data={regionData}
              style={{ color: '#333', weight: 1, fillOpacity: 0 }}
              onEachFeature={onEachFeature}
            />
          )}
        </MapContainer>
      </div>

      {/* Legend, static map and data access info */}
      <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', marginTop: '12px' }}>
        <div>
          <strong>Legend: {crop.label} average price ({crop.unit})</strong>
          <div>
            <img src={legendUrl} alt={`${crop.label} legend`} />
          </div>
        </div>

        <div>
          <strong>Static map</strong>
          <div>
            <a href={staticMapUrl} target="_blank" rel="noreferrer">
              Download static {crop.label} map (PNG)
            </a>
          </div>
        </div>

        <div>
          <strong>Data access (OGC services)</strong>
          <ul style={{ margin: '4px 0', paddingLeft: '18px' }}>
            <li>
              <a href="/geoserver/otavi/wms?service=WMS&version=1.1.0&request=GetCapabilities" target="_blank" rel="noreferrer">
                WMS GetCapabilities
              </a>
            </li>
            <li>
              <a href="/geoserver/otavi/ows?service=WFS&version=1.0.0&request=GetCapabilities" target="_blank" rel="noreferrer">
                WFS GetCapabilities
              </a>
            </li>
            <li>Layers: otavi:maize_prices, otavi:mahangu_prices, otavi:cattle_prices</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default MapView;