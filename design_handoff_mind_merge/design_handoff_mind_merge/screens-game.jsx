/* screens-game.jsx — game flow (cartoony) */

const NewGameA = () => (
  <Phone>
    <div style={{position:'relative', zIndex:5, height:'100%', display:'flex', flexDirection:'column', padding:'14px 22px 22px'}}>
      <div style={{display:'flex',alignItems:'center',gap:14}}>
        <span style={{fontSize:24, color:'var(--text-dim)'}}>←</span>
        <span className="eyebrow">new game</span>
      </div>
      <h1 className="display" style={{fontSize:38, margin:'18px 0 4px'}}>
        merge <span className="display-italic" style={{color:'var(--pink-400)', fontSize:48}}>with…</span>
      </h1>
      <input className="surf" placeholder="search friends" style={{width:'100%', padding:'14px 18px', fontSize:14, fontWeight:700, color:'var(--paper)', fontFamily:'var(--sans)', outline:'none', marginTop:18, marginBottom:6, border:'2px solid var(--line)'}}/>
      <div style={{flex:1, overflow:'hidden', display:'flex', flexDirection:'column', gap:4, marginTop:6}}>
        {['Emil','Johanna','Carl','Maja','Oskar','Astrid'].map((n,i) => (
          <div key={n} style={{
            display:'flex', alignItems:'center', gap:14, padding:'12px 12px',
            borderRadius:16,
            background: i===2 ? 'rgba(241,197,203,0.14)' : 'transparent',
            border: i===2 ? '2px solid var(--pink-400)' : '2px solid transparent',
          }}>
            <Avatar name={n} tone={['pink','lilac','cream','pink','lilac','cream'][i]} size={42}/>
            <div style={{flex:1}}>
              <div style={{fontWeight:800, fontSize:16}}>{n}</div>
              <div style={{fontSize:12, fontWeight:600, color:'var(--text-dim)'}}>{i===2 ? 'last merged · butter' : 'never played'}</div>
            </div>
            {i===2 && <span style={{fontSize:22}}>✓</span>}
          </div>
        ))}
      </div>
      <button className="btn btn-primary btn-large">start with Carl →</button>
    </div>
  </Phone>
);

const FirstWordA = () => (
  <Phone>
    <Orb size={260} color="pink" style={{top:'-20%', left:'-30%', opacity:0.45}}/>
    <Orb size={220} color="lilac" style={{bottom:'-10%', right:'-30%', opacity:0.4}}/>
    <div style={{position:'relative', zIndex:5, height:'100%', display:'flex', flexDirection:'column', padding:'14px 22px 22px'}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <span style={{fontSize:24, color:'var(--text-dim)'}}>✕</span>
        <span className="eyebrow">round 01</span>
      </div>
      <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:14, margin:'24px 0 6px'}}>
        <Avatar name="Carl" tone="lilac" size={40}/>
        <span className="display-italic" style={{fontSize:22, color:'var(--text-dim)'}}>×</span>
        <Avatar name="You" tone="pink" size={40}/>
      </div>
      <div style={{textAlign:'center'}}>
        <div className="eyebrow">carl × you</div>
      </div>
      <div style={{flex:1, display:'flex', flexDirection:'column', justifyContent:'center', alignItems:'center', textAlign:'center', gap:28}}>
        <h1 className="display" style={{margin:0, fontSize:40}}>
          write the<br/><span className="display-italic" style={{color:'var(--pink-400)', fontSize:54}}>first word!</span>
        </h1>
        <div style={{width:'100%', borderBottom:'3px solid var(--pink-400)', paddingBottom:14}}>
          <span className="display-italic" style={{fontSize:42, color:'var(--paper)'}}>octopus</span>
          <span style={{display:'inline-block', width:3, height:36, background:'var(--pink-400)', verticalAlign:'middle', marginLeft:4}}/>
        </div>
        <p style={{margin:0, fontSize:13, fontWeight:600, color:'var(--text-dim)', maxWidth:240, lineHeight:1.5}}>
          any word — don't think too hard 🙃
        </p>
      </div>
      <button className="btn btn-primary btn-large">submit →</button>
    </div>
  </Phone>
);

const GameA = () => (
  <Phone>
    <Orb size={180} color="pink" style={{top:'30%', right:'-50%', opacity:0.25}}/>
    <div style={{position:'relative', zIndex:5, height:'100%', display:'flex', flexDirection:'column', padding:'14px 22px 22px'}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between', marginBottom:14}}>
        <span style={{fontSize:24, color:'var(--text-dim)'}}>←</span>
        <div style={{display:'flex',alignItems:'center',gap:6}}>
          <Avatar name="Carl" tone="lilac" size={26}/>
          <span style={{fontSize:14, fontWeight:700}}>Carl × you</span>
        </div>
        <span className="chip">end</span>
      </div>
      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:18}}>
        <span className="eyebrow">round</span>
        <span className="display" style={{fontSize:32}}>05</span>
        <div style={{flex:1, display:'flex', gap:4, marginLeft:8}}>
          {[1,2,3,4,5].map(n =>
            <div key={n} style={{flex:1, height:5, borderRadius:3, background: n<=4?'var(--lilac-400)':'var(--pink-400)', opacity: n===5?1:0.4}}/>
          )}
        </div>
      </div>
      <div style={{flex:1, overflow:'hidden', display:'flex', flexDirection:'column', gap:10}}>
        {[
          {l:'heroin', r:'yxa'},
          {l:'farligt', r:'stark'},
          {l:'skada', r:'björn'},
          {l:'swipe', r:'sår'},
        ].map((r,i) => (
          <div key={i} style={{display:'flex', alignItems:'center', gap:8, opacity: 0.4 + i*0.08}}>
            <Word size={20} color="var(--lilac-300)">{r.l}</Word>
            <div style={{flex:1, height:1.5, background:'var(--line)', borderRadius:1}}/>
            <span style={{fontSize:10, fontWeight:800, color:'var(--text-faint)', fontFamily:'var(--mono)'}}>0{i+1}</span>
            <div style={{flex:1, height:1.5, background:'var(--line)', borderRadius:1}}/>
            <Word size={20} color="var(--pink-300)">{r.r}</Word>
          </div>
        ))}
        <div className="sticker" style={{padding:'18px 16px', marginTop:8, background:'rgba(241,197,203,0.08)', borderColor:'var(--pink-400)', boxShadow:'3px 3px 0 var(--pink-400)', transform:'rotate(-0.5deg)'}}>
          <div className="eyebrow" style={{color:'var(--pink-300)', textAlign:'center', marginBottom:12}}>find what's between!</div>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}>
            <div style={{textAlign:'center', flex:1}}>
              <div className="eyebrow" style={{fontSize:9, marginBottom:4}}>carl</div>
              <Word size={26} color="var(--lilac-300)">aoe</Word>
            </div>
            <Halves size={44} state="close"/>
            <div style={{textAlign:'center', flex:1}}>
              <div className="eyebrow" style={{fontSize:9, marginBottom:4}}>you</div>
              <Word size={26} color="var(--pink-300)">blod</Word>
            </div>
          </div>
        </div>
      </div>
      <div style={{marginTop:14}}>
        <div style={{padding:'14px 4px', borderBottom:'3px solid var(--pink-400)', display:'flex', alignItems:'center', gap:8}}>
          <span className="display-italic" style={{fontSize:30, color:'var(--paper)'}}>blood</span>
          <span style={{display:'inline-block', width:3, height:28, background:'var(--pink-400)'}}/>
          <div style={{flex:1}}/>
          <span style={{fontSize:12, fontWeight:700, color:'var(--text-dim)'}}>waiting · carl</span>
        </div>
        <button className="btn btn-primary" style={{width:'100%', marginTop:14}}>guess →</button>
      </div>
    </div>
  </Phone>
);

const GameB = () => (
  <Phone>
    <div style={{position:'absolute', inset:0, display:'flex'}}>
      <div style={{flex:1, background:'rgba(185,184,224,0.1)'}}/>
      <div style={{flex:1, background:'rgba(241,197,203,0.08)'}}/>
    </div>
    <div style={{position:'absolute', top:0, bottom:0, left:'50%', width:1.5, background:'var(--line)', zIndex:2}}/>
    <div style={{position:'relative', zIndex:5, height:'100%', display:'flex', flexDirection:'column', padding:'14px 18px 18px'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <span style={{fontSize:22, color:'var(--text-dim)'}}>←</span>
        <span className="display" style={{fontSize:24}}>round <span className="display-italic" style={{color:'var(--pink-400)', fontSize:30}}>5</span></span>
        <span className="chip">end</span>
      </div>
      <div style={{display:'flex', flex:1, marginTop:18, gap:14}}>
        <div style={{flex:1, display:'flex', flexDirection:'column'}}>
          <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:10}}>
            <Avatar name="Carl" tone="lilac" size={28}/>
            <span style={{fontWeight:800, fontSize:14}}>carl</span>
          </div>
          <div style={{display:'flex', flexDirection:'column', gap:14, flex:1}}>
            {['heroin','farligt','skada','swipe'].map((w,i) =>
              <Word key={w} size={22} color={`rgba(214,213,236,${0.35 + i*0.15})`}>{w}</Word>
            )}
            <Word size={28} color="var(--lilac-300)">aoe</Word>
          </div>
        </div>
        <div style={{flex:1, display:'flex', flexDirection:'column', alignItems:'flex-end'}}>
          <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:10}}>
            <span style={{fontWeight:800, fontSize:14}}>you</span>
            <Avatar name="You" tone="pink" size={28}/>
          </div>
          <div style={{display:'flex', flexDirection:'column', gap:14, flex:1, alignItems:'flex-end'}}>
            {['yxa','stark','björn','sår'].map((w,i) =>
              <Word key={w} size={22} color={`rgba(248,214,219,${0.35 + i*0.15})`}>{w}</Word>
            )}
            <Word size={28} color="var(--pink-300)">blod</Word>
          </div>
        </div>
      </div>
      <div style={{margin:'14px -18px 0', padding:'14px 18px 0', borderTop:'1.5px solid var(--line)'}}>
        <div className="eyebrow" style={{textAlign:'center', marginBottom:8, color:'var(--pink-300)'}}>your guess</div>
        <input style={{width:'100%', background:'transparent', border:'none', borderBottom:'3px solid var(--pink-400)', padding:'8px 0', fontFamily:'var(--hand)', fontSize:30, color:'var(--paper)', outline:'none', textAlign:'center'}} placeholder="…" defaultValue="blood"/>
        <button className="btn btn-primary" style={{width:'100%', marginTop:14}}>guess →</button>
      </div>
    </div>
  </Phone>
);

const WinA = () => (
  <Phone>
    <Orb size={320} color="pink" style={{top:'10%', left:'-40%', opacity:0.55}}/>
    <Orb size={300} color="lilac" style={{top:'10%', right:'-40%', opacity:0.5}}/>
    <div className="grain"/>
    <div style={{position:'relative', zIndex:5, height:'100%', display:'flex', flexDirection:'column', padding:'14px 22px 22px'}}>
      <div style={{display:'flex',justifyContent:'flex-end'}}>
        <span style={{fontSize:24, color:'var(--text-dim)'}}>✕</span>
      </div>
      <div style={{flex:1, display:'flex', flexDirection:'column', justifyContent:'center', alignItems:'center', gap:24, textAlign:'center'}}>
        <div className="bounce">
          <Halves size={140} state="merged"/>
        </div>
        <div>
          <div className="eyebrow" style={{color:'var(--pink-300)', marginBottom:10}}>you merged!</div>
          <h1 className="display-italic" style={{fontSize:80, margin:0, lineHeight:0.95, color:'var(--pink-400)'}}>
            death!
          </h1>
        </div>
        <div style={{display:'flex', gap:18, fontFamily:'var(--mono)', fontSize:13, fontWeight:700, color:'var(--text-dim)'}}>
          <span>06 rounds</span>
          <span>·</span>
          <span>4m 12s</span>
        </div>
      </div>
      <div style={{display:'flex', gap:10}}>
        <button className="btn btn-ghost" style={{flex:1}}>see path</button>
        <button className="btn btn-primary" style={{flex:1.4}}>play again</button>
      </div>
    </div>
  </Phone>
);

const WinB = () => (
  <Phone>
    <div style={{position:'relative', zIndex:5, height:'100%', display:'flex', flexDirection:'column', padding:'14px 22px 22px'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center', marginBottom:8}}>
        <span style={{fontSize:24, color:'var(--text-dim)'}}>←</span>
        <Halves size={32} state="merged"/>
        <span className="chip">share</span>
      </div>
      <div style={{textAlign:'center', margin:'10px 0 24px'}}>
        <div className="eyebrow" style={{color:'var(--pink-300)'}}>merged in 6 rounds</div>
        <h1 className="display-italic" style={{fontSize:54, margin:'8px 0 0', color:'var(--pink-400)'}}>
          death!
        </h1>
      </div>
      <div className="eyebrow" style={{marginBottom:8}}>the path</div>
      <div style={{flex:1, overflow:'hidden', display:'flex', flexDirection:'column', gap:4}}>
        {[
          {l:'heroin', r:'yxa'},
          {l:'farligt', r:'stark'},
          {l:'skada', r:'björn'},
          {l:'swipe', r:'sår'},
          {l:'aoe', r:'blod'},
          {l:'death', r:'death', merged:true},
        ].map((r,i) => (
          <div key={i} style={{display:'flex', alignItems:'center', gap:10, padding:'9px 0'}}>
            <span style={{fontSize:11, fontWeight:800, color:'var(--text-faint)', fontFamily:'var(--mono)', width:20}}>0{i+1}</span>
            <Word size={20} color={r.merged?'var(--pink-300)':'var(--lilac-300)'}>{r.l}</Word>
            <div style={{flex:1, height:0, borderTop: r.merged?'3px solid var(--pink-400)':'1.5px dashed var(--line)'}}/>
            {r.merged ? <span style={{fontSize:16}}>✦</span> : null}
            <div style={{flex:1, height:0, borderTop: r.merged?'3px solid var(--pink-400)':'1.5px dashed var(--line)'}}/>
            <Word size={20} color={r.merged?'var(--pink-300)':'var(--lilac-300)'}>{r.r}</Word>
          </div>
        ))}
      </div>
    </div>
  </Phone>
);

const HistoryA = () => (
  <Phone>
    <div style={{position:'relative', zIndex:5, height:'100%', display:'flex', flexDirection:'column', padding:'14px 22px 22px'}}>
      <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:18}}>
        <span style={{fontSize:24, color:'var(--text-dim)'}}>←</span>
        <span className="eyebrow">history</span>
        <span style={{fontSize:20, color:'var(--text-dim)'}}>⌕</span>
      </div>
      <div style={{display:'flex', gap:8, marginBottom:14}}>
        <span className="chip" style={{background:'var(--pink-400)', color:'var(--navy-900)', borderColor:'var(--pink-400)'}}>all · 23</span>
        <span className="chip">merged · 18</span>
        <span className="chip">ended · 5</span>
      </div>
      <div style={{flex:1, overflow:'hidden', display:'flex', flexDirection:'column'}}>
        {[
          {who:'Carl', word:'death', rounds:6, ago:'today', kind:'merge', tone:'pink'},
          {who:'Maja', word:'butter', rounds:4, ago:'mon', kind:'merge', tone:'lilac'},
          {who:'Emil', word:'forest', rounds:9, ago:'24/4', kind:'merge', tone:'cream'},
          {who:'Oskar', word:'silence', rounds:3, ago:'22/4', kind:'merge', tone:'pink'},
          {who:'Johanna', word:null, rounds:12, ago:'20/4', kind:'ended', tone:'lilac'},
        ].map((g,i) => (
          <React.Fragment key={i}>
            <div style={{display:'flex', alignItems:'center', gap:14, padding:'14px 0'}}>
              <Avatar name={g.who} tone={g.tone} size={40}/>
              <div style={{flex:1, minWidth:0}}>
                <div style={{display:'flex',alignItems:'baseline',gap:8}}>
                  <span style={{fontWeight:800, fontSize:15}}>{g.who}</span>
                  <span style={{fontSize:11, fontWeight:700, color:'var(--text-faint)', fontFamily:'var(--mono)'}}>{g.ago}</span>
                </div>
                <div style={{fontSize:12, fontWeight:600, color:'var(--text-dim)', marginTop:2}}>
                  {g.rounds} rounds · {g.kind === 'merge' ? 'merged 🎉' : 'ended early'}
                </div>
              </div>
              {g.word ? (
                <Word size={24} color="var(--pink-300)">{g.word}</Word>
              ) : (
                <span style={{fontSize:14, color:'var(--text-faint)'}}>—</span>
              )}
            </div>
            {i < 4 && <hr className="hr"/>}
          </React.Fragment>
        ))}
      </div>
    </div>
  </Phone>
);

const FriendProfile = () => (
  <Phone>
    <Orb size={240} color="pink" style={{top:'-15%', left:'-30%', opacity:0.4}}/>
    <div style={{position:'relative', zIndex:5, height:'100%', display:'flex', flexDirection:'column', padding:'14px 22px 22px'}}>
      <div style={{display:'flex', alignItems:'center', justifyContent:'space-between'}}>
        <span style={{fontSize:24, color:'var(--text-dim)'}}>←</span>
        <span style={{fontSize:20, color:'var(--text-dim)'}}>···</span>
      </div>
      <div style={{display:'flex', flexDirection:'column', alignItems:'center', gap:8, marginTop:18}}>
        <Avatar name="Emil" tone="pink" size={92}/>
        <h1 className="display-italic" style={{fontSize:48, margin:'10px 0 0', color:'var(--paper)'}}>
          Emil
        </h1>
        <div className="eyebrow">14 games · 11 merges</div>
      </div>
      <div style={{display:'flex', gap:8, marginTop:24}}>
        {[
          {n:'14', l:'games'},
          {n:'11', l:'merged'},
          {n:'5.2', l:'avg rounds'},
        ].map((s,i) =>
          <div key={s.l} className="sticker" style={{flex:1, textAlign:'center', padding:'14px 6px', background:'var(--navy-700)', borderColor:'var(--pink-400)', boxShadow:'3px 3px 0 var(--pink-400)', transform:`rotate(${(i-1)*1.2}deg)`}}>
            <div className="display" style={{fontSize:30, color:'var(--pink-300)'}}>{s.n}</div>
            <div className="eyebrow" style={{marginTop:4, fontSize:10}}>{s.l}</div>
          </div>
        )}
      </div>
      <div className="eyebrow" style={{margin:'24px 0 10px'}}>recent merges</div>
      <div style={{flex:1, display:'flex', flexDirection:'column', gap:6}}>
        {[
          {w:'death', r:6},
          {w:'forest', r:9},
          {w:'butter', r:4},
        ].map(m =>
          <div key={m.w} style={{display:'flex',alignItems:'center', padding:'10px 0', borderBottom:'1.5px solid var(--line)'}}>
            <Word size={24}>{m.w}</Word>
            <div style={{flex:1}}/>
            <span style={{fontSize:12, fontWeight:700, color:'var(--text-dim)', fontFamily:'var(--mono)'}}>{m.r} rounds</span>
          </div>
        )}
      </div>
      <button className="btn btn-primary btn-large">+ new game</button>
    </div>
  </Phone>
);

Object.assign(window, { NewGameA, FirstWordA, GameA, GameB, WinA, WinB, HistoryA, FriendProfile });
