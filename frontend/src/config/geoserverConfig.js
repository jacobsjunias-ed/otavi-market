export const GEOSERVER_CONFIG = {
    baseUrl: 'http://localhost:8080/geoserver',
    workspace: 'otavi',
    wmsLayers: {
      maize: {
        name: 'otavi:maize_prices',
        title: 'Maize Prices',
        style: 'maize_price_choropleth'
      },
      mahangu: {
        name: 'otavi:mahangu_prices', 
        title: 'Mahangu Prices',
        style: 'mahangu_price_choropleth'
      },
      cattle: {
        name: 'otavi:cattle_prices',
        title: 'Cattle Prices', 
        style: 'cattle_price_choropleth'
      }
    },
    wfs: {
      typeName: 'otavi:namibia_regions_prices',
      outputFormat: 'application/json'
    },
    defaultView: {
      center: [-19.0, 18.0],
      zoom: 6
    }
  };