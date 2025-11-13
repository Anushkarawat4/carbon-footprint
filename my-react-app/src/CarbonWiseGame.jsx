// Plant Growth + Carbon Contribution App (React single-file)
// Save this as src/PlantCarbonApp.jsx and import into App.jsx

import React, { useState, useEffect, useRef } from "react";

export default function PlantCarbonApp(){
  // user inputs (from survey/calculator)
  const [timesUsed, setTimesUsed] = useState(40);
  const [hours, setHours] = useState(4);
  const [charging, setCharging] = useState(2);

  // playful "contribution points": lower emissions and game score convert to growth
  const [snakeScore, setSnakeScore] = useState(0);
  const [waterCount, setWaterCount] = useState(0);
  const [growth, setGrowth] = useState(0); // 0..100

  // UI state
  const [page, setPage] = useState(1); // 1 calc, 2 results, 3 plant, 4 game
  const canvasRef = useRef(null);

  // styles injected so you don't need an external CSS file
  const styles = `
  .pc-container{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:28px;background:linear-gradient(180deg,#eefaf0,#ffffff)}
  .pc-card{width:100%;max-width:980px;background:white;border-radius:16px;padding:20px;box-shadow:0 20px 60px rgba(10,40,20,0.08);display:grid;grid-template-columns:1fr 420px;gap:18px}
  .pc-left{padding:12px}
  .pc-right{padding:12px;border-left:1px solid #f0f6f2}
  h1{margin:0 0 8px;font-size:22px;color:#065f46}
  h2{margin:0 0 8px;color:#064e3b}
  p{color:#1f2937}
  .row{display:flex;gap:8px;align-items:center}
  .btn{background:#16a34a;color:white;padding:10px 12px;border-radius:8px;border:none;cursor:pointer}
  .btn-ghost{background:transparent;color:#065f46;padding:8px;border-radius:8px;border:1px solid #e6f3ea}
  input[type=range]{width:100%}
  .value{font-weight:700;color:#065f46}
  .plant-wrap{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px}
  .plant-stage{width:320px;height:360px;border-radius:12px;background:linear-gradient(180deg,#f7fff8,#e8fff0);display:flex;align-items:center;justify-content:center;box-shadow:inset 0 1px 0 rgba(255,255,255,0.6)}
  svg.leaf{width:260px;height:300px;}
  .stats{margin-top:10px;text-align:center}
  .muted{color:#6b7280}
  .controls{display:flex;flex-direction:column;gap:10px}
  .small{font-size:13px;color:#374151}
  `;

  // emission calculation (same simple estimate)
  const emissionPerHour = 0.18;
  const usageEmission = hours * emissionPerHour;
  const chargingFactor = charging === 1 ? 0.75 : charging === 2 ? 1 : 1.35;
  const dailyEmission = usageEmission * chargingFactor;
  const yearlyEmission = dailyEmission * 365;

  // Convert metrics into "green points" (higher points = better)
  // We want lower emissions to give higher points: baseline assume 5 kg/year good, >100 high
  function calcGreenPoints(){
    // base points from low yearly emission
    const p1 = Math.max(0, 100 - Math.min(100, Math.round(yearlyEmission)) );
    // bonus from reduced phone unlocks (fewer unlocks -> more mindful -> +points)
    const p2 = Math.max(0, 30 - Math.floor((timesUsed - 20)/5));
    // game contribution
    const p3 = Math.min(50, Math.round(snakeScore / 2));
    return Math.max(0, p1 + p2 + p3);
  }

  useEffect(()=>{
    // auto-update growth when inputs or snakeScore change
    const points = calcGreenPoints() + waterCount*5; // watering helps
    // Map points (0..~180) to growth 0..100
    const mapped = Math.min(100, Math.round((points/180)*100));
    setGrowth(mapped);
  },[timesUsed,hours,charging,snakeScore,waterCount]);

  // Simple integrated Snake - minimal: increases snakeScore when player eats apples
  useEffect(()=>{
    // initialize mini-snake canvas only when page 4 (game) or plant page maybe
    if(page !== 4) return;
    const canvas = canvasRef.current; if(!canvas) return;
    const ctx = canvas.getContext('2d');
    const GRID = 18; const W = canvas.width; const H = canvas.height; const cell = W/GRID;
    let snake = [{x:8,y:9},{x:9,y:9},{x:10,y:9}]; let dir={x:1,y:0}; let apple={x:5,y:5}; let running=true; let score=0;

    function spawnApple(){
      while(true){ const ax=Math.floor(Math.random()*GRID), ay=Math.floor(Math.random()*GRID);
        if(!snake.some(s=>s.x===ax&&s.y===ay)){ apple={x:ax,y:ay}; break; }
      }
    }
    spawnApple();

    function draw(){ ctx.fillStyle='#f6fffb'; ctx.fillRect(0,0,W,H);
      // apple
      ctx.fillStyle='#ef4444'; ctx.beginPath(); ctx.arc(apple.x*cell+cell/2,apple.y*cell+cell/2,cell*0.35,0,Math.PI*2); ctx.fill();
      // snake
      for(let i=0;i<snake.length;i++){ const s=snake[i]; ctx.fillStyle = i===snake.length-1? '#16a34a' : '#059669'; ctx.fillRect(s.x*cell+2,s.y*cell+2,cell-4,cell-4); }
    }

    function step(){ if(!running) return; const head={x:snake.at(-1).x+dir.x,y:snake.at(-1).y+dir.y};
      // wrap-around behavior to be forgiving (no instant death)
      if(head.x<0) head.x = GRID-1; if(head.x>=GRID) head.x=0; if(head.y<0) head.y=GRID-1; if(head.y>=GRID) head.y=0;
      if(snake.some(s=>s.x===head.x&&s.y===head.y)){ running=false; setSnakeScore(score); return; }
      snake.push(head);
      if(head.x===apple.x && head.y===apple.y){ score+=10; setSnakeScore(score); spawnApple(); }
      else snake.shift(); draw();
    }

    const interval = setInterval(step, 120 - Math.min(80, 6*(Math.max(1,speedFromHours(hours)))) );

    function key(e){ const k=e.key.toLowerCase(); if(k==='arrowup'||k==='w') dir={x:0,y:-1}; if(k==='arrowdown'||k==='s') dir={x:0,y:1}; if(k==='arrowleft'||k==='a') dir={x:-1,y:0}; if(k==='arrowright'||k==='d') dir={x:1,y:0}; }
    window.addEventListener('keydown',key);
    draw();
    return ()=>{ clearInterval(interval); window.removeEventListener('keydown',key); };
  },[page]);

  function speedFromHours(h){ // playful mapping: more hours -> more 'distraction' -> faster game
    return Math.min(10, Math.max(1, Math.round(h/2)));
  }

  return (
    <div className="pc-container">
      <style dangerouslySetInnerHTML={{__html:styles}} />
      <div className="pc-card">
        <div className="pc-left">
          <h1>🌱 CarbonWise — Grow a Plant with Your Good Choices</h1>
          <p className="small">Adjust your phone habits, play the mini-game, water the plant — watch it grow as your contribution increases.</p>

          {page===1 && (
            <div style={{marginTop:16}}>
              <h2>Quick intro</h2>
              <p className='muted'>This tool turns awareness into action: reduce phone use, charge smart, play the game — and your plant grows.</p>
              <div style={{marginTop:12}} className='row'>
                <button className='btn' onClick={()=>setPage(2)}>Start →</button>
              </div>
            </div>
          )}

          {page===2 && (
            <div style={{marginTop:12}}>
              <h2>Phone behaviour</h2>
              <label className='small'>How many times do you unlock the phone per day? <span className='value'>{timesUsed}</span></label>
              <input type='range' min='5' max='150' step='5' value={timesUsed} onChange={e=>setTimesUsed(Number(e.target.value))} />

              <label className='small' style={{marginTop:10}}>Hours of active use per day: <span className='value'>{hours}</span></label>
              <input type='range' min='1' max='12' step='1' value={hours} onChange={e=>setHours(Number(e.target.value))} />

              <label className='small' style={{marginTop:10}}>Charging behaviour</label>
              <div className='row' style={{marginTop:6}}>
                <button className={charging===1?'btn':'btn-ghost'} onClick={()=>setCharging(1)}>Smart</button>
                <button className={charging===2?'btn':'btn-ghost'} onClick={()=>setCharging(2)}>Normal</button>
                <button className={charging===3?'btn':'btn-ghost'} onClick={()=>setCharging(3)}>Overnight</button>
              </div>

              <div style={{marginTop:12}} className='row'>
                <button className='btn-ghost' onClick={()=>setPage(1)}>Back</button>
                <button className='btn' onClick={()=>setPage(3)}>See Plant →</button>
              </div>
            </div>
          )}

          {page===3 && (
            <div style={{marginTop:12}}>
              <h2>Your Plant</h2>
              <div className='plant-wrap'>
                <div className='plant-stage' aria-hidden>
                  {/* SVG plant - growth controlled by growth state (0..100) */}
                  <svg className='leaf' viewBox='0 0 200 260' xmlns='http://www.w3.org/2000/svg'>
                    <defs>
                      <linearGradient id='g1' x1='0' x2='0' y1='0' y2='1'>
                        <stop offset='0%' stopColor='#a7f3d0' />
                        <stop offset='100%' stopColor='#059669' />
                      </linearGradient>
                    </defs>

                    {/* soil */}
                    <rect x='30' y='220' width='140' height='26' rx='6' fill='#7c5a3a' />

                    {/* stem - grows upward */}
                    <rect x='96' y={220 - (growth*0.9)} width='8' height={growth*0.9} rx='4' fill='#14532d' />

                    {/* leaves - appear gradually based on growth */}
                    <g opacity={Math.min(1, growth/20)} transform={'translate(0,'+(20 - growth*0.1)+')'}>
                      <path d='M100 160 C60 150 40 120 70 100 C90 85 110 90 100 110' fill='url(#g1)' />
                    </g>

                    <g opacity={Math.min(1, (growth-20)/30)} transform={'translate(0,'+(10 - growth*0.08)+')'}>
                      <path d='M104 140 C150 130 170 100 140 80 C120 65 100 72 104 92' fill='url(#g1)' />
                    </g>

                    <g opacity={Math.min(1, (growth-50)/40)} transform={'translate(0,'+(0 - growth*0.06)+')'}>
                      <path d='M96 120 C70 110 50 80 80 60 C100 45 116 52 96 72' fill='url(#g1)' />
                    </g>

                    {/* bud / flower - appears near 80% */}
                    <g opacity={growth>80? (growth-80)/20 : 0} transform={'translate(0,'+(-growth*0.03)+')'}>
                      <circle cx='100' cy={40 - (growth*0.02)} r={6 + growth*0.06} fill='#f97316' />
                    </g>
                  </svg>
                </div>

                <div className='stats'>
                  <div className='muted small'>Growth: <strong>{growth}%</strong></div>
                  <div className='muted small'>Daily CO₂ (est): {dailyEmission.toFixed(2)} kg</div>
                </div>

                <div style={{marginTop:12}} className='controls'>
                  <div className='row'>
                    <button className='btn' onClick={()=>{ setWaterCount(w=>w+1); }}>
                      Water Plant (+5 growth)
                    </button>
                    <button className='btn-ghost' onClick={()=>{ setSnakeScore(s=>Math.max(0,s-10)); }}>
                      Convert 10 game points to water
                    </button>
                  </div>

                  <div className='row' style={{marginTop:8}}>
                    <button className='btn-ghost' onClick={()=>setPage(2)}>Back</button>
                    <button className='btn' onClick={()=>setPage(4)}>Play Mini-Game →</button>
                  </div>
                </div>

              </div>
            </div>
          )}

          {page===4 && (
            <div style={{marginTop:12}}>
              <h2>Mini-Game</h2>
              <p className='small muted'>Eat apples to score points. Points help grow your plant.</p>
              <canvas ref={canvasRef} width={300} height={300} style={{border:'1px solid #e6f3ea',borderRadius:8,background:'#f6fffb'}}></canvas>

              <div style={{marginTop:10}} className='row'>
                <button className='btn' onClick={()=>{ /* restart game by toggling page to init useEffect */ setSnakeScore(0); setPage(4); }}>
                  Restart
                </button>
                <button className='btn-ghost' onClick={()=>setPage(3)}>Back to Plant</button>
              </div>

              <div style={{marginTop:10}} className='muted'>Game Score: {snakeScore}</div>
            </div>
          )}

        </div>

        <div className='pc-right'>
          <h2>Overview</h2>
          <p className='small muted'>Your choices and playtime are converted into green points which grow the plant. Watering and trading game points both help.</p>

          <div style={{marginTop:12}}>
            <div className='small muted'>Yearly CO₂ est:</div>
            <div className='value'>{yearlyEmission.toFixed(1)} kg</div>
          </div>

          <div style={{marginTop:12}}>
            <div className='small muted'>Snake Score:</div>
            <div className='value'>{snakeScore}</div>
          </div>

          <div style={{marginTop:12}}>
            <div className='small muted'>Water Actions:</div>
            <div className='value'>{waterCount}</div>
          </div>

          <div style={{marginTop:22}}>
            <div className='small muted'>Quick actions</div>
            <div style={{marginTop:8}} className='row'>
              <button className='btn' onClick={()=>{ setTimesUsed( Math.max(5, timesUsed-5) ); }}>Use Less (-5)</button>
              <button className='btn-ghost' onClick={()=>{ setHours(Math.max(1, hours-1)); }}>Shorter (-1h)</button>
            </div>

            <div style={{marginTop:10}} className='row'>
              <button className='btn' onClick={()=>{ setCharging(1); }}>Set Smart Charge</button>
              <button className='btn-ghost' onClick={()=>{ setCharging(3); }}>Set Overnight</button>
            </div>

            <div style={{marginTop:14}}>
              <button className='btn' onClick={()=>setPage(3)}>Go to Plant</button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
