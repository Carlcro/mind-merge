/* screens-home.jsx — Home / friends list (cartoony) */

const HomeA = () => (
  <Phone>
    <Orb size={200} color="pink" style={{top:'-10%', right:'-40%', opacity:0.4}}/>
    <div style={{position:'relative', zIndex:5, height:'100%', display:'flex', flexDirection:'column', padding:'12px 22px 24px'}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between', marginBottom:18}}>
        <div>
          <div className="eyebrow">tuesday</div>
          <div className="display" style={{fontSize:32, marginTop:2}}>
            hi <span className="display-italic" style={{color:'var(--pink-400)', fontSize:42, display:'inline-block', transform:'rotate(-4deg)'}}>robin!</span>
          </div>
        </div>
        <Avatar name="Robin" tone="cream" size={44}/>
      </div>
      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:10}}>
        <span className="pulse"/>
        <span className="eyebrow" style={{color:'var(--pink-300)'}}>your turn · 2</span>
      </div>
      <div className="sticker sticker-pink" style={{padding:'18px', marginBottom:14, transform:'rotate(-1deg)'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:14}}>
          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <Avatar name="Emil" tone="cream"/>
            <div>
              <div style={{fontWeight:800, fontSize:16, color:'var(--navy-900)'}}>Emil</div>
              <div style={{fontSize:12, fontWeight:700, color:'rgba(12,15,36,0.55)'}}>round 4</div>
            </div>
          </div>
          <span style={{fontSize:24}}>👉</span>
        </div>
        <div style={{display:'flex',alignItems:'baseline',justifyContent:'center',gap:14, padding:'4px 0'}}>
          <Word size={28} color="var(--navy-900)">farligt</Word>
          <span style={{color:'var(--navy-900)',fontSize:20, opacity:0.4}}>·</span>
          <Word size={28} color="var(--navy-900)">skada</Word>
        </div>
      </div>
      <div className="sticker" style={{padding:'14px 16px', marginBottom:18, display:'flex', alignItems:'center', gap:12, background:'var(--navy-700)', borderColor:'var(--lilac-400)', boxShadow:'3px 3px 0 var(--lilac-400)', transform:'rotate(0.5deg)'}}>
        <Avatar name="Johanna" tone="lilac" size={36}/>
        <div style={{flex:1}}>
          <div style={{fontWeight:800, fontSize:14}}>Johanna</div>
          <div style={{fontSize:12, fontWeight:600, color:'var(--text-dim)'}}>their turn · round 7</div>
        </div>
        <div style={{fontSize:20, color:'var(--text-faint)'}}>···</div>
      </div>
      <div className="eyebrow" style={{marginBottom:10}}>friends</div>
      <div style={{display:'flex', gap:14, overflowX:'auto'}}>
        {['Carl','Maja','Oskar','Astrid'].map((n,i) =>
          <div key={n} style={{display:'flex',flexDirection:'column',alignItems:'center',gap:6, flexShrink:0}}>
            <Avatar name={n} tone={i%2?'lilac':'pink'} size={50}/>
            <div style={{fontSize:12, fontWeight:700, color:'var(--text-dim)'}}>{n}</div>
          </div>
        )}
      </div>
      <div style={{flex:1}}/>
      <button className="btn btn-primary btn-large" style={{marginTop:18}}>+ start a game</button>
    </div>
  </Phone>
);

const HomeB = () => {
  const friends = [
    { name: 'Emil', last: 'farligt · skada', wait: 'your turn' },
    { name: 'Johanna', last: 'silence · mute', wait: 'their turn' },
    { name: 'Carl', last: '—', wait: 'idle' },
    { name: 'Maja', last: '—', wait: 'idle' },
    { name: 'Oskar', last: 'merged · death', wait: 'finished' },
  ];
  return (
  <Phone>
    <div style={{position:'relative', zIndex:5, height:'100%', display:'flex', flexDirection:'column', padding:'14px 22px 18px'}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between', marginBottom:16}}>
        <span className="eyebrow">friends · 12</span>
        <div style={{display:'flex', gap:8}}>
          <span className="chip">🔍</span>
          <span className="chip">+</span>
        </div>
      </div>
      <div style={{flex:1, overflow:'hidden', display:'flex', flexDirection:'column'}}>
        {friends.map((f,i) => (
          <React.Fragment key={f.name}>
            <div style={{padding:'14px 0', display:'flex', alignItems:'center', gap:14}}>
              <span style={{fontFamily:'var(--mono)', fontWeight:800, fontSize:13, color:'var(--text-faint)', width:22}}>{String(i+1).padStart(2,'0')}</span>
              <div style={{flex:1}}>
                <div className="display" style={{fontSize:26, color: f.wait==='idle'?'var(--text-dim)':'var(--paper)'}}>
                  {f.name}
                </div>
                <div style={{fontSize:12, fontWeight:600, color:'var(--text-faint)', marginTop:2, fontFamily:'var(--hand)'}}>
                  {f.last}
                </div>
              </div>
              {f.wait === 'your turn' && <span className="pulse"/>}
              {f.wait === 'their turn' && <span style={{width:9,height:9,borderRadius:'50%',background:'var(--lilac-400)',opacity:0.6}}/>}
            </div>
            {i < friends.length-1 && <hr className="hr"/>}
          </React.Fragment>
        ))}
      </div>
    </div>
  </Phone>
)};

const HomeC = () => (
  <Phone>
    <Orb size={300} color="lilac" style={{top:'10%', left:'-30%', opacity:0.3}}/>
    <Orb size={260} color="pink" style={{bottom:'5%', right:'-30%', opacity:0.35}}/>
    <div style={{position:'relative', zIndex:5, height:'100%', display:'flex', flexDirection:'column', padding:'14px 22px 22px'}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between', marginBottom:8}}>
        <Avatar name="Robin" tone="cream" size={36}/>
        <span style={{fontSize:20, color:'var(--text-dim)'}}>⚙</span>
      </div>
      <h1 className="display" style={{fontSize:36, margin:'14px 0 4px'}}>
        your <span className="display-italic" style={{color:'var(--pink-400)', fontSize:46}}>circle</span>
      </h1>
      <p style={{fontSize:14, fontWeight:600, color:'var(--text-dim)', margin:0}}>tap to merge minds</p>
      <div style={{flex:1, position:'relative', margin:'14px 0'}}>
        <div style={{position:'absolute', top:'50%', left:'50%', transform:'translate(-50%,-50%)', textAlign:'center'}}>
          <div className="bounce" style={{width:72,height:72,borderRadius:'50%',background:'var(--pink-400)',display:'flex',alignItems:'center',justifyContent:'center', boxShadow:'0 0 0 8px rgba(241,197,203,0.18), 0 4px 0 var(--pink-600)', border:'3px solid var(--navy-900)'}}>
            <span style={{fontFamily:'var(--hand)', fontSize:24, color:'var(--navy-900)'}}>you</span>
          </div>
        </div>
        {[
          {n:'Emil', x:18, y:18, tone:'pink', badge:true},
          {n:'Johanna', x:80, y:25, tone:'lilac'},
          {n:'Carl', x:16, y:62, tone:'cream'},
          {n:'Maja', x:82, y:60, tone:'lilac'},
          {n:'Oskar', x:48, y:90, tone:'pink'},
        ].map((f,i) =>
          <div key={f.n} className="float" style={{position:'absolute', top:`${f.y}%`, left:`${f.x}%`, transform:'translate(-50%,-50%)', textAlign:'center', animationDelay:`${i*0.3}s`}}>
            <div style={{position:'relative'}}>
              <Avatar name={f.n} tone={f.tone} size={48}/>
              {f.badge && <span className="pulse" style={{position:'absolute', top:-2, right:-2}}/>}
            </div>
            <div style={{fontSize:11, fontWeight:700, color:'var(--text-dim)', marginTop:5}}>{f.n}</div>
          </div>
        )}
      </div>
      <button className="btn btn-primary btn-large">+ new game</button>
    </div>
  </Phone>
);

Object.assign(window, { HomeA, HomeB, HomeC });
