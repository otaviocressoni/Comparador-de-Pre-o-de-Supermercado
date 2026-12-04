// Página do mapa (OpenStreetMap + Leaflet, grátis) mostrada dentro do app.
// A pessoa toca no mapa ou arrasta o alfinete; a página avisa o app com {lat, lng}.
import type { Loja } from '../dados/tipos.ts';
import type { Ponto } from './local.ts';

import { LEAFLET_CSS, LEAFLET_JS } from './leaflet-embutido.ts';

export function htmlMapa(centro: Ponto, raioKm: number, lojas: Pick<Loja, 'nome' | 'lat' | 'lng'>[]): string {
  const dados = JSON.stringify({ centro, raio: raioKm * 1000, lojas: lojas.map((l) => [l.nome, l.lat, l.lng]) });
  return `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>${LEAFLET_CSS}</style>
<script>${LEAFLET_JS.replace(/<\/script/gi, '<\\/script')}</script>
<style>html,body,#m{margin:0;height:100%}.loja{background:#17703F;color:#fff;font:600 11px sans-serif;
padding:3px 6px;border-radius:8px;white-space:nowrap;border:2px solid #fff}
.pino{width:26px;height:26px;border-radius:50% 50% 50% 0;background:#16201A;border:3px solid #fff;
transform:rotate(-45deg);box-shadow:0 2px 4px rgba(0,0,0,.4)}</style></head>
<body><div id="m"></div><script>
var D=${dados};
var mapa=L.map('m',{zoomControl:true}).setView([D.centro.lat,D.centro.lng],13);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,
  attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(mapa);
D.lojas.forEach(function(l){L.marker([l[1],l[2]],{icon:L.divIcon({className:'',html:'<div class="loja">'+l[0]+'</div>',iconAnchor:[0,0]}),interactive:false}).addTo(mapa);});
var pino=L.marker([D.centro.lat,D.centro.lng],{draggable:true,icon:L.divIcon({className:'',html:'<div class="pino"></div>',iconSize:[32,32],iconAnchor:[16,34]})}).addTo(mapa);
var circulo=L.circle([D.centro.lat,D.centro.lng],{radius:D.raio,color:'#17703F',weight:2,fillOpacity:0.1}).addTo(mapa);
function avisar(p){pino.setLatLng(p);circulo.setLatLng(p);
  var msg=JSON.stringify({lat:p.lat,lng:p.lng});
  if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(msg);else window.parent.postMessage(msg,'*');}
mapa.on('click',function(e){avisar(e.latlng);});
pino.on('dragend',function(){avisar(pino.getLatLng());});
</script></body></html>`;
}

/** Centro de Campinas, para abrir o mapa quando ainda não há ponto de partida. */
export const CENTRO_CAMPINAS: Ponto = { lat: -22.9056, lng: -47.0608 };
