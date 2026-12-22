'use strict';
// Координаты ориентиров в Центральном районе Санкт-Петербурга.
const A = {name:'Русский музей', lat:59.9388, lon:30.3303};
const B = {name:'Александринский театр', lat:59.9345, lon:30.3377};
const map = L.map('map',{preferCanvas:true,minZoom:16,maxZoom:19,maxBounds:[[59.9328,30.322],[59.9442,30.3446]]}).setView([59.9376,30.334],16);
map.attributionControl.addAttribution('<a href="https://osm.org/copyright">© OpenStreetMap</a> · OpenFreeMap / OpenMapTiles');
// Локальная векторная подложка из приложенного data.js.
if (typeof city !== 'undefined') {
  const colors={landcover:'#b2d49b',water:'#75bff4',building:'#d8d1c0',transportation:'#ffffff'};
  for (const [name,color] of Object.entries(colors)) {
    if (!city[name]) continue;
    L.geoJSON(city[name],{interactive:false,style:{color,weight:name==='transportation'?4:.6,fillOpacity:1}}).addTo(map);
  }
}
const orange='#e64017';
function dot(pos,color,size=8){return L.circleMarker(pos,{color:'white',weight:2,radius:size,fillColor:color,fillOpacity:1});}
const museumMarker=dot([A.lat,A.lon],orange).addTo(map).bindTooltip('А  /  Русский музей',{permanent:true,direction:'top',className:'label',offset:[0,-8]});
const theatreMarker=dot([B.lat,B.lon],orange).addTo(map).bindTooltip('Б  /  Александринский театр',{permanent:true,direction:'top',className:'label',offset:[0,-8]});
function street(pos,name,angle){
  const icon=L.divIcon({className:'street',iconSize:[172,16],html:'<div style="transform:rotate('+angle+'deg)">'+name+'</div>'});
  L.marker(pos,{icon,interactive:false}).addTo(map);
}
street([59.9359,30.3328],'НЕВСКИЙ ПРОСПЕКТ',14);
street([59.9404,30.3331],'МИХАЙЛОВСКИЙ САД',11);
const $=id=>document.getElementById(id); const set=(id,txt)=>$(id).textContent=txt;
let selected={lat:A.lat,lon:A.lon}, cafes=[], cafeLayer=L.layerGroup().addTo(map), densityLayer=null, showingHeat=false, radiusLayer=null, routeLayer=null, carMarker=null, carTimer=null, routeCoords=[], routeDistanceKm=0, weatherRows=[], chart=null, outageMinutes=0, outageLayer=L.layerGroup().addTo(map), outageCells=[], outageCenter=null, offCells=new Set();
const rad=x=>x*Math.PI/180;
function distance(p,q){const dLat=rad(q.lat-p.lat),dLon=rad(q.lon-p.lon),a=Math.sin(dLat/2)**2+Math.cos(rad(p.lat))*Math.cos(rad(q.lat))*Math.sin(dLon/2)**2;return 6371000*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));}
function advice(m){return m<=500?'пешком':'транспорт';}
function nearby(list,center,radius){return list.filter(point=>distance(point,center)<=radius).length;}
function fare(meters){if(!Number.isFinite(meters)||meters<0)throw new RangeError('Расстояние должно быть неотрицательным числом');return 100+30*Math.ceil(meters/1000);}
function cold(values){return values.filter(value=>Number.isFinite(value)&&value<0).length;}
const selectedMarker=dot([A.lat,A.lon],'#2939b6',7).addTo(map);
function selectPoint(lat,lon){selected={lat,lon};selectedMarker.setLatLng([lat,lon]);const meters=Math.round(distance(selected,A));set('selectedInfo',`Выбраны координаты: ${lat.toFixed(5)}, ${lon.toFixed(5)} · до музея ${meters} м · ${advice(meters)}`);}
map.on('click',e=>selectPoint(e.latlng.lat,e.latlng.lng));
$('destination').addEventListener('change',()=>{const value=$('destination').value;const p=value==='theatre'?B:A;selectPoint(p.lat,p.lon);map.panTo([p.lat,p.lon]);});
$('distanceBtn').onclick=()=>{const meters=Math.round(distance(selected,A));set('selectedInfo',`Расстояние по прямой до Русского музея: ${meters} м · ${advice(meters)}.`);};
$('nearbyBtn').onclick=()=>{const p=$('destination').value==='museum'?A:B;set('nearbyInfo',`Ориентир: ${p.name}. Рядом можно изучить Михайловский сад, Невский проспект и историческую застройку Центрального района.`);};
const wiki='https://ru.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=59.9345%7C30.3377&gsradius=700&gslimit=15&format=json&origin=*';
const sights=L.layerGroup().addTo(map);
$('wikiBtn').onclick=async()=>{
  if(sights.getLayers().length){sights.clearLayers();set('nearbyInfo','');return;}
  $('wikiBtn').disabled=true;
  try{
    const data=await getJSON(wiki);
    if(data.error)throw Error(data.error.info);
    for(const item of data.query.geosearch){
      const link=document.createElement('a');
      link.href='https://ru.wikipedia.org/?curid='+item.pageid;
      link.target='_blank';link.textContent=item.title;
      dot([item.lat,item.lon],'#087860',6).bindPopup(link).addTo(sights);
    }
    set('nearbyInfo','Мест: '+sights.getLayers().length);
  }catch(e){set('nearbyInfo',e.message);}
  finally{$('wikiBtn').disabled=false;}
};
async function getJSON(url){const response=await fetch(url);if(!response.ok)throw Error('HTTP '+response.status);return response.json();}
const cafeQuery='[out:json];node[amenity=cafe][name](59.933,30.323,59.943,30.344);out body;';
const cafeEndpoints=[
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter?data=',
  'https://overpass-api.de/api/interpreter?data='
];
async function loadCafes(){
  set('cafeInfo','Запрашиваем именованные кафе у OpenStreetMap…');$('cafesBtn').disabled=true;
  let data;
  try{
    try{data=await getJSON(cafeEndpoints[0]+encodeURIComponent(cafeQuery));}
    catch(primaryError){console.warn('Основной Overpass недоступен, пробуем резервный endpoint.',primaryError);set('cafeInfo','Первый Overpass недоступен, пробуем резервный…');data=await getJSON(cafeEndpoints[1]+encodeURIComponent(cafeQuery));}
    cafes=data.elements.map(el=>({id:el.id,type:el.type,name:el.tags.name,lat:el.lat,lon:el.lon,tags:el.tags})).filter(c=>Number.isFinite(c.lat)&&Number.isFinite(c.lon)&&c.name);
    renderCafes();
    set('cafeInfo',`Найдено кафе: ${cafes.length}. В радиусе 300 м от музея: ${nearby(cafes,A,300)}.`);
  }catch(error){cafes=[];renderCafes();set('cafeInfo',`Не удалось загрузить кафе из Overpass: ${error.message}. Повторите запрос позже.`);console.error(error);}
  finally{$('cafesBtn').disabled=false;}
}
function renderCafes(){
  cafeLayer.clearLayers();
  cafes.forEach(c=>dot([c.lat,c.lon],'#2939b6',5).bindPopup(document.createTextNode(c.name)).addTo(cafeLayer));
  if(densityLayer){map.removeLayer(densityLayer);densityLayer=null;}
  densityLayer=L.heatLayer(cafes.map(c=>[c.lat,c.lon,0.7]),{radius:30,blur:20,maxZoom:16});
  if(showingHeat){map.removeLayer(cafeLayer);densityLayer.addTo(map);}else cafeLayer.addTo(map);
  renderOutage();
}
$('cafesBtn').onclick=loadCafes;
$('radiusBtn').onclick=()=>{if(!cafes.length){set('cafeInfo','Сначала нажмите «Найти кафе».');return;}if(radiusLayer)map.removeLayer(radiusLayer);radiusLayer=L.circle([A.lat,A.lon],{radius:300,color:'#c64c2e',fillOpacity:.07}).addTo(map);set('cafeInfo',`Кафе в радиусе 300 м: ${nearby(cafes,A,300)}.`);};
$('densityBtn').onclick=()=>{if(!cafes.length){set('cafeInfo','Сначала нажмите «Найти кафе».');return;}showingHeat=!showingHeat;if(showingHeat){map.removeLayer(cafeLayer);densityLayer.addTo(map);set('cafeInfo','Тепловой слой включён. Нажмите ещё раз, чтобы вернуть точки.');}else{map.removeLayer(densityLayer);cafeLayer.addTo(map);set('cafeInfo','Показаны кафе точками.');}};
$('geoBtn').onclick=()=>{if(!cafes.length){set('cafeInfo','Сначала найдите кафе.');return;}const fc={type:'FeatureCollection',features:cafes.map(c=>({type:'Feature',geometry:{type:'Point',coordinates:[c.lon,c.lat]},properties:{id:c.id,name:c.name,...c.tags}}))};download('cafes.geojson',JSON.stringify(fc,null,2),'application/geo+json');};
function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('routeBtn').onclick=buildRoute;
async function buildRoute(){$('routeBtn').disabled=true;set('routeInfo','Строим автомобильный маршрут через OSRM…');try{const url=`https://router.project-osrm.org/route/v1/driving/${A.lon},${A.lat};${B.lon},${B.lat}?overview=full&geometries=geojson`;const d=await getJSON(url);if(!d.routes?.length)throw Error('Маршрут не найден');const rt=d.routes[0];routeDistanceKm=rt.distance/1000;routeCoords=rt.geometry.coordinates.map(c=>[c[1],c[0]]);if(carTimer){clearInterval(carTimer);carTimer=null;}if(routeLayer)map.removeLayer(routeLayer);routeLayer=L.polyline(routeCoords,{color:'#c94c2e',weight:4}).addTo(map);map.fitBounds(routeLayer.getBounds(),{padding:[35,35]});set('routeInfo',`${Math.round(rt.distance)} м · ${Math.ceil(rt.duration/60)} мин по данным OSRM.`);}catch(e){set('routeInfo',`Не удалось получить маршрут OSRM: ${e.message}. Повторите запрос.`);console.error(e);}finally{$('routeBtn').disabled=false;}}
$('startCarBtn').onclick=()=>{if(!routeCoords.length){set('routeInfo','Сначала постройте маршрут.');return;}if(carTimer)clearInterval(carTimer);if(carMarker)map.removeLayer(carMarker);carMarker=L.circleMarker(routeCoords[0],{radius:7,color:'#fff',weight:2,fillColor:'#172c3c',fillOpacity:1}).addTo(map);let i=0;carTimer=setInterval(()=>{i+=Math.max(1,Math.floor(routeCoords.length/90));if(i>=routeCoords.length){carMarker.setLatLng(routeCoords[routeCoords.length-1]);clearInterval(carTimer);carTimer=null;return;}carMarker.setLatLng(routeCoords[i]);},100);};
$('priceBtn').onclick=()=>{if(!routeDistanceKm){set('routeInfo','Сначала постройте маршрут.');return;}set('routeInfo',`Стоимость поездки: ${fare(Math.round(routeDistanceKm*1000))} ₽ (100 ₽ посадка + 30 ₽ за каждый начатый километр).`);};
$('weatherBtn').onclick=loadWeather;
async function loadWeather(){$('weatherBtn').disabled=true;set('weatherInfo','Загружаем почасовой прогноз Open-Meteo…');try{const url=`https://api.open-meteo.com/v1/forecast?latitude=${B.lat}&longitude=${B.lon}&hourly=temperature_2m&forecast_days=1&timezone=Europe%2FMoscow`;const d=await getJSON(url);if(!Array.isArray(d.hourly?.time)||!Array.isArray(d.hourly?.temperature_2m))throw Error('В ответе Open-Meteo нет почасового прогноза');weatherRows=d.hourly.time.map((t,i)=>({time:t.slice(11,16),date:t.slice(0,10),temp:d.hourly.temperature_2m[i]}));drawChart();const noon=weatherRows.find(row=>row.time==='12:00');set('weatherInfo',noon?`${noon.date} · 12:00 · ${noon.temp} °C · Open-Meteo`:'Прогноз получен, но 12:00 отсутствует в ответе.');set('belowInfo','Прогноз загружен. Нажмите «Часы ниже порога».');}catch(e){weatherRows=[];if(chart){chart.destroy();chart=null;}set('weatherInfo',`Не удалось получить прогноз: ${e.message}. Повторите запрос.`);set('belowInfo','');console.error(e);}finally{$('weatherBtn').disabled=false;}}
function drawChart(){const ctx=$('weatherChart').getContext('2d');if(chart)chart.destroy();chart=new Chart(ctx,{type:'line',data:{labels:weatherRows.map(x=>x.time),datasets:[{label:'Температура, °C',data:weatherRows.map(x=>x.temp),borderColor:'#c94c2e',backgroundColor:'rgba(201,76,46,.12)',fill:true,tension:.3,pointRadius:2}]},options:{responsive:true,plugins:{legend:{display:false}},scales:{y:{title:{display:true,text:'°C'}}}}});}
function updateBelow(){const n=cold(weatherRows.map(x=>x.temp));set('belowInfo',`Часов ниже нуля: ${n} из ${weatherRows.length}.`);}
$('belowBtn').onclick=()=>weatherRows.length?updateBelow():set('belowInfo','Сначала нажмите «Прогноз».');
function renderOutage(){
  outageLayer.clearLayers();
  outageCells.forEach(cell=>{
    const isOff=offCells.has(cell);
    L.polygon(h3.cellToBoundary(cell),{color:'#172529',weight:1,fillOpacity:.55,fillColor:isOff?orange:'#9ddca2',interactive:false}).addTo(outageLayer);
  });
  museumMarker.bringToFront();theatreMarker.bringToFront();selectedMarker.bringToFront();
  const affected=cafes.filter(c=>offCells.has(h3.latLngToCell(c.lat,c.lon,10))).length;
  set('outageInfo',`Учебное время аварии: ${outageMinutes} мин · участков без света: ${offCells.size} из ${outageCells.length} · кафе в зоне отключения: ${affected}${cafes.length?'':' · сначала загрузите кафе'}.`);
}
function makeCells(){
  if(typeof h3==='undefined'){set('outageInfo','Библиотека H3 не загрузилась.');return;}
  outageCenter=h3.latLngToCell(B.lat,B.lon,10);
  outageCells=h3.gridDisk(outageCenter,2);
  offCells=new Set([outageCenter]);
  renderOutage();
}
$('resetOutageBtn').onclick=()=>{outageMinutes=0;makeCells();map.setView([B.lat,B.lon],16);};
$('advanceBtn').onclick=()=>{
  if(!outageCenter){makeCells();if(!outageCenter)return;}
  const next=new Set(offCells);
  for(const cell of outageCells){
    if(h3.gridDisk(cell,1).some(neighbor=>offCells.has(neighbor)))next.add(cell);
  }
  offCells=next;
  outageMinutes+=5;
  renderOutage();
};
makeCells();
museumMarker.bringToFront();
theatreMarker.bringToFront();
