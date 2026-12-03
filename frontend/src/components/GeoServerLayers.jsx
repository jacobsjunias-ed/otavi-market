import { WMSTileLayer, LayersControl, GeoJSON } from 'react-leaflet';
import { useEffect, useState } from 'react';

const WMS_URL = '/geoserver/otavi/wms';
const WFS_URL =
  '/geoserver/otavi/ows?service=WFS&version=1.0.0&request=GetFeature' +
  '&typeName=otavi:maize_prices&outputFormat=application/json&srsName=EPSG:4326';

function RegionsWFS() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch(WFS_URL)
      .then((r) => r.json())
      .then(setData)
      .catch((err) => console.error('WFS failed:', err));
  }, []);

  if (!data) return null;

  return (
    <GeoJSON
      data={data}
      style={{ color: '#333', weight: 1, fillOpacity: 0 }}
      onEachFeature={(feature, layer) => {
        const p = feature.properties;
        layer.bindPopup(
          `<b>${p.name}</b><br/>
           Maize: N$${p.maize_avg_?.toFixed(2)}<br/>
           Mahangu: N$${p.mahangu_av?.toFixed(2)}<br/>
           Cattle: N$${p.cattle_avg?.toFixed(2)}`
        );
      }}
    />
  );
}

export default function GeoServerLayers() {
  return (
    <>
      <LayersControl position="topright">
        <LayersControl.Overlay checked name="Maize prices (WMS)">
          <WMSTileLayer url={WMS_URL} layers="otavi:maize_prices"
            format="image/png" transparent opacity={0.8} />
        </LayersControl.Overlay>
        <LayersControl.Overlay name="Mahangu prices (WMS)">
          <WMSTileLayer url={WMS_URL} layers="otavi:mahangu_prices"
            format="image/png" transparent opacity={0.8} />
        </LayersControl.Overlay>
        <LayersControl.Overlay name="Cattle prices (WMS)">
          <WMSTileLayer url={WMS_URL} layers="otavi:cattle_prices"
            format="image/png" transparent opacity={0.8} />
        </LayersControl.Overlay>
      </LayersControl>
      <RegionsWFS />
    </>
  );
}