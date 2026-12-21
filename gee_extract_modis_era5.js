// Google Earth Engine: контрольная выгрузка MODIS MOD13Q1 v061 и ERA5-Land
var regions = ee.FeatureCollection('FAO/GAUL/2015/level1')
  .filter(ee.Filter.eq('ADM0_NAME', 'Kyrgyzstan'));

var modis = ee.ImageCollection('MODIS/061/MOD13Q1')
  .filterDate('2011-01-01', '2024-12-31')
  .select(['NDVI', 'EVI']);

var era5 = ee.ImageCollection('ECMWF/ERA5_LAND/MONTHLY_AGGR')
  .filterDate('2011-01-01', '2024-12-31')
  .select(['temperature_2m', 'total_precipitation_sum']);

var years = ee.List.sequence(2011, 2024);
var fc = years.map(function(y) {
  y = ee.Number(y);
  var start = ee.Date.fromYMD(y, 4, 1);
  var end = ee.Date.fromYMD(y, 6, 30);

  var ndviMean = modis.filterDate(start, end).select('NDVI').mean().multiply(0.0001);
  var eviMean  = modis.filterDate(start, end).select('EVI').mean().multiply(0.0001);
  var tempC    = era5.filterDate(start, end).select('temperature_2m').mean().subtract(273.15);
  var precipMm = era5.filterDate(start, end).select('total_precipitation_sum').sum().multiply(1000);

  var stack = ndviMean.addBands(eviMean).addBands(tempC).addBands(precipMm);
  return stack.reduceRegions({
    collection: regions,
    reducer: ee.Reducer.mean(),
    scale: 1000
  }).map(function(f) {
    return f.set('year', y);
  });
});

Export.table.toDrive({
  collection: ee.FeatureCollection(fc).flatten(),
  description: 'KG_MODIS_ERA5_audit_2011_2024',
  fileFormat: 'CSV'
});
