// Shared flight artwork. Coordinates are relative to the centre of the hull.
const shipUi=`<defs><linearGradient id="shipHullGrad"><stop stop-color="#7183bd"/><stop offset=".24" stop-color="#effaff"/><stop offset=".42" stop-color="white"/><stop offset=".8" stop-color="#a9b5e1"/><stop offset="1" stop-color="#536093"/></linearGradient><linearGradient id="shipWingGrad" x2=".3" y2="1"><stop stop-color="#ecadff"/><stop offset=".48" stop-color="#9253f4"/><stop offset="1" stop-color="#422386"/></linearGradient></defs>
<path d="M-12 1Q-31 9-30 36L-11 24H11L30 36Q31 9 12 1" fill="url(#shipWingGrad)" stroke="#b697ff"/>
<path d="M-25 28L-13 17M25 28L13 17" stroke="#76fbff" stroke-width="2"/>
<path d="M-9 21L-12 32H12L9 21" fill="#36406a" stroke="#abbdea"/>
<path d="M0-48Q-26-21-13 25Q0 29 13 25Q26-21 0-48Z" fill="url(#shipHullGrad)" stroke="#bccbef"/>
<path d="M0-48Q-9-38-12-27Q0-31 12-27Q9-38 0-48M-15 15Q0 20 15 15L14 21Q0 25-14 21Z" fill="url(#shipWingGrad)"/>
<circle cy="-9" r="12" fill="#17214e" stroke="#707caa" stroke-width="2"/><circle cy="-9" r="10" fill="#174076" stroke="#79faff"/><path d="M-7-10Q-6-16 0-16" stroke="white" stroke-width="2" fill="none"/>
<g transform="translate(-5 4) scale(.1)" color="#6320aa"><path fill-rule="evenodd" fill="currentColor" d="M14 49L12 10Q12 6 16 8L37 19Q50 15 63 19L84 8Q88 6 88 10L86 37L77 41C67 22 24 23 23 54L23 61L15 64ZM21 78L30 75C46 83 76 78 78 60L88 56C87 86 47 100 21 78ZM20 18L29 23L21 30Z M80 18L71 23L79 30Z"/><path d="M86 32C109 26 97 46 52 62C5 79 -11 77 15 55" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" /><g transform="translate(48 45) scale(11)"><path fill-rule="evenodd" fill="currentColor" d="M0 -1 Q.08 -.09 1 0 Q.08 .09 0 1 Q-.08 .09 -1 0 Q-.08 -.09 0 -1"/></g></g><path stroke="#69f8ff" stroke-width="2" d="M-10 31H10"/>`;

const badgeShip='<g transform="translate(60 59) scale(.69)" stroke="none">'+shipUi+'</g>';

// One decoded image per host session, shared by canvas games.
let flightShipCache;
function flightShipImage(){
 if(!flightShipCache){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="70" height="110" viewBox="-35 -50 70 110">'+shipUi+'</svg>';
  flightShipCache=new Image();
  flightShipCache.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 }
 return flightShipCache;
}
// AtlasShip: parameterized canvas rocket (v5.0 shared primitive)
window.AtlasShip = (function () {
  function drawCosmosRocket(ctx, x, y, opts) {
    const o = opts || {};
    const scale = o.scale == null ? 1 : o.scale;
    const angle = o.angle || 0;
    const thrust = o.thrust == null ? 0.6 : o.thrust;
    const boost = !!o.boost;
    const shield = o.shield || 0;
    const hull = o.hullColors || ['#7183bd', '#effaff', '#ffffff', '#a9b5e1', '#536093'];
    const wing = o.wingColors || ['#ecadff', '#9253f4', '#422386'];
    const accent = o.accentColor || '#76fbff';
    const flameColors = o.flameColors || (boost ? ['#ffffff', '#76fbff', '#38bdf8'] : ['#fff8c9', '#fbbf24', '#f97316']);
    const cockpitImg = o.cockpitImg || null;
    const time = o.time || (performance.now() * 0.001);

    ctx.save();
    ctx.translate(x, y);
    if (angle) ctx.rotate(angle);
    ctx.scale(scale, scale);

    // Thruster plume
    if (thrust > 0.01) {
      const flicker = 0.86 + Math.sin(time * 42) * 0.14;
      const len = (20 + thrust * (boost ? 42 : 24)) * flicker;
      const w = boost ? 13 : 9;
      const fg = ctx.createLinearGradient(0, 28, 0, 28 + len);
      fg.addColorStop(0, flameColors[0]);
      fg.addColorStop(0.42, flameColors[1]);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-w, 29);
      ctx.quadraticCurveTo(0, 32 + len, w, 29);
      ctx.closePath();
      ctx.fill();
    }

    // Wings
    const wg = ctx.createLinearGradient(-28, 2, 24, 36);
    wg.addColorStop(0, wing[0]);
    wg.addColorStop(0.5, wing[1]);
    wg.addColorStop(1, wing[2]);
    ctx.fillStyle = wg;
    ctx.strokeStyle = wing[0];
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-12, 1);
    ctx.quadraticCurveTo(-31, 9, -30, 36);
    ctx.lineTo(-11, 24);
    ctx.lineTo(11, 24);
    ctx.lineTo(30, 36);
    ctx.quadraticCurveTo(31, 9, 12, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wing accent ribs
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-25, 28); ctx.lineTo(-13, 17);
    ctx.moveTo(25, 28); ctx.lineTo(13, 17);
    ctx.stroke();

    // Engine bell
    ctx.fillStyle = '#36406a';
    ctx.strokeStyle = '#abbdea';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-9, 21); ctx.lineTo(-12, 32); ctx.lineTo(12, 32); ctx.lineTo(9, 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Main hull
    const hg = ctx.createLinearGradient(-18, -48, 18, 28);
    hg.addColorStop(0, hull[0]);
    hg.addColorStop(0.24, hull[1]);
    hg.addColorStop(0.42, hull[2]);
    hg.addColorStop(0.8, hull[3]);
    hg.addColorStop(1, hull[4]);
    ctx.fillStyle = hg;
    ctx.strokeStyle = '#bccbef';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.quadraticCurveTo(-26, -21, -13, 25);
    ctx.quadraticCurveTo(0, 29, 13, 25);
    ctx.quadraticCurveTo(26, -21, 0, -48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Nose cap and lower collar
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.quadraticCurveTo(-9, -38, -12, -27);
    ctx.quadraticCurveTo(0, -31, 12, -27);
    ctx.quadraticCurveTo(9, -38, 0, -48);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-14, 15);
    ctx.quadraticCurveTo(0, 20, 14, 15);
    ctx.lineTo(13, 21);
    ctx.quadraticCurveTo(0, 25, -13, 21);
    ctx.closePath();
    ctx.fill();

    // Cockpit porthole
    ctx.fillStyle = '#17214e';
    ctx.strokeStyle = '#707caa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -9, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#174076';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, -9, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (cockpitImg && cockpitImg.complete && cockpitImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, -9, 9.2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(cockpitImg, -9.5, -18.5, 19, 19);
      ctx.restore();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6.5, -10);
      ctx.quadraticCurveTo(-5.5, -15.5, 0, -15.5);
      ctx.stroke();
    }

    // Nozzle glow line
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 31); ctx.lineTo(10, 31);
    ctx.stroke();

    // Optional shield halo
    if (shield > 0.02 || boost) {
      const a = boost ? 0.55 : Math.min(0.65, shield);
      ctx.strokeStyle = boost ? '#76fbff' : (o.shieldColor || '#34d399');
      ctx.globalAlpha = a;
      ctx.lineWidth = boost ? 3 : 2;
      ctx.beginPath();
      ctx.ellipse(0, -4, 34, 52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }


  function drawCosmosTransitPod(ctx, x, y, opts) {
    const o = opts || {};
    const angle = o.angle || 0;
    const t = o.time || 0;
    const img = o.cockpitImg || null;
    const accent = o.accentColor || '#fbbf24';
    const scale = o.scale || 1;

    ctx.save();
    ctx.translate(x, y);
    if (scale !== 1) ctx.scale(scale, scale);
    ctx.rotate(angle);

    // Headlight beam
    const hl = ctx.createLinearGradient(16, 0, 62, 0);
    hl.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
    hl.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = hl;
    ctx.beginPath();
    ctx.moveTo(16, -8); ctx.lineTo(62, -22); ctx.lineTo(62, 22); ctx.lineTo(16, 8);
    ctx.closePath(); ctx.fill();

    // Hover-rail thruster glow
    const fl = 9 + Math.sin(t * 36) * 3;
    const tg = ctx.createLinearGradient(-22, 0, -22 - fl, 0);
    tg.addColorStop(0, '#76fbff');
    tg.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(-21, -6); ctx.lineTo(-22 - fl, 0); ctx.lineTo(-21, 6);
    ctx.closePath(); ctx.fill();

    // Transit Pod Chassis
    const bodyGrad = ctx.createLinearGradient(-22, -14, 22, 14);
    bodyGrad.addColorStop(0, '#d97706');
    bodyGrad.addColorStop(0.5, '#fbbf24');
    bodyGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(-23, -15, 46, 30, 12);
    } else {
      ctx.rect(-23, -15, 46, 30);
    }
    ctx.fill();
    ctx.stroke();

    // Side hover rails
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-16, -17, 28, 3.5);
    ctx.fillRect(-16, 13.5, 28, 3.5);

    // Keep Cosmos upright inside the circular glass canopy
    ctx.rotate(-angle);
    ctx.fillStyle = '#0c1d3d';
    ctx.strokeStyle = '#76fbff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 12.2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, -12.5, -12.5, 25, 25);
      ctx.restore();
    } else {
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    }

    // Glass highlight arc
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 11, -Math.PI * 0.85, -Math.PI * 0.35);
    ctx.stroke();

    ctx.restore();
  }

  return Object.freeze({ drawCosmosRocket, drawCosmosTransitPod });
})();
