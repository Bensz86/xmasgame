import { assetManifest, backgroundLayers, type Layer } from './config/assets';
import { locales, obstacles, type Locale, type Obstacle } from './config/game';

type Paint = CanvasRenderingContext2D;
type Random = () => number;
const rect = (c: Paint, color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
function poly(c: Paint, color: string, points: number[]) {
  // A scanline fill keeps diagonals crisp at the native pixel resolution.
  const ys = points.filter((_, i) => i % 2);
  for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
    const edges: number[] = [];
    for (let i = 0; i < points.length; i += 2) {
      const j = (i + 2) % points.length;
      const a = points[i + 1], b = points[j + 1];
      if ((a <= y && b > y) || (b <= y && a > y)) edges.push(points[i] + (y - a) * (points[j] - points[i]) / (b - a));
    }
    edges.sort((a, b) => a - b);
    for (let i = 0; i < edges.length; i += 2) rect(c, color, Math.floor(edges[i]), y, Math.ceil(edges[i + 1] - edges[i]), 1);
  }
}
function canvas(w: number, h: number) {
  const node = document.createElement('canvas');
  node.width = w;
  node.height = h;
  const c = node.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  return { node, c };
}
function random(seed: number): Random {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const ink = '#12162b';
const ice = '#d7f0ff';

function runner(c: Paint, frame: number) {
  const isRun = frame >= 4 && frame < 10;
  const jump = frame === 10 || frame === 11;
  const hurt = frame >= 12;
  const stride = isRun ? [-8, -4, 3, 8, 4, -3][frame - 4] : 0;
  const bob = isRun ? [0, -2, -3, 0, -2, -3][frame - 4] : frame === 1 || frame === 2 ? -1 : 0;
  c.save();
  c.translate(hurt ? -2 : 0, bob);
  for (const [offset, color, front] of [[-stride, '#40516b', false], [stride, '#637e9a', true]] as const) {
    const hip = front ? 26 : 20;
    const foot = hip + offset + (jump ? (front ? 6 : -5) : 0);
    const y = jump ? 47 : 51 - (offset < -3 ? 5 : 0);
    poly(c, ink, [hip-5,38, hip+4,38, foot+4,y+2, foot-5,y+2]);
    poly(c, color, [hip-3,40, hip+3,40, foot+3,y-1, foot-3,y-1]);
    rect(c, ink, foot-4, y-1, 11, 6);
    rect(c, '#805048', foot-2, y, 8, 3);
    rect(c, '#ac6c52', foot+2, y, 4, 1);
  }
  poly(c, ink, [15,25, 30,24, 36,29, 38,39, 33,46, 13,46, 9,40, 10,30]);
  poly(c, hurt ? '#ff7a91' : '#ac2f46', [15,27, 29,26, 34,30, 36,39, 32,44, 14,44, 11,39, 12,31]);
  poly(c, '#d74d56', [16,28, 29,28, 32,32, 33,37, 29,42, 16,42, 13,38, 13,32]);
  rect(c, '#f29675', 16, 29, 11, 2);
  rect(c, '#762747', 14, 42, 19, 3);
  const arm = Math.round(stride / 3);
  poly(c, ink, [13,29, 18,31, 17+arm,39, 12+arm,42, 8+arm,37]);
  poly(c, '#c44150', [13,31, 16,32, 15+arm,38, 12+arm,39, 10+arm,36]);
  rect(c, '#ffc08d', 11+arm, 37, 5, 4);
  poly(c, ink, [16,12, 31,11, 36,16, 35,23, 31,28, 17,27, 12,22, 12,16]);
  poly(c, '#ce7868', [17,13, 30,13, 34,16, 34,22, 30,26, 18,26, 14,22, 14,17]);
  poly(c, '#ffc797', [18,13, 30,13, 33,16, 33,22, 29,25, 19,25, 16,21, 16,17]);
  rect(c, '#f69c82', 17, 21, 5, 2);
  rect(c, '#f69c82', 29, 21, 5, 2);
  rect(c, '#813c45', 23, 24, 6, 1);
  for (const x of [17, 27]) {
    rect(c, ink, x+1, 16, 6, 7); rect(c, ink, x, 17, 8, 5);
    rect(c, '#a7d7e5', x+2, 18, 4, 3);
    rect(c, ink, x+5, 18, 1, 3);
    rect(c, '#ffffff', x+2, 18, 2, 1);
  }
  rect(c, ink, 24, 18, 4, 1);
  poly(c, ink, [11,14, 13,7, 18,2, 28,1, 34,4, 37,10, 39,10, 39,16]);
  poly(c, '#ba304b', [13,13, 15,8, 19,4, 28,3, 33,5, 36,11, 37,13]);
  poly(c, '#ef555d', [15,11, 18,6, 22,4, 29,4, 32,6, 25,6, 22,10]);
  rect(c, '#a9bdde', 12, 12, 24, 4); rect(c, ice, 13, 11, 21, 3);
  rect(c, '#a9bdde', 35, 9, 6, 6); rect(c, '#fff1dc', 35, 9, 5, 4);
  const camera = jump ? -3 : Math.round(stride / 4);
  poly(c, ink, [17,27, 19,27, 25+camera,35, 31+camera,35, 31,27, 33,27, 33+camera,38, 24+camera,38]);
  rect(c, ink, 22+camera, 34, 15, 9);
  rect(c, '#6d8399', 23+camera, 35, 13, 5);
  rect(c, '#293d57', 26+camera, 36, 8, 7);
  rect(c, '#859db8', 27+camera, 37, 6, 5);
  rect(c, '#264354', 28+camera, 38, 4, 3);
  rect(c, '#9df6dc', 28+camera, 38, 2, 1);
  c.restore();
}

function collectible(c: Paint, key: string) {
  if (key === 'beer') {
    rect(c, ink, 4, 4, 14, 19); rect(c, ink, 16, 7, 7, 11);
    rect(c, '#ffe09c', 17, 9, 4, 7); rect(c, '#a44e2e', 17, 11, 2, 3);
    rect(c, '#b26027', 6, 8, 11, 13); rect(c, '#ffbe50', 7, 8, 8, 11);
    rect(c, '#ffe2a0', 8, 9, 2, 9); rect(c, '#ff9c36', 13, 10, 2, 9);
    rect(c, '#fff3dc', 5, 5, 13, 5); rect(c, '#fff3dc', 8, 2, 7, 4);
    rect(c, '#fff3dc', 7, 8, 3, 4); rect(c, '#eab9a6', 6, 20, 10, 1);
  } else if (key === 'bober') {
    poly(c, ink, [2,17, 8,12, 13,12, 13,7, 16,3, 20,3, 23,7, 24,15, 20,21, 7,22, 2,21]);
    poly(c, '#995238', [2,18, 8,14, 14,13, 14,8, 17,5, 21,5, 22,14, 19,20, 6,21, 2,20]);
    rect(c, '#d18858', 14, 8, 7, 10); rect(c, '#f1a86e', 16, 9, 5, 4);
    rect(c, ink, 18, 8, 2, 2); rect(c, '#ffead4', 21, 13, 2, 4);
    rect(c, '#6a3d38', 4, 17, 5, 2); rect(c, '#693d32', 11, 18, 3, 2);
  } else if (key === 'snack') {
    poly(c, ink, [3,2, 21,2, 20,7, 22,21, 19,23, 4,23, 2,20, 4,7]);
    rect(c, '#9a5291', 4, 4, 16, 17); rect(c, '#cf79b4', 6, 5, 11, 14);
    rect(c, '#f2b6cc', 4, 4, 16, 2); rect(c, '#f2b6cc', 4, 19, 16, 2);
    rect(c, '#683866', 5, 9, 14, 7);
    for (const [x, y, color] of [[7,11,'#ffd182'],[10,12,'#b77356'],[13,10,'#ed958a'],[15,13,'#f1bc72'] ] as const) rect(c,color,x,y,3,3);
  } else {
    rect(c, ink, 8, 1, 8, 8); rect(c, ink, 5, 8, 14, 15); rect(c, '#a4654e', 9, 2, 6, 3);
    rect(c, '#8cd7cd', 9, 5, 6, 5); rect(c, '#86cbbd', 6, 9, 12, 12);
    rect(c, '#d8fff1', 7, 10, 2, 10); rect(c, '#e5c16e', 9, 15, 8, 6);
    rect(c, '#eff2d1', 7, 12, 11, 6);
    rect(c, '#a93656', 11, 13, 2, 4); rect(c, '#a93656', 10, 14, 4, 2);
  }
}

function text(c: Paint, value: string, color: string, x: number, y: number, size = 7) {
  c.fillStyle = color;
  c.font = 'bold ' + size + 'px monospace';
  c.textAlign = 'center';
  c.fillText(value, x, y);
}

function obstacle(c: Paint, key: Obstacle) {
  const { width: w, height: h } = obstacles[key];
  c.translate((64-w)/2, 40-h);
  rect(c, '#182139', 0, h-3, w, 3);
  switch (key) {
    case 'alarm':
      rect(c, ink, 2, 8, w-4, h-9); rect(c, '#a64056', 4, 9, w-8, h-13);
      rect(c, '#fa7e83', 5, 9, w-10, 3); rect(c, '#2c1f3a', 5, 14, w-10, 9);
      rect(c, '#f5ae81', 3, 3, 8, 4); rect(c, '#f5ae81', w-11, 3, 8, 4);
      text(c, '7:00', '#ffd6aa', w/2, 21, 8); text(c, 'AM', '#ffd6aa', w/2, 28, 5);
      break;
    case 'mail':
      rect(c, ink, 1, 7, w-2, h-8); rect(c, '#94aada', 3, 9, w-6, h-12);
      poly(c, '#d9dcf1', [3,9,w-3,9,w/2,21]); rect(c, '#a53857', 23, 2, 9, 16);
      rect(c, '#ff7584', 24, 3, 7, 13); text(c, '!', '#fff8ec', 27, 14, 11);
      break;
    case 'deadline':
      rect(c, ink, 2, 3, w-4, h-4); rect(c, '#d8d2e7', 4, 5, w-8, h-8);
      rect(c, '#ac3656', 4, 5, w-8, 10);
      rect(c, '#f3a2aa', 9, 1, 3, 8); rect(c, '#f3a2aa', w-12, 1, 3, 8);
      rect(c, '#d18598', 6, 18, w-12, 13); rect(c, '#f1dce0', 8, 19, w-16, 11);
      text(c, 'DEADLINE', '#7b2747', w/2, 27, 6);
      break;
    case 'office':
      rect(c, ink, 2, 6, w-4, h-7); rect(c, '#486e79', 4, 8, w-8, h-11);
      rect(c, '#b2cab5', 5, 9, w-10, 12); text(c, 'KORMÁNY', '#29423e', w/2, 16, 7); text(c, 'ABLAK', '#29423e', w/2, 21, 6);
      rect(c, '#a7d1df', 8, 25, 11, 6); rect(c, '#a7d1df', 32, 25, 10, 6); rect(c, '#233651', 22, 24, 8, 9);
      break;
    case 'police':
      for (const x of [4, 24]) {
        rect(c, ink, x, 7, 16, 30); rect(c, '#26517e', x+2, 17, 12, 16);
        rect(c, '#dba98f', x+4, 10, 9, 8); rect(c, '#3971a9', x+2, 5, 13, 6);
        rect(c, '#b7d1ec', x+4, 23, 8, 2); rect(c, '#afc9df', x+7, 7, 3, 2);
      }
      rect(c, '#182139', 36, 20, 10, 8); rect(c, '#ff747f', 42, 22, 3, 3);
      rect(c, '#8094af', 40, 28, 2, 8);
      break;
    case 'factory':
      poly(c, ink, [1,36,1,19,17,11,17,17,33,10,33,16,41,12,43,2,50,2,51,36]);
      poly(c, '#517d97', [3,34,3,20,15,14,15,20,31,13,31,20,42,16,45,4,48,4,49,34]);
      rect(c, '#de8a83', 44, 6, 5, 4); rect(c, '#aac2c7', 6, 23, 35, 4);
      for (const x of [8,17,26,35]) rect(c, '#ffd28c', x, 23, 4, 3);
      text(c,'DEB', '#bdd8df', 22, 34, 6);
      break;
    case 'coal':
      for (const [x,y,a,b] of [[1,11,17,11],[9,4,19,17],[21,8,14,14]]) {
        poly(c, ink, [x,y+4,x+5,y,x+a-4,y,x+a,y+5,x+a-2,y+b,x+3,y+b]);
        poly(c, '#404360', [x+3,y+5,x+6,y+2,x+a-5,y+1,x+a-2,y+5,x+a-4,y+b-2,x+4,y+b-2]);
        rect(c, '#77718d', x+5, y+4, 6, 2);
      }
      break;
    case 'switch':
      for (let i=0;i<5;i++) {
        const x=2+i*5, y=4+(i%2)*3;
        poly(c,'#472e3e',[x,y,x+2,y,16,29,15,37,11,37,12,27]);
        poly(c,i%2 ? '#eea36b' : '#bb6b52',[x,y,x+1,y,15,29,14,34,13,34,13,27]);
      }
      rect(c, '#963a61', 6, 21, 15, 6); rect(c, '#f46988', 7, 22, 13, 2);
      break;
  }
}

const palettes = {
  hortobagy: ['#14264e','#41668f','#466d91','#5e83a5','#26466a','#accedf','#284469','#ffe9b9'],
  bekescsaba: ['#391c43','#9b4e6d','#77426a','#a45a78','#572944','#e7a5a9','#603451','#ffc993'],
  napoly: ['#182d58','#765276','#4b527a','#8e6e8f','#334a70','#d1b3c2','#394b74','#ffe0ac'],
  eszakisark: ['#122d43','#326f80','#386b7b','#5b9398','#224f62','#a4e0de','#235162','#cdf9cf'],
  cinqueterre: ['#202f58','#826480','#43466b','#64719a','#376580','#b6dadd','#325571','#ffd1aa'],
  debrecen: ['#252544','#655c80','#545677','#777594','#3a496b','#c4ccd9','#344361','#ffdfb4'],
  toszkana: ['#26344e','#96746a','#566b66','#788565','#426a5a','#c8d2b2','#48594f','#ffe0a2'],
  szentpetervar: ['#1b284d','#626b9c','#4f5c80','#7185a6','#315879','#c2e0eb','#385775','#e6e9ff'],
} as const;

function pine(c: Paint, x: number, y: number, height: number, rich: boolean) {
  const scale = height / 50;
  c.save();
  c.translate(x,y);
  c.scale(scale,scale);
  rect(c, '#263c57', -2, -15, 5, 15);
  for (let tier=0;tier<4;tier++) {
    const top = -51 + tier * 9;
    const w=7+tier*4;
    poly(c, rich ? '#1c3d57' : '#355879', [0,top, w,top+18, w-4,top+20, -w,top+20]);
    poly(c, rich ? '#497a8b' : '#789bb6', [0,top+2, w-2,top+16, w-6,top+16, -2,top+11, -w+3,top+16]);
    poly(c, rich ? '#8dbace' : '#9eb6cd', [0,top+4, 4,top+13, 1,top+13, -2,top+9, -6,top+14]);
  }
  c.restore();
}
function house(c: Paint, x: number, y: number, w: number, h: number, north = false) {
  rect(c, '#314666', x+2, y-h+6, w-4, h-6);
  rect(c, north ? '#864661' : '#64526b', x+4, y-h+5, w-8, h-7);
  rect(c, '#465774', x+4, y-4, w-8, 3);
  const top = y-h-Math.floor(w/4);
  rect(c, '#627790', x+w-10, top-4, 5, 12);
  rect(c, '#c2d4e5', x+w-11, top-5, 7, 2);
  poly(c, '#304867', [x-2,y-h+7,x+w/2,top,x+w+2,y-h+7]);
  poly(c, '#afc9df', [x-1,y-h+4,x+w/2,top-2,x+w+1,y-h+4,x+w-5,y-h+4,x+w/2,top+4,x+4,y-h+6]);
  rect(c, '#3f334b', x+w/2-3, y-9, 6, 9);
  for (const offset of [7,w-12]) {
    rect(c, '#493750', x+offset-1, y-h+10, 7, 8);
    rect(c, '#e19385', x+offset, y-h+11, 5, 6);
    rect(c, '#ffd89d', x+offset, y-h+11, 5, 4);
    rect(c, '#ba767a', x+offset+2, y-h+11, 1, 6);
  }
}
function bridge(c: Paint, x: number, y: number) {
  rect(c,'#547791',x-11,y+20,224,6);
  rect(c,'#5d85a0',x-11,y+27,224,1);
  poly(c,'#3b5879',[x-9,y+19,x,y+1,x+151,y+1,x+172,y+9,x+186,y+22,x+186,y+28,x-9,y+28]);
  rect(c,'#6e859f',x,y+5,153,16);
  rect(c,'#768fa6',x+2,y+7,146,11);
  for(let i=0;i<9;i++){
    const a=x+4+i*16;
    poly(c,'#4c6788',[a-2,y+26,a-2,y+17,a+2,y+12,a+9,y+12,a+13,y+17,a+13,y+26]);
    poly(c,'#314e72',[a,y+26,a,y+18,a+3,y+14,a+8,y+14,a+11,y+18,a+11,y+26]);
    rect(c,'#6c92a9',a+1,y+24,10,2);
  }
  for(let i=0;i<9;i++) rect(c,'#889bb2',x+4+i*16,y+9,10,1);
  poly(c,'#c7dfed',[x-5,y+6,x,y,x+153,y,x+170,y+7,x+177,y+12,x+168,y+10,x+150,y+4,x,y+4]);
  rect(c,'#a5cbdf',x+15,y+31,47,1); rect(c,'#92bacf',x+118,y+30,52,1);
}
function porchHouse(c: Paint, x: number, y: number, w: number) {
  poly(c,'#53374e',[x,y-15,x+19,y-46,x+42,y-43,x+w,y-25,x+w,y-12]);
  rect(c,'#cfbca9',x+5,y-24,w-8,24);
  rect(c,'#aa8d8a',x+24,y-23,w-27,19);
  rect(c,'#584256',x+8,y-21,15,19);
  poly(c,'#b26f69',[x-2,y-22,x+19,y-45,x+43,y-42,x+w+3,y-24,x+27,y-27,x+19,y-38,x+3,y-20]);
  poly(c,'#f3d9d4',[x-1,y-24,x+19,y-46,x+43,y-43,x+w+2,y-27,x+29,y-29,x+19,y-41,x+3,y-23]);
  for (const offset of [7,21]) rect(c,'#ead2b1',x+offset,y-22,3,21);
  for (let offset=33;offset<w-7;offset+=11) rect(c,'#ffc586',x+offset,y-19,5,7);
  rect(c,'#7f6a7b',x+3,y-2,w-5,2);
}

function landmark(c: Paint, x: number, y: number, region: 'csaba' | 'debrecen') {
  const csaba = region === 'csaba';
  const width = csaba ? 76 : 95;
  const wall = csaba ? '#e5c4aa' : '#f0ce84';
  rect(c,'#79667c',x,y-46,width,46);
  rect(c,wall,x+3,y-45,width-6,43);
  poly(c,'#584962',[x-4,y-45,x+width/2,y-60,x+width+4,y-45]);
  rect(c,'#f5dbbd',x+3,y-41,width-6,3);
  for (let offset=12;offset<width-10;offset+=13) {
    rect(c,'#b39a8b',x+offset,y-40,3,35);
    rect(c,'#664c61',x+offset+4,y-34,6,12);
  }
  rect(c,'#72526a',x+width/2-5,y-15,10,15);
  const towers = csaba ? [28] : [0,72];
  for (const offset of towers) {
    const tx = x+offset;
    const ty = y-(csaba ? 64 : 60);
    rect(c,'#766779',tx,ty,24,44);
    rect(c,wall,tx+2,ty,20,42);
    poly(c,'#566078',[tx-2,ty+1,tx+2,ty-6,tx+6,ty-9,tx+9,ty-16,tx+15,ty-16,tx+18,ty-9,tx+23,ty-5,tx+25,ty+1]);
    rect(c,'#e7d2c4',tx+10,ty-20,4,5);
    rect(c,'#78667c',tx+8,ty+6,8,9);
    rect(c,'#f1e2bb',tx+9,ty+7,6,6);
    rect(c,'#735872',tx+12,ty+8,1,3);
  }
}

function festival(c: Paint, x: number, y: number) {
  for (let i=0;i<3;i++) {
    const a=x+i*28;
    rect(c,'#6b4a57',a+2,y-23,24,23);
    poly(c,i%2 ? '#f0ba7a' : '#cc697c',[a,y-21,a+5,y-29,a+24,y-29,a+28,y-21]);
    rect(c,'#ffdf9a',a+5,y-19,18,6);
    rect(c,'#563c55',a+5,y-12,18,6);
  }
  rect(c,'#40334d',x+8,y-42,69,11);
  rect(c,'#e6bb8f',x+9,y-41,67,9);
  text(c,'CSABAPARK','#673743',x+42,y-34,7);
  for(let i=0;i<14;i++) rect(c,i%2?'#e98e81':'#ffd797',x+i*6,y-30+Math.round(Math.sin(i/4)*4),3,2);
}

function university(c: Paint, x: number, y: number) {
  rect(c,'#89748a',x,y-44,140,44);
  rect(c,'#dfc4a3',x+2,y-40,136,38);
  rect(c,'#516079',x,y-46,140,6);
  rect(c,'#e1c4a4',x+49,y-54,42,52);
  poly(c,'#716379',[x+45,y-52,x+70,y-66,x+95,y-52]);
  rect(c,'#eddbbd',x+49,y-50,42,4);
  for(let a=9;a<135;a+=10) for(const floor of [12,25,36]) {
    rect(c,'#806579',x+a,y-floor,4,7);
    rect(c,'#ffd895',x+a+1,y-floor+1,2,4);
  }
  for (const a of [51,59,77,85]) rect(c,'#f4dbc0',x+a,y-43,3,40);
  rect(c,'#69536b',x+65,y-17,10,15);
  for(let i=0;i<3;i++) rect(c,'#b2a1ad',x+61-i*3,y-3+i,18+i*6,1);
}
function cypress(c: Paint, x: number, y: number, h: number) {
  rect(c,'#534f4a',x-1,y-7,3,7);
  poly(c,'#294f46',[x-6,y-5,x-8,y-10,x-5,y-h+11,x,y-h,x+4,y-h+7,x+7,y-14,x+6,y-5]);
  poly(c,'#5d7d54',[x-4,y-8,x-5,y-14,x,y-h+4,x+2,y-h+10,x+1,y-8]);
  rect(c,'#9b9f70',x-1,y-h+11,2,8);
}

function villa(c: Paint, x: number, y: number, w: number) {
  rect(c,'#79625c',x+2,y-26,w-3,26);
  rect(c,'#d3ae80',x+2,y-25,w-6,22);
  poly(c,'#99584c',[x-3,y-24,x+9,y-36,x+w-9,y-36,x+w+3,y-24]);
  poly(c,'#edc3a0',[x-1,y-27,x+8,y-37,x+w-8,y-37,x+w+1,y-27,x+w-6,y-29,x+9,y-32]);
  rect(c,'#76534e',x+w/2-3,y-12,7,10);
  for(let i=8;i<w-7;i+=11) {
    rect(c,'#636752',x+i-2,y-21,8,7);
    rect(c,'#ffd392',x+i,y-20,4,5);
  }
}

function winterPalace(c: Paint, x: number, y: number) {
  rect(c,'#47787c',x,y-52,188,51);
  rect(c,'#78a69c',x+3,y-49,182,45);
  rect(c,'#cedccc',x-3,y-52,194,4);
  for (const h of [2,17,34]) rect(c,'#d9e3d6',x,y-h,188,2);
  for(let a=7;a<183;a+=13) {
    rect(c,'#d5e0d4',x+a-3,y-48,2,45);
    for (const h of [12,28,44]) {
      rect(c,'#d6e0d2',x+a,y-h-1,8,10);
      rect(c,'#514c70',x+a+1,y-h,6,8);
      rect(c,'#e6bb86',x+a+2,y-h+2,3,5);
    }
  }
  for(const a of [8,28,73,93,113,159,179])rect(c,'#afc3b9',x+a,y-56,3,4);
  poly(c,'#cbdccc',[x+69,y-51,x+94,y-64,x+119,y-51]);
}

function onionDome(c: Paint, x: number, y: number, width: number, color: string) {
  const half = Math.floor(width / 2);
  poly(c,'#515273',[x-half,y,x-half-1,y-9,x-3,y-19,x,y-24,x+3,y-19,x+half+1,y-9,x+half,y]);
  poly(c,color,[x-half+2,y-1,x-half+1,y-9,x-2,y-17,x,y-21,x+2,y-17,x+half-1,y-9,x+half-2,y-1]);
  for(const step of [-4,0,4]) rect(c,'#d0b988',x+step,y-8+(step%3),1,5);
  rect(c,'#e8c884',x,y-29,1,7);
  rect(c,'#e8c884',x-2,y-27,5,1);
}

function landscape(c: Paint, locale: Locale, layer: Layer) {
  const [top,bottom,far,mid,near,snow,soil,moon] = palettes[locale];
  const rand = random(413 + locales.indexOf(locale)*23);
  if (layer === 'sky') {
    for(let i=0;i<28;i++) {
      const t=i/28;
      const color = [1,3,5].map(j=>Math.round(parseInt(top.slice(j,j+2),16)*(1-t)+parseInt(bottom.slice(j,j+2),16)*t));
      rect(c,'rgb('+color.join(',')+')',0,i*7,640,7);
    }
    for(let i=0;i<125;i++){
      const x=rand()*640, y=8+rand()*133;
      rect(c,['#c0d8f6','#8eb1d1','#8d9fcb','#688ab3'][i%4],x,y,i%9===0?2:1,1);
      if(i%18===0){rect(c,'#7c9fca',x-1,y,4,1);rect(c,'#deebf6',x,y-1,2,3);}
    }
    for (const [x,y,w] of [[33,83,77],[124,104,108],[254,71,112],[488,96,98],[513,55,77],[381,115,98]]) {
      rect(c,'rgba(155,184,218,.12)',x,y,w,2);
      rect(c,'rgba(170,197,225,.09)',x+12,y-2,w-22,2);
      rect(c,'rgba(148,179,213,.09)',x+8,y+2,w-13,3);
    }
    if(locale==='eszakisark'){
      for(let x=0;x<640;x+=2) {
        const y=43+Math.sin(x*Math.PI/160)*14;
        for(let i=0;i<14;i++) rect(c,'rgba(109,249,193,'+(0.13-i*.008)+')',x,y+i,2,1);
      }
    }
    const mx= locale==='hortobagy' ? 470 : 462;
    for(let y=-41;y<=41;y++){
      const w=Math.sqrt(42*42-y*y);
      rect(c,'rgba(215,218,233,.10)',mx-w,54+y,w*2,1);
    }
    for(let y=-31;y<=31;y++){
      const w=Math.sqrt(32*32-y*y);
      rect(c,'rgba(241,222,200,.14)',mx-w,54+y,w*2,1);
    }
    for(let y=-26;y<=26;y++){
      const w=Math.sqrt(27*27-y*y);
      rect(c,y>12?'#edc3ab':moon,mx-w,54+y,w*2,1);
    }
    for (const [x,y,w,h] of [[-11,3,9,3],[2,-13,9,2],[-18,-9,4,3],[6,10,14,3],[-19,15,12,2],[9,-4,12,2]]) {
      rect(c,'rgba(167,125,133,.25)',mx+x,54+y,w,h);
    }
  } else if(layer==='far') {
    if(locale==='napoly'){
      poly(c,far,[0,88,60,76,108,81,158,43,199,62,233,62,290,11,312,8,337,12,361,38,423,65,476,57,554,79,640,88,640,136,0,136]);
      poly(c,mid,[180,102,233,65,290,13,310,11,298,30,275,45,272,62,248,80,228,98]);
      poly(c,'#e1a3ae',[290,12,311,7,336,12,342,17,323,16,311,13,296,16]);
      rect(c,'#8097a9',0,108,640,28);
      for(let i=0;i<20;i++)rect(c,'#b5a6bf',rand()*615,111+rand()*22,8+rand()*30,1);
    } else if(locale==='toszkana'){
      poly(c,far,[0,80,40,65,84,54,121,55,164,68,218,87,268,69,301,43,330,38,365,45,402,64,469,82,503,63,547,57,587,64,640,80,640,136,0,136]);
      poly(c,mid,[0,102,58,87,105,73,151,78,194,96,238,106,291,89,345,68,384,74,434,92,486,99,549,78,590,83,640,102,640,136,0,136]);
      for (const x of [70,91,111,299,320,341,362,545,565,585]) cypress(c,x,83+Math.sin(x*.021)*12,12+rand()*12);
      villa(c,311,75,43);
    } else if(locale==='szentpetervar'){
      for(let x=0;x<640;x+=29) {
        const h=12+Math.round(rand()*25);
        rect(c,['#746987','#8190aa','#9c8293'][(x/29)%3],x,102-h,28,h);
        rect(c,'#9aabc0',x,100-h,29,2);
        for(let i=4;i<25;i+=7)rect(c,'#cfc0a7',x+i,98-h+7,2,4);
      }
      rect(c,'#45668b',0,108,640,28);
      for(let i=0;i<42;i++)rect(c,i%5?'#7594b3':'#b8c7d5',rand()*637,109+rand()*25,3+rand()*25,1);
    } else if(locale==='cinqueterre'){
      poly(c,far,[0,74,55,33,96,23,126,37,158,55,199,83,238,61,283,50,327,76,377,86,461,65,521,39,573,50,640,74,640,136,0,136]);
      poly(c,mid,[0,87,56,49,94,37,127,49,161,67,215,100,258,84,301,81,347,106,409,99,517,54,554,60,640,87,640,136,0,136]);
      rect(c,'#587a9f',0,108,640,28);
      for(let i=0;i<42;i++)rect(c,i%4?'#7395ac':'#a6bdc9',rand()*637,109+rand()*25,3+rand()*25,1);
    } else {
      poly(c,far,[0,79,44,67,81,73,125,57,154,66,201,60,238,79,287,68,335,74,385,57,419,62,462,77,508,67,561,72,599,68,640,79,640,136,0,136]);
      poly(c,mid,[0,98,57,82,101,90,153,79,201,95,246,85,301,96,351,78,415,86,462,99,515,89,571,80,640,98,640,136,0,136]);
      if(locale==='bekescsaba'||locale==='debrecen'){
        for(let i=0;i<14;i++)house(c,12+i*48,117,32,12+rand()*12);
      }else{
        for(let i=0;i<58;i++)pine(c,6+i*11,117+rand()*12,10+rand()*23,false);
      }
    }
  } else if(layer==='near') {
    poly(c,near,[0,76,39,68,92,67,142,75,193,63,239,64,286,73,355,69,390,64,447,76,503,65,553,63,592,70,640,76,640,111,0,111]);
    poly(c,snow,[0,90,36,82,85,85,128,81,181,89,236,86,317,91,380,86,429,90,475,86,533,83,591,84,640,90,640,111,0,111]);
    if(locale==='hortobagy'){
      for(const [x,y,h] of [[16,94,58],[39,97,75],[64,91,53],[144,88,38],[171,88,29],[484,97,40],[510,94,54],[547,100,64],[579,94,45],[615,98,62]])pine(c,x,y,h,true);
      house(c,79,89,43,25);
      house(c,121,90,20,19);
      bridge(c,280,69);
      rect(c,'#668aa4',251,100,242,1); rect(c,'#d8e6ed',275,103,71,1);
    } else if(locale==='bekescsaba'){
      landmark(c,205,91,'csaba');
      for(const x of [18,77,136,316,374,525,584])porchHouse(c,x,93,55);
      festival(c,435,96);
    } else if(locale==='cinqueterre'){
      poly(c,'#494c68',[0,101,17,93,62,70,102,62,142,38,172,46,202,39,242,50,284,72,329,75,386,94,462,88,521,62,567,74,618,93,640,101,640,111,0,111]);
      const shades=['#d27977','#e6af74','#c987a0','#86a7a5','#dfa39a','#d7c19a'];
      for(const [from,to,base] of [[37,328,80],[435,603,89]]) {
        for(let x=from;x<to;x+=15){
          const crest=Math.sin((x-from)/(to-from)*Math.PI);
          const y=Math.round(base-crest*35+rand()*7);
          const h=14+Math.round(rand()*18);
          rect(c,shades[Math.floor(rand()*shades.length)],x,y-h,15,h);
          rect(c,'#62495d',x-1,y-h-2,17,3);
          for(let j=5;j<h;j+=6)for(const k of [3,9])rect(c,(x+j+k)%4?'#5c526b':'#ffd692',x+k,y-h+j,3,4);
          rect(c,'#a58da0',x,y,15,2);
          if(x%2)rect(c,'#637889',x+1,y+7,16,2);
        }
      }
      for(let i=0;i<24;i++)rect(c,i%4?'#799ab1':'#c3d6e0',rand()*635,99+rand()*6,3+rand()*20,1);
    } else if(locale==='toszkana'){
      poly(c,'#607453',[0,86,48,80,95,67,140,68,198,84,232,92,291,89,349,69,407,66,472,82,528,96,592,85,640,86,640,108,0,108]);
      poly(c,'#a8a482',[0,99,73,88,122,75,171,87,215,100,283,103,361,85,433,81,495,96,546,104,640,99,640,111,0,111]);
      for(let i=0;i<13;i++) {
        const x=23+i*47, y=92+Math.round(Math.sin(i*.9)*11);
        cypress(c,x,y,18+rand()*17);
      }
      villa(c,138,84,52); villa(c,386,87,61);
      for(const x of [247,266,285,304,323,342])poly(c,'#7c795c',[x,93,x+4,93,x-3,106,x-9,106]);
    } else if(locale==='szentpetervar'){
      winterPalace(c,34,88);
      rect(c,'#895a6c',288,44,74,44);
      rect(c,'#ba7c77',301,54,50,33);
      rect(c,'#c9a298',320,34,17,52);
      for(const [x,y,w,color] of [[292,53,18,'#88a887'],[309,44,15,'#b88c69'],[329,39,23,'#66999c'],[349,48,17,'#ba8d70'],[364,58,14,'#8797ba']] as const) {
        rect(c,'#b78183',x-5,y,10,87-y);
        onionDome(c,x,y,w,color);
        rect(c,'#705775',x-2,y+5,4,8);
      }
      for(const x of [419,476,533,590])house(c,x,88,48,30);
      rect(c,'#597794',0,88,640,15);
      for(let i=0;i<42;i++) rect(c,i%5?'#7395ac':'#cce2e7',rand()*635,89+rand()*14,3+rand()*22,1);
      rect(c,'#9aacc2',0,103,640,4);
      for(let x=0;x<640;x+=24)rect(c,'#647b99',x,99,2,7);
    } else if(locale==='debrecen'){
      for(const x of [7,51,255,296,485,540,601])house(c,x,94,37,23);
      landmark(c,104,94,'debrecen');
      rect(c,'#a48284',213,53,24,41); rect(c,'#dbbd99',215,55,20,38);
      rect(c,'#ddc1a1',210,48,30,7);
      for(const x of [211,221,231])rect(c,'#efd3a7',x,43,6,9);
      rect(c,'#695670',220,62,10,12); rect(c,'#d8c0ab',222,64,6,6);
      university(c,337,96);
    } else if(locale==='napoly'){
      for(let i=0;i<25;i++){
        const x=i*26, y=90+Math.sin(i*.68)*10, h=13+rand()*37;
        rect(c,['#997182','#b78283','#c99a92','#766784'][i%4],x,y-h,25,h);
        rect(c,'#ddaaa8',x-1,y-h,25,2);
        for(let j=7;j<h-3;j+=6)for(let k=5;k<23;k+=7)rect(c,(i+j+k)%3?'#5c526e':'#ffce99',x+k,y-h+j,3,3);
      }
    } else {
      for(let i=0;i<26;i++){
        const x=6+i*25, y=93+rand()*6;
        if(i%3===0)house(c,x,y,31+rand()*10,20+rand()*15,true);
        else pine(c,x,y,24+rand()*45,true);
      }
    }
    for(let i=0;i<100;i++){
      const x=rand()*640,y=101+rand()*10;
      rect(c,i%3===0?'#d3e2ef':near,x,y,1+rand()*5,1);
    }
  } else {
    rect(c,soil,0,0,128,36);
    rect(c,'#1c2a48',0,26,128,10);
    rect(c,'#597b9b',0,4,128,7);
    rect(c,snow,0,0,128,5);
    rect(c,'#e2edf6',0,0,128,2);
    for(let i=0;i<36;i++){
      const x=rand()*128, y=5+rand()*27;
      rect(c,i%3===0 ? '#466184' : '#364e74',x,y,1+rand()*7,1+rand()*2);
    }
    for(let x=0;x<128;x+=8)rect(c,x%3 ? snow : '#e2edf6',x,4,4,2+x%4);
  }
}

export function placeholder(key: string) {
  const spec = assetManifest.find(asset => asset.key === key)!;
  const { node, c } = canvas(spec.width * spec.frames, spec.height);
  if(key === 'runner'){
    for(let frame=0;frame<spec.frames;frame++){
      c.save(); c.translate(frame*spec.width,0); runner(c,frame); c.restore();
    }
  }else if(key in obstacles) obstacle(c, key as Obstacle);
  else if(key.includes('-')){
    const [locale,layer] = key.split('-') as [Locale,Layer];
    if(layer in backgroundLayers) landscape(c,locale,layer);
  }else collectible(c,key);
  return node.toDataURL('image/png');
}
