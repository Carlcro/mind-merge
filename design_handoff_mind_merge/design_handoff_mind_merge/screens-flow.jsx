/* screens-flow.jsx */

const Storyboard = () => (
  <div style={{height:'100%', background:'var(--navy-800)', borderRadius:18, padding:'24px 20px', display:'flex', flexDirection:'column', gap:18, overflow:'hidden', position:'relative'}}>
    <Orb size={200} color="pink" style={{top:'-30%', right:'-20%', opacity:0.25}}/>
    <div style={{position:'relative', zIndex:2}}>
      <div className="eyebrow" style={{color:'var(--pink-300)'}}>game flow</div>
      <h2 className="display" style={{fontSize:32, margin:'4px 0 0'}}>
        from <span className="display-italic" style={{color:'var(--pink-400)', fontSize:42}}>two</span> to <span className="display-italic" style={{color:'var(--pink-400)', fontSize:42}}>one!</span>
      </h2>
    </div>
    <div style={{display:'flex', gap:14, position:'relative', zIndex:2}}>
      {[
        {label:'01 · pick a friend', state:'apart'},
        {label:'02 · seed words', state:'apart'},
        {label:'03 · guess between', state:'close'},
        {label:'04 · merged!', state:'merged'},
      ].map((s,i) =>
        <div key={i} style={{flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:10}}>
          <div className="eyebrow" style={{fontSize:10}}>{s.label}</div>
          <div style={{display:'flex',alignItems:'center',justifyContent:'center', height:80}}>
            <Halves size={56} state={s.state}/>
          </div>
        </div>
      )}
    </div>
  </div>
);

const BrainMergeAnim = () => {
  const [state, setState] = React.useState('apart');
  React.useEffect(() => {
    const seq = ['apart','close','merged'];
    let i = 0;
    const id = setInterval(() => { i = (i+1) % seq.length; setState(seq[i]); }, 1400);
    return () => clearInterval(id);
  }, []);
  return (
    <div style={{width:'100%', height:'100%', background:'var(--navy-800)', borderRadius:18, display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center', gap:22, padding:24, position:'relative', overflow:'hidden'}}>
      <Orb size={220} color="pink" style={{top:'-10%', left:'-20%', opacity:0.35}}/>
      <Orb size={220} color="lilac" style={{bottom:'-10%', right:'-20%', opacity:0.35}}/>
      <div style={{position:'relative', zIndex:2}}>
        <Halves size={120} state={state}/>
      </div>
      <div style={{textAlign:'center', position:'relative', zIndex:2}}>
        <div className="eyebrow" style={{color:'var(--pink-300)'}}>state · {state}</div>
        <div className="display" style={{fontSize:26, marginTop:6, color:'var(--paper)'}}>
          {state === 'apart' ? 'two minds' : state === 'close' ? 'reaching…' : <span className="display-italic" style={{color:'var(--pink-400)', fontSize:34}}>merged!</span>}
        </div>
      </div>
    </div>
  );
};

const PaletteCard = () => (
  <div style={{height:'100%', background:'var(--navy-800)', borderRadius:18, padding:24, display:'flex', flexDirection:'column', gap:14, overflow:'hidden'}}>
    <div className="eyebrow">type & color</div>
    <h2 className="display" style={{fontSize:30, margin:0, lineHeight:0.95}}>
      <span className="display-italic" style={{color:'var(--pink-400)', fontSize:38}}>dynapuff</span><br/>
      meets nunito.
    </h2>
    <div style={{height:1.5, background:'var(--line)', margin:'4px 0'}}/>
    <div style={{display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:6}}>
      {[
        ['#0c0f24','navy 950'],
        ['#141833','navy 900'],
        ['#1f2547','navy 800'],
        ['#2a3158','navy 700'],
        ['#f8d6db','pink 300'],
        ['#f1c5cb','pink 400'],
        ['#ea9da7','pink 500'],
        ['#b9b8e0','lilac 400'],
      ].map(([c,l]) =>
        <div key={c} style={{textAlign:'center'}}>
          <div style={{height:36, borderRadius:10, background:c, border:'2px solid rgba(255,255,255,0.1)'}}/>
          <div style={{fontSize:10, fontWeight:700, color:'var(--text-dim)', marginTop:5, fontFamily:'var(--mono)'}}>{l}</div>
        </div>
      )}
    </div>
    <div style={{marginTop:'auto', fontSize:12, fontWeight:600, color:'var(--text-dim)', lineHeight:1.5}}>
      navy holds the void. pink is the warmth of merging. lilac is the other mind reaching back.
    </div>
  </div>
);

Object.assign(window, { Storyboard, BrainMergeAnim, PaletteCard });
