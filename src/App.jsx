import { useEffect, useMemo, useState } from 'react'
import { titles } from './data/titles'
import './App.css'
import logo from './assets/logo.png'
import { supabase } from './supabase'
const VAPID='BA6X8_8-v9sPbaPHQS5STAH2kXShBQfd8ZXUqyKnv0Uj3JP2SRh872fUpzVrqphh4w_GU0_uoqLNi6ZACSIz2Gk'
const urlBase64ToUint8Array=s=>{const p='='.repeat((4-s.length%4)%4);const b=(s+p).replace(/-/g,'+').replace(/_/g,'/');const r=atob(b);return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))}

function App() {
  const [user, setUser] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [panel, setPanel] = useState('')
  const [theme, setTheme] = useState(localStorage.getItem('theme')||'dark')
  const [notify, setNotify] = useState(localStorage.getItem('notify')==='1')
  const [menu, setMenu] = useState(false)
  const [avatar, setAvatar] = useState('')
  const [username, setUsername] = useState('')
  const [search, setSearch] = useState('')
  const [pair,setPair]=useState('todas')
  const [section,setSection]=useState('tailandes')
  const [country,setCountry]=useState('todos')
const [type,setType]=useState([])
  const [year, setYear] = useState('todos')
  const [sort, setSort] = useState('relevancia')
  const [watched, setWatched] = useState(() => JSON.parse(localStorage.getItem('watched') || '{}'))
  const [selected, setSelected] = useState(null)
  const [status, setStatus] = useState(() => JSON.parse(localStorage.getItem('status') || '{}'))
  const [notes, setNotes] = useState(() => JSON.parse(localStorage.getItem('notes') || '{}'))
  const [ratings, setRatings] = useState(() => JSON.parse(localStorage.getItem('ratings') || '{}'))
  const [favs,setFavs]=useState(()=>JSON.parse(localStorage.getItem('favs')||'[]'))
  const [want,setWant]=useState(()=>JSON.parse(localStorage.getItem('want')||'[]'))
useEffect(()=>{ if(user&&!new URLSearchParams(location.search).get('user')&&Object.keys(watched).length) supabase.from('profiles').update({progress:{watched,status,ratings,notes,favs,want}}).eq('id',user.id).then(({error})=>{if(error)alert(error.message)}) },[watched,status,ratings,notes,favs,want,user])    
useEffect(()=>{if(user){const modo=(window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone)?'app':'web';const guardar=()=>supabase.from('profiles').update({modo,ultimo_acceso:new Date().toISOString()}).eq('id',user.id).select().then(({data,error})=>alert(error?error.message:'Modo: '+modo+' filas: '+(data?data.length:0)));guardar()}},[user])
  const filtered = useMemo(() => {
  const list = titles.filter(t =>
(t.name+' '+(t.titleEs||'')+' '+(t.pairing||'')+' '+(t.ship||'')).toLowerCase().includes(search.toLowerCase()) && type.every(c=>t.type===c||(status[`${t.name}-${t.year}`]||'Pendiente')===c||(c==='En emisión'&&t.airing)||(c==='Favoritas'&&favs.includes(`${t.name}-${t.year}`))||(c==='Quiero ver'&&want.includes(`${t.name}-${t.year}`))||(c==='Próximamente'&&(t.poster==='/proximamente.png'||['2027','Sin fecha','Cancelada'].includes(t.year)))) && (section==='tailandes'?(t.country||'Tailandia')==='Tailandia':(t.country||'Tailandia')!=='Tailandia')&& (country==='todos'||t.country===country)&& (year==='todos'||t.year===year)    && (pair==='todas'||t.ship===pair))
    if (sort==='az') return [...list].sort((a,b)=>a.name.localeCompare(b.name))
    if (sort==='za') return [...list].sort((a,b)=>b.name.localeCompare(a.name))
    if (sort==='fecha') return [...list].sort((a,b)=>(b.premiereDate||'').localeCompare(a.premiereDate||''))
    if (sort==='fecha-vieja') return [...list].sort((a,b)=>(a.premiereDate||'9999').localeCompare(b.premiereDate||'9999'))
    return list
  }, [search,type,year,status,sort,favs,want,pair,section,country])

  function toggleEpisode(title, episode) {
    const key = `${title.name}-${title.year}-${episode}`
    const next = { ...watched }
    if (watched[key]) {
      next[key] = false
    } else {
      Array.from({length:episode},(_,i)=>i+1).forEach(ep=>{ next[`${title.name}-${title.year}-${ep}`]=true })
    }
    setWatched(next)
    localStorage.setItem('watched', JSON.stringify(next))    
    if (title.episodes) {
      const seen = Array.from({length:title.episodes},(_,i)=>i+1).filter(ep=>next[`${title.name}-${title.year}-${ep}`]).length
      if (seen===title.episodes) saveStatus(title,'Vista')
      else if (seen>0) saveStatus(title,'Viendo')
    }
  }

  function rate(title, stars) {
    const key = `${title.name}-${title.year}`
    const next = { ...ratings, [key]: stars }
    setRatings(next)
    localStorage.setItem('ratings', JSON.stringify(next))
  }

    function saveStatus(title, value) {
    const key = `${title.name}-${title.year}`
    const next = { ...status, [key]: value }
    setStatus(next); localStorage.setItem('status', JSON.stringify(next))
    if (value === 'Vista' && title.episodes) {
      const nextWatched = { ...watched }
      Array.from({length:title.episodes},(_,i)=>i+1).forEach(ep=>{ nextWatched[`${key}-${ep}`]=true })
      setWatched(nextWatched); localStorage.setItem('watched', JSON.stringify(nextWatched))
    }
  }
  function saveNote(title, value) {
    const key = `${title.name}-${title.year}`
        const next = { ...notes, [key]: value }
    setNotes(next); localStorage.setItem('notes', JSON.stringify(next))
  }
  function airedNow(title) {
    if (!title.airedEpisodes) return null
    const base = new Date('2026-12-10T00:00:00')
    const weeks = Math.max(0, Math.floor((Date.now() - base) / (7*24*60*60*1000)))
    return Math.min(title.episodes || title.airedEpisodes, title.airedEpisodes + weeks)
  }
  function progress(title) {
    if (!title.episodes) return ''
    const seen = Array.from({length:title.episodes},(_,i)=>i+1).filter(ep=>watched[`${title.name}-${title.year}-${ep}`]).length
    return `${seen}/${title.episodes} vistos`
  }

useEffect(async () => { supabase.auth.getUser().then(async ({data}) => { setUser(data.user); if(data.user&&!new URLSearchParams(location.search).get('user')){ const {data:p}=await supabase.from('profiles').select('*').eq('id',data.user.id).single(); if(p){setUsername(p.username||''); setAvatar(p.avatar_url||''); if(p.progress&&Object.keys(p.progress).length){setWatched(p.progress.watched||{});setStatus(p.progress.status||{});setRatings(p.progress.ratings||{});setNotes(p.progress.notes||{});setFavs(p.progress.favs||[]);setWant(p.progress.want||[])}}} });const q=new URLSearchParams(location.search).get('user');if(q){const {data:p}=await supabase.from('profiles').select('*').eq('username',q).single();if(p&&p.progress){setWatched(p.progress.watched||{});setStatus(p.progress.status||{});setRatings(p.progress.ratings||{});setFavs(p.progress.favs||[]);setWant(p.progress.want||[])}} }, [])  
  async function signUp() {
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) return alert(error.message)
    if (data.user) await supabase.from('profiles').insert({ id: data.user.id, username, email })
    alert('Cuenta creada. Ya puedes iniciar sesión.')
  }
  async function signIn() {
    let loginEmail = email; if (!email.includes('@')) { const {data:p} = await supabase.from('profiles').select('email').eq('username', email).single(); loginEmail = p?.email || email } const { data, error } = await supabase.auth.signInWithPassword({ email: loginEmail, password })
    if (error) return alert(error.message)
    setUser(data.user); const {data:prof}=await supabase.from('profiles').select('*').eq('id',data.user.id).single(); if(prof){setUsername(prof.username||''); setAvatar(prof.avatar_url||'')} await supabase.from('profiles').upsert({id:data.user.id, username: username || 'Moniik_91', email:data.user.email})
  }
  async function uploadAvatar(e) {
    const file = e.target.files[0]; if (!file || !user) return
    const path = `${user.id}/${file.name}`
    const {error:upError}=await supabase.storage.from('avatars').upload(path, file, { upsert: true }); if(upError) return alert(upError.message)
    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    const {error:pError}=await supabase.from('profiles').upsert({ id: user.id, username, email:user.email, avatar_url: data.publicUrl }); if(pError) return alert(pError.message)
    setAvatar(data.publicUrl); alert('Foto guardada')
  }

  if (!user) return (<main className="app"><header className="header"><img src={logo} alt="My Raklist" /><div><h1>My Raklist</h1><p>Tu lista de GLs tailandeses</p></div></header><section className="auth-page"><input placeholder="Usuario (solo al crear cuenta)" value={username} onChange={e=>setUsername(e.target.value)} /><input placeholder="Correo o usuario" value={email} onChange={e=>setEmail(e.target.value)} /><input type={showPass?"text":"password"} placeholder="Contraseña" value={password} onChange={e=>setPassword(e.target.value)} /><button type="button" onClick={()=>setShowPass(!showPass)}>{showPass?"Ocultar":"Mostrar"} contraseña</button><button onClick={signUp}>Crear cuenta</button><button onClick={signIn}>Entrar</button></section></main>)
  return (
    <main className="app">
      <header className="header"><img src={logo} alt="My Raklist" /><div><h1>My Raklist</h1></div></header>
      {!new URLSearchParams(location.search).get('user')&&<section className="auth"><button onClick={()=>setMenu(!menu)}>{avatar && <img className="avatar small" src={avatar} alt="Perfil" />} {username || 'Mi perfil'} ▾</button>{menu && <div className="menu">{avatar && <img className="avatar" src={avatar} alt="Foto de perfil" />}<p>Hola, {username || 'Mi perfil'}</p><label className="change-photo">Cambiar foto<input type="file" accept="image/*" onChange={uploadAvatar} hidden /></label><button onClick={()=>setPanel('cuenta')}>Mi Cuenta</button><button onClick={()=>setPanel('ajustes')}>Ajustes</button><button onClick={()=>setPanel('acerca')}>Acerca de</button><button onClick={()=>setPanel('descargar')}>Descargar app</button>{panel && <section className="panel"><button onClick={()=>setPanel('')}>×</button>{panel==='cuenta' && <><h2>Mi Cuenta</h2><p>{username}</p><p>{user.email}</p></>}{panel==='ajustes' && <><h2>Ajustes</h2><label>Usuario <input value={username} onChange={e=>setUsername(e.target.value)} /></label><button onClick={async()=>{await supabase.from('profiles').update({username}).eq('id',user.id);alert('Cambios guardados'); setPanel('')}}>Guardar usuario</button><button onClick={async()=>{const p=prompt('Nueva contraseña'); if(p){const {error}=await supabase.auth.updateUser({password:p}); alert(error?error.message:'Contraseña cambiada')}}}>Cambiar contraseña</button><label><input type="checkbox" checked={theme==='light'} onChange={e=>{const t=e.target.checked?'light':'dark';setTheme(t);localStorage.setItem('theme',t);document.body.classList.toggle('light',t==='light')}} /> Tema claro</label><label><input type="checkbox" checked={notify} onChange={async e=>{const on=e.target.checked;setNotify(on);localStorage.setItem('notify',on?'1':'0');if(on&&'Notification' in window){const p=await Notification.requestPermission();if(p==='granted'){const r=await navigator.serviceWorker.ready;r.showNotification('My Raklist 💜',{body:'¡Notificaciones activadas! Te avisaré de capítulos nuevos 📺',icon:'/logo.png'});try{const sub=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(VAPID)});const {error}=await supabase.from('push_subscriptions').upsert({user_id:user.id,endpoint:sub.endpoint,subscription:sub.toJSON()},{onConflict:'endpoint'});if(error)alert(error.message)}catch(e){alert(e.message)}}else alert('Permiso no aceptado')}}} /> Notificaciones de capítulos nuevos</label></>}{panel==='acerca' && <><h2>Acerca de</h2><p>My Raklist — tu lista de GLs tailandeses 💜</p><div className="aviso"><h3>Aviso de privacidad</h3><p><strong>Responsable.</strong> MyRaklist, con domicilio en Guadalajara, Jalisco, México, es responsable del tratamiento de tus datos personales.</p><p><strong>Datos que recabamos.</strong> Correo electrónico, nombre de usuario, foto de perfil y tu progreso en la aplicación (series, episodios, calificaciones y notas).</p><p><strong>Finalidad.</strong> Crear y mantener tu cuenta y guardar tu progreso entre dispositivos. No vendemos tus datos ni los utilizamos con fines publicitarios.</p><p><strong>Almacenamiento.</strong> Tus datos se almacenan en Supabase, proveedor de base de datos y autenticación.</p><p><strong>Derechos ARCO.</strong> Puedes ejercer tus derechos de acceso, rectificación, cancelación y oposición, así como solicitar la eliminación de tu cuenta, escribiendo al correo de contacto.</p><p><strong>Cambios.</strong> Cualquier modificación a este aviso se publicará en esta sección.</p><p>Última actualización: 12 de diciembre de 2026.</p></div><h3>Contacto y sugerencias</h3><textarea id="sugerencia" placeholder="Escribe tu sugerencia..." rows="4" style={{width:'100%'}}></textarea><button onClick={async()=>{const m=document.getElementById('sugerencia').value.trim();if(!m)return alert('Escribe algo primero');const {error}=await supabase.from('sugerencias').insert({user_id:user.id,username,mensaje:m});alert(error?error.message:'¡Gracias! Sugerencia enviada 💜');if(!error)document.getElementById('sugerencia').value=''}}>Enviar sugerencia</button></>}{panel==='descargar'&&<><h2>Descargar app</h2><p>Android: abre en Chrome → ⋮ → Instalar app</p><p>iPhone: Safari → Compartir → Agregar a inicio</p></>}</section>}
<button onClick={async()=>{await supabase.auth.signOut();setUser(null)}}>Salir</button></div>}</section>}
            {new URLSearchParams(location.search).get('user')&&<h2 className="perfil-de">Perfil de: {new URLSearchParams(location.search).get('user')}</h2>} {titles.filter(t=>t.airing&&t.airingDay===['domingo','lunes','martes','miércoles','jueves','viernes','sábado'][new Date().getDay()]).length>0&&<p className="aviso-cap">📺 En emisión hoy: {titles.filter(t=>t.airing&&t.airingDay===['domingo','lunes','martes','miércoles','jueves','viernes','sábado'][new Date().getDay()]).map(t=>t.name).join(', ')}</p>}<section className="estrenos"><h2>Próximos estrenos</h2>{titles.filter(t=>t.premiereDate&&t.premiereDate>=new Date().toLocaleDateString('en-CA')).sort((a,b)=>a.premiereDate.localeCompare(b.premiereDate)).slice(0,10).map(t=><p key={t.name}>{t.premiereDate.split('-').reverse().join('/')} · {t.name}</p>)}</section><section className="summary"><div className="ring" style={{'--p': Math.round(Object.values(watched).filter(Boolean).length / Math.max(1,titles.reduce((a,t)=>a+(t.episodes||0),0)) * 100)}}><span>{Math.round(Object.values(watched).filter(Boolean).length / Math.max(1,titles.reduce((a,t)=>a+(t.episodes||0),0)) * 100)}%</span></div><div><h2>Mi colección GL</h2><p>{Object.values(status).filter(v=>v==='Vista').length} de {titles.length} series terminadas</p><p>✦ Tu colección de GL, en un solo lugar.</p><button className="share" onClick={()=>{navigator.clipboard.writeText(location.origin+'/?user='+encodeURIComponent(username));alert('Link copiado 💜')}}>Compartir mi progreso</button></div></section>
      <input placeholder="Buscar GL..." value={search} onChange={e => setSearch(e.target.value)} />
      <div className="tabs"><button className={section==='tailandes'?'active':''} onClick={()=>setSection('tailandes')}>GL Tailandés</button><button className={section==='asiatico'?'active':''} onClick={()=>setSection('asiatico')}>GL Asiático</button></div><div className="chips">{['Todas','En emisión','Viendo','Pendiente','Vista','Próximamente','Favoritas','Quiero ver','serie','película'].map(c=><button key={c} className={type.includes(c)?'active':''} onClick={()=>setType(c==='Todas'?[]:type.includes(c)?type.filter(x=>x!==c):[...type,c])}>{c==='serie'?'Series':c==='película'?'Películas':c}</button>)}</div>
      <div className="filters">
      {section==='tailandes'&&<select value={pair} onChange={e=>setPair(e.target.value)}><option value="todas">Todas las parejas</option>{[...new Set(titles.map(t=>t.ship).filter(Boolean))].sort().map(p=><option key={p} value={p}>{p}</option>)}</select>}<select value={sort} onChange={e=>setSort(e.target.value)}><option value="relevancia">Relevancia</option><option value="az">A-Z</option><option value="za">Z-A</option><option value="fecha">Fecha de emisión: recientes</option><option value="fecha-vieja">Fecha de emisión: antiguas</option></select> {section==='asiatico'&&<select value={country} onChange={e=>setCountry(e.target.value)}><option value="todos">Todos los países</option>{[...new Set(titles.map(t=>t.country).filter(c=>c&&c!=='Tailandia'))].sort().map(c=><option key={c} value={c}>{c}</option>)}</select>}     </div>

      <p>{filtered.length} títulos</p>
            <section className="grid">
        {filtered.map(title => {
          const key = `${title.name}-${title.year}`
          return (
            <article className="card" key={key} onClick={() => setSelected(title)}>
<button className={status[key]==='Vista'?'check seen':'check'} onClick={e=>{e.stopPropagation(); saveStatus(title,status[key]==='Vista'?'Pendiente':'Vista')}}>✓</button><button className={favs.includes(key)?'heart fav':'heart'} onClick={e=>{e.stopPropagation();const n=favs.includes(key)?favs.filter(k=>k!==key):[...favs,key];setFavs(n);localStorage.setItem('favs',JSON.stringify(n))}}>♥</button><button className={want.includes(key)?'want marked':'want'} onClick={e=>{e.stopPropagation();const n=want.includes(key)?want.filter(k=>k!==key):[...want,key];setWant(n);localStorage.setItem('want',JSON.stringify(n))}}>👀</button><div className="poster">{title.poster ? <img src={title.poster} alt={title.name} /> : title.name.slice(0,2).toUpperCase()}</div><h2>{title.name}</h2>{title.airing && <p className="airing-badge">En emisión · capítulo nuevo: {title.airingDay}</p>}              <p>{title.episodes ? `${title.episodes} episodios` : title.episodesNote || 'Episodios por confirmar'}</p><p>{progress(title)}</p><p>{status[key] || 'Pendiente'}</p>
              <div>
                {[1,2,3,4,5].map(star => (
                  <button key={star} onClick={e => {e.stopPropagation(); rate(title, star)}}>
                    {ratings[key] >= star ? '★' : '☆'}
                  </button>
                ))}
              </div>
            </article>
          )
        })}
      </section>
    {selected && (
        <div className="detail" onClick={() => setSelected(null)}>
          <div className="detail-card" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setSelected(null)}>×</button>
<div className="poster">{selected.poster ? <img src={selected.poster} alt={selected.name} /> : selected.name.slice(0,2).toUpperCase()}</div>            <h2>{selected.name}</h2>{selected.titleEs && <p><strong>Título en español:</strong> {selected.titleEs}</p>}
            <p>{selected.year} · {selected.type}</p>
            <p>{selected.episodes ? `${selected.episodes} episodios` : selected.episodesNote || 'Episodios por confirmar'}</p>
            <p><strong>Dónde ver:</strong> {selected.watchOn || 'Por confirmar'}</p>
            {selected.pairing && <p><strong>Pareja:</strong> {selected.pairing}</p>}
            {selected.ship && <p><strong>Ship:</strong> {selected.ship}</p>}
            {selected.premiereDate && <p><strong>Estreno:</strong> {selected.premiereDate}</p>}{selected.airing && <><p className="airing"><strong>En emisión</strong> — capítulo nuevo cada {selected.airingDay}, {selected.airingTimeTH} (hora de Tailandia)</p>{selected.airedEpisodes && <p>{airedNow(selected)} episodios emitidos hasta ahora de {selected.episodes} anunciados.</p>}</>}
            {selected.synopsis && <p>{selected.synopsis}</p>}
            {selected.episodes && <div className="episodes detail-episodes">{Array.from({length:selected.episodes},(_,i)=>i+1).map(ep=><button key={ep} className={watched[`${selected.name}-${selected.year}-${ep}`]?'seen':''} onClick={() => toggleEpisode(selected,ep)}>{ep}</button>)}</div>}
            <h3>MI ESTADO</h3><div className="status-row">
              {['Pendiente','Viendo','Vista'].map(v => <button key={v} className={status[`${selected.name}-${selected.year}`]===v?'seen':''} onClick={() => saveStatus(selected,v)}>{v}</button>)}
            </div>
            <h3>MI CALIFICACIÓN</h3><div className="stars">{[1,2,3,4,5].map(star=><button key={star} onClick={() => rate(selected,star)}>{ratings[`${selected.name}-${selected.year}`]>=star?'★':'☆'}</button>)}</div><h3>MI NOTA</h3><textarea placeholder="Lo que quieras recordar de este título..." value={notes[`${selected.name}-${selected.year}`] || ''} onChange={e => saveNote(selected,e.target.value)} />
          </div>
        </div>
      )}
    <button className="top" onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}>↑</button></main>
  )
}

export default App
