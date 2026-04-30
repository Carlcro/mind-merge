/* screens-onboarding.jsx — Onboarding & Login (cartoony, playful) */

const OnboardA = () => {
  // One smooth, continuous motion driving Halves' progress (0..1).
  // Loop: hold apart → smooth ease to merged → long hold merged → quick fade reset.
  const [progress, setProgress] = React.useState(0);
  React.useEffect(() => {
    const APART_HOLD = 600;   // ms held fully apart
    const MERGE_DUR  = 1400;  // ms of continuous easing from apart→merged
    const MERGED_HOLD = 2200; // ms held fully merged (long, satisfying pause)
    const RESET_DUR  = 350;   // ms quick reset back to apart (under cover of opacity if needed; here just fast)
    const TOTAL = APART_HOLD + MERGE_DUR + MERGED_HOLD + RESET_DUR;
    // smooth easeInOutCubic — no overshoot, no stutter
    const easeInOut = (t) => t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;
    let raf;
    let start = performance.now();
    const tick = (now) => {
      const t = (now - start) % TOTAL;
      let p;
      if (t < APART_HOLD) {
        p = 0;
      } else if (t < APART_HOLD + MERGE_DUR) {
        const local = (t - APART_HOLD) / MERGE_DUR;
        p = easeInOut(local);
      } else if (t < APART_HOLD + MERGE_DUR + MERGED_HOLD) {
        p = 1;
      } else {
        const local = (t - APART_HOLD - MERGE_DUR - MERGED_HOLD) / RESET_DUR;
        p = 1 - easeInOut(local); // smooth ease back so the reset isn't a snap
      }
      setProgress(p);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
  <Phone>
    {/* atmospheric backdrop — static, never changes during the merge animation */}
    <Orb size={280} color="pink" style={{top:'-10%', left:'-30%', opacity:0.45}}/>
    <Orb size={240} color="lilac" style={{top:'8%', right:'-30%', opacity:0.4}}/>
    <Orb size={220} color="pink" style={{bottom:'-12%', right:'-20%', opacity:0.35}}/>
    <div className="grain"/>
    {/* main content */}
    <div style={{position:'relative', zIndex:5, height:'100%', display:'flex', flexDirection:'column', padding:'40px 28px 28px', textAlign:'center'}}>
      <div className="eyebrow" style={{color:'var(--lilac-300)'}}>✦ mind merge ✦</div>
      {/* hero brain animation */}
      <div style={{margin:'18px auto 6px', display:'flex', alignItems:'center', justifyContent:'center', height:130}}>
        <Halves size={120} progress={progress}/>
      </div>
      {/* tagline — properly spaced, no overlap */}
      <h1 className="display" style={{margin:'14px 0 0', color:'var(--paper)', lineHeight:1.05}}>
        <span style={{display:'block', fontSize:36}}>two minds.</span>
        <span style={{display:'block', height:8}}/>
        <span className="display-italic" style={{display:'inline-block', fontSize:54, color:'var(--pink-400)', transform:'rotate(-3deg)'}}>one word!</span>
      </h1>
      <p style={{margin:'18px auto 0', fontSize:14, fontWeight:600, color:'var(--text-dim)', maxWidth:240, lineHeight:1.5}}>
        a word game where you guess <em style={{fontFamily:'var(--hand)', fontStyle:'normal', fontSize:17, color:'var(--pink-300)'}}>together</em> — until you both land on the same one.
      </p>
      <div style={{flex:1}}/>
      <div style={{display:'flex', flexDirection:'column', gap:10}}>
        <button className="btn btn-primary btn-large">let's play →</button>
        <button className="btn" style={{background:'transparent', color:'var(--paper)', boxShadow:'none', fontWeight:700, opacity:0.7}}>I have an account</button>
      </div>
    </div>
  </Phone>
  );
};

const OnboardB = () => (
  <Phone>
    <Orb size={220} color="pink" style={{top:'-15%', right:'-30%', opacity:0.4}}/>
    <Orb size={180} color="lilac" style={{bottom:'-10%', left:'-25%', opacity:0.35}}/>
    <div style={{position:'relative', zIndex:5, height:'100%', display:'flex', flexDirection:'column', padding:'30px 28px 32px'}}>
      <div className="eyebrow">step 01</div>
      <h1 className="display" style={{margin:'14px 0 4px', fontSize:48, color:'var(--paper)'}}>
        hi again<span style={{color:'var(--pink-400)'}}>!</span>
      </h1>
      <div style={{flex:1, display:'flex', flexDirection:'column', gap:22, marginTop:34}}>
        <div>
          <div className="eyebrow" style={{marginBottom:8}}>email</div>
          <div style={{borderBottom:'2px solid rgba(255,255,255,0.2)', paddingBottom:8, fontFamily:'var(--sans)', fontWeight:700, fontSize:18, color:'var(--paper)'}}>robin@hey.com</div>
        </div>
        <div>
          <div className="eyebrow" style={{marginBottom:8}}>password</div>
          <div style={{borderBottom:'2px solid var(--pink-400)', paddingBottom:8, fontWeight:700, fontSize:22, color:'var(--paper)', letterSpacing:6}}>•••••••</div>
        </div>
      </div>
      <div style={{display:'flex', gap:10, alignItems:'center'}}>
        <button className="btn btn-primary" style={{flex:1}}>sign in</button>
        <span style={{fontSize:13, fontWeight:700, color:'var(--text-dim)'}}>forgot?</span>
      </div>
    </div>
  </Phone>
);

const OnboardC = () => (
  <Phone>
    <div className="grain"/>
    <Orb size={220} color="pink" style={{top:'10%', left:'-30%', opacity:0.3}}/>
    <div style={{position:'relative', zIndex:5, height:'100%', display:'flex', flexDirection:'column', padding:'30px 28px 28px'}}>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
        <span style={{fontSize:13, fontWeight:800, color:'var(--text-dim)', fontFamily:'var(--mono)'}}>02 / 03</span>
        <span style={{fontSize:13, fontWeight:700, color:'var(--text-dim)'}}>skip</span>
      </div>
      <div style={{flex:1, display:'flex', flexDirection:'column', justifyContent:'center', alignItems:'center', gap:36}}>
        <div className="bounce">
          <Halves size={140} state="close"/>
        </div>
        <div style={{textAlign:'center'}}>
          <h2 className="display" style={{margin:0, fontSize:36, color:'var(--paper)'}}>
            guess the word<br/>that lives <span className="display-italic" style={{color:'var(--pink-400)', fontSize:40}}>between!</span>
          </h2>
          <p style={{margin:'18px 0 0', fontSize:14, fontWeight:600, color:'var(--text-dim)', lineHeight:1.5, maxWidth:240, fontFamily:'var(--sans)'}}>
            both write at the same time. when your guesses match — you've merged!
          </p>
        </div>
      </div>
      <div style={{display:'flex', gap:6, justifyContent:'center', marginBottom:18}}>
        <span style={{width:20,height:6,borderRadius:3,background:'var(--text-faint)'}}/>
        <span style={{width:36,height:6,borderRadius:3,background:'var(--pink-400)'}}/>
        <span style={{width:20,height:6,borderRadius:3,background:'var(--text-faint)'}}/>
      </div>
      <button className="btn btn-primary">next</button>
    </div>
  </Phone>
);

const OnboardD = () => (
  <Phone>
    <Orb size={220} color="pink" style={{top:'10%', right:'-40%', opacity:0.4}}/>
    <div style={{position:'relative', zIndex:5, height:'100%', display:'flex', flexDirection:'column', padding:'30px 28px 28px'}}>
      <div className="eyebrow">last step</div>
      <h2 className="display" style={{margin:'14px 0 6px', fontSize:38, color:'var(--paper)'}}>
        what should<br/>we call you<span style={{color:'var(--pink-400)'}}>?</span>
      </h2>
      <div style={{marginTop:28, padding:'18px 0', borderBottom:'3px solid var(--pink-400)'}}>
        <span className="display-italic" style={{fontSize:42, color:'var(--paper)'}}>robin</span>
        <span style={{display:'inline-block', width:3, height:36, background:'var(--pink-400)', verticalAlign:'middle', marginLeft:4}}/>
      </div>
      <div style={{marginTop:14, fontSize:13, fontWeight:600, color:'var(--text-dim)'}}>your friends will see this name</div>
      <div style={{flex:1}}/>
      <div style={{display:'flex', flexWrap:'wrap', gap:8, marginBottom:18}}>
        {['🦊 fox','🌙 moon','🦌 deer','✨ ember','🌿 sage'].map(s =>
          <span key={s} className="chip">{s}</span>
        )}
      </div>
      <button className="btn btn-primary">enter →</button>
    </div>
  </Phone>
);

Object.assign(window, { OnboardA, OnboardB, OnboardC, OnboardD });
