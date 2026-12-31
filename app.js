'use strict';
const $=id=>document.getElementById(id);
const db=window.supabase?.createClient('https://tnhyjwwxtqbjiihvdmze.supabase.co','sb_publishable_t2HTMwQcEGnMgzuzrV8scw_PuptBQ_t');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kinds={milk:'🍼 喝奶',sleep:'🌙 睡眠',food:'🥣 辅食',diaper:'🧷 尿布',growth:'📏 成长',todo:'待办事项',shopping:'购物清单',calendar:'📅 日历',repeat:'🔁 重复待办',vitamin:'💧 补充剂'};
const tabs=[['home','⌂','宝宝'],['history','▤','历史'],['stats','▥','统计'],['todo','☑','待办'],['shopping','🛒','购物'],['calendar','▦','日历'],['album','▧','相册'],['settings','⚙','设置']];
let session=null,member=null,family=null,rows=[],pending=[],tab='home',milk=180,channel=null,busy=false,loading=false,generation=0,editRow=null,editKind='',historyDate=dayKey(new Date()),lastError='',syncConflict=false,undoAction=null,refreshAgain=false,lastSync=0;
const uuid=()=>crypto.randomUUID();
function dayKey(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function localInput(d){return dayKey(d)+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
const when=x=>x?new Date(x).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):'';
const dur=ms=>{const n=Math.max(0,Math.floor(ms/60000));return Math.floor(n/60)+'小时 '+n%60+'分'};
function notice(t,error=false){$('notice').textContent=t;$('notice').className=error?'error':''}
function status(){if(!member)return;notice((navigator.onLine?'':'离线 · ')+(pending.length?'待同步 '+pending.length+' 条':lastError?'同步异常 · '+lastError:'☁ '+family.name+' · '+member.display_name+' · 已同步'),!!lastError)}
function key(){return 'baby-v1:'+session.user.id+':'+member.family_id}
function cache(){if(!member)return;try{localStorage.setItem(key(),JSON.stringify({rows,pending,milk,family,member}))}catch(e){notice('手机存储失败，离线记录可能丢失。',true)}}
function cachedIdentity(){try{return JSON.parse(localStorage.getItem('baby-id:'+session.user.id)||'null')}catch{return null}}
function restore(){try{const c=JSON.parse(localStorage.getItem(key())||'{}');rows=c.rows||[];pending=c.pending||[];milk=Number(c.milk)||180}catch{rows=[];pending=[];milk=180}}
function merged(){let map=new Map(rows.map(r=>[r.id,{...r}]));for(const p of pending){if(p.type==='insert')map.set(p.id,{...p.data,author_name:member.display_name,version:1});else if(map.has(p.id))map.set(p.id,{...map.get(p.id),...p.data})}return [...map.values()].filter(r=>!r.deleted)}
const active=()=>merged().find(r=>r.kind==='sleep'&&!r.ended_at);
function screen(id){for(const x of ['auth','onboard','app'])$(x).hidden=x!==id;$('nav').hidden=id!=='app'}
async function call(p){const r=await p;if(r.error)throw r.error;return r.data}
function error(e){return e?.message||String(e)}
async function setup(s){
 const token=++generation; if(channel){db.removeChannel(channel);channel=null}session=s;resetAlbum();undoAction=null;member=null;family=null;rows=[];pending=[];lastError='';syncConflict=false;tab='home';
 if(!s){screen('auth');notice('请登录');return}
 try{
 const m=await call(db.from('family_members').select('user_id,family_id,display_name').eq('user_id',s.user.id).maybeSingle());
 if(token!==generation)return;if(!m){localStorage.removeItem('baby-id:'+s.user.id);screen('onboard');notice('请创建或加入家庭');return}
 const f=await call(db.from('families').select('id,name,owner_id').eq('id',m.family_id).single());
 if(token!==generation)return;member=m;family=f;localStorage.setItem('baby-id:'+s.user.id,JSON.stringify({member,family}));restore();
 }catch(e){if(token!==generation)return;const c=cachedIdentity();if(!c||navigator.onLine){screen('onboard');notice('连接失败：'+error(e)+'；请检查网络后刷新。',true);return}member=c.member;family=c.family;restore()}
 screen('app');render();await sync();if(token!==generation||!member)return;
 channel=db.channel('family-'+member.family_id).on('postgres_changes',{event:'*',schema:'public',table:'entries',filter:'family_id=eq.'+member.family_id},()=>{void sync()}).subscribe();
}
async function refresh(){
 const g=generation,fid=member.family_id;const all=[];let offset=0;
 while(true){const batch=await call(db.from('entries').select('*').eq('family_id',fid).order('id').range(offset,offset+499));all.push(...batch);if(batch.length<500)break;offset+=500}
 if(g===generation){rows=all;cache()}
}
async function sync(){
 if(!member)return;if(loading){refreshAgain=true;return}loading=true;const g=generation;
 try{
 if(!navigator.onLine)return;
 if(!syncConflict)while(pending.length&&g===generation){
 const p=pending[0];
 if(p.type==='insert'){
 const res=await db.from('entries').insert(p.data).select('*').single();
 if(res.error){if(res.error.code!=='23505')throw res.error;
 const existing=await call(db.from('entries').select('*').eq('id',p.id).maybeSingle());
 if(!existing){syncConflict=true;throw Error('睡眠已由其他成员开始，或记录冲突；请在设置中处理待同步记录。')}
 }
 }else{
 const result=await call(db.from('entries').update(p.data).eq('id',p.id).eq('version',p.version).select('id'));
 if(!result.length){const current=await call(db.from('entries').select('*').eq('id',p.id).maybeSingle());if(!current||!Object.entries(p.data).every(([k,v])=>current[k]===v)){syncConflict=true;throw Error('另一位成员已修改该记录，请在设置中处理冲突。')}}
 }
 if(g!==generation)return;const saved=await call(db.from('entries').select('*').eq('id',p.id).maybeSingle());if(g!==generation)return;if(saved){rows=rows.filter(r=>r.id!==saved.id);rows.push(saved)}pending.shift();cache()
 }
 if(g!==generation)return;await refresh();lastSync=Date.now();if(!syncConflict)lastError='';
 }catch(e){if(g===generation){lastError=error(e);if(navigator.onLine)try{await refresh()}catch{}}}
 finally{loading=false;if(g===generation){status();if(tab!=='album'&&!document.activeElement?.matches('input,textarea,select')&&!$('edit').open)render()}if(refreshAgain){refreshAgain=false;setTimeout(()=>void sync(),250)}}
}
function enqueue(p){pending.push(p);cache();render();status();void sync()}
function add(kind,data){const id=uuid();undoAction={id,data:{deleted:true},until:Date.now()+15000};enqueue({id,type:'insert',data:{id,family_id:member.family_id,kind,started_at:null,ended_at:null,amount:null,details:'',done:false,...data}});return id}
function patch(r,data){
 const insert=pending.find(p=>p.id===r.id&&p.type==='insert');const prev=pending.filter(p=>p.id===r.id&&p.type==='update').length;
 enqueue({id:r.id,type:'update',version:(insert?1:r.version)+prev,data})
}
function updateMilk(n){milk=Math.max(0,Math.min(500,Math.round(Number(n)||0)));cache();render()}
function recordMilk(){if(milk<=0){notice('请输入有效奶量',true);return}add('milk',{amount:milk,started_at:new Date().toISOString()})}
function sleepAction(){const r=active();if(r){if(Date.now()<new Date(r.started_at).getTime()){notice('开始时间在未来，请先修改',true);return}undoAction={id:r.id,data:{ended_at:null},until:Date.now()+15000};patch(r,{ended_at:new Date().toISOString()})}else add('sleep',{started_at:new Date().toISOString()})}
function bounds(d){const a=new Date(d+'T00:00:00');const b=new Date(a);b.setDate(b.getDate()+1);return [+a,+b]}
function total(d){const [a,b]=bounds(d);let m=0,s=0,n=0;for(const r of merged()){const t=+new Date(r.started_at);if(r.kind==='milk'&&t>=a&&t<b){m+=Number(r.amount);n++}if(r.kind==='sleep'){const e=r.ended_at?+new Date(r.ended_at):Date.now();s+=Math.max(0,Math.min(e,b)-Math.max(t,a))}}return {m,s,n}}
function timeOnly(x){return new Date(x).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})}
function sleepEndLabel(r){const a=new Date(r.started_at),b=new Date(r.ended_at);const n=Math.round((Date.UTC(b.getFullYear(),b.getMonth(),b.getDate())-Date.UTC(a.getFullYear(),a.getMonth(),a.getDate()))/86400000);return (n===1?'次日 ':n>1?n+'天后 ':'')+timeOnly(r.ended_at)}
function description(r){if(r.kind==='calendar')return r.details+' · '+when(r.started_at)+(r.ended_at?' → '+when(r.ended_at):'');if(r.kind==='growth'){const x=growthMeta(r);return x?['体重 '+(x.weight??'—')+' kg','身长 '+(x.length??'—')+' cm','头围 '+(x.head??'—')+' cm',x.note].join(' · '):r.details}if(r.kind==='food'){const x=foodMeta(r);return [x.name,x.amount,x.preference,x.reaction,x.note].filter(Boolean).join(' · ')}if(r.kind==='milk')return r.amount+' ml'+(r.details?' · '+r.details:'');if(r.kind==='sleep')return timeOnly(r.started_at)+' → '+(r.ended_at?sleepEndLabel(r)+' · '+dur(new Date(r.ended_at)-new Date(r.started_at)):'睡觉中');return r.details||''}
function entry(r){return '<div class="item row"><div class="grow"><strong>'+esc(kinds[r.kind])+'</strong><div>'+esc(description(r))+'</div><small>'+esc(r.kind==='sleep'?'':when(r.started_at))+(r.kind==='sleep'?'':' · ')+esc(r.author_name)+'</small></div><button data-edit="'+r.id+'">修改</button><button class="danger" data-delete="'+r.id+'">删除</button></div>'}
function render(){
 if(!member)return;
 const undo=$('undoBar');if(undo){undo.hidden=!undoAction||undoAction.until<Date.now();}
 $('nav').innerHTML=tabs.map(([id,ico,label])=>'<button data-tab="'+id+'" class="'+(tab===id?'active':'')+'"><span>'+ico+'</span>'+label+'</button>').join('');
 const v=$('view');const all=merged();const events=all.filter(r=>!['todo','shopping','repeat','calendar'].includes(r.kind)).sort((a,b)=>new Date(b.started_at)-new Date(a.started_at));
 if(tab==='home'){
 const prediction=routineData(all);const t=total(dayKey(new Date()));const last=events.find(r=>r.kind==='milk'&&new Date(r.started_at)<=Date.now());const sl=active();const wake=events.filter(r=>r.kind==='sleep'&&r.ended_at&&new Date(r.ended_at)<=Date.now()).sort((a,b)=>new Date(b.ended_at)-new Date(a.ended_at))[0];
 v.innerHTML='<div class="card"><h2>Yunshu Aria ☁️雲舒☁️</h2><div class="muted">'+babyAge()+'</div><div id="babyMessage" class="baby-message" aria-live="polite"></div></div><div class="grid"><div class="card"><small>今日奶量</small><div class="metric">'+t.m+' ml</div><small>'+t.n+' 次 · <span id="lastMilk">'+(last?dur(Date.now()-new Date(last.started_at))+'前':'暂无记录')+'</span></small></div><div class="card"><small>今日睡眠</small><div class="metric" id="todaySleep">'+dur(t.s)+'</div><small id="wake">'+(sl?'睡眠中 '+dur(Date.now()-new Date(sl.started_at)):wake?'清醒 '+dur(Date.now()-new Date(wake.ended_at)):'清醒时间未知')+'</small></div></div><div class="card"><h2>🍼 喂奶</h2><div class="presets">'+milkPresets().map(n=>'<button data-amount="'+n+'" class="'+(milk===n?'chosen':'')+'">'+n+'</button>').join('')+'</div><div class="presets milk-adjust" style="margin-top:12px"><button data-amount="'+(milk-10)+'">−10</button><input id="milkAmount" class="milk-input" type="number" min="1" max="500" inputmode="numeric" value="'+milk+'" aria-label="奶量 ml"><button data-amount="'+(milk+10)+'">+10</button></div><button id="milkNow" class="primary full routine-action"><strong id="milkElapsed">'+(last?'距上次喂奶 '+dur(Date.now()-new Date(last.started_at)):'暂无喂奶记录')+'</strong><span id="milkForecast">预计下次吃奶：'+prediction.estimate(prediction.lastMilk,prediction.feedForecast)+'</span><span id="milkVolumeForecast">预计奶量：'+milkLearningText(all)+'</span><strong id="milkPrompt" class="routine-prompt" hidden>🍼 我要喝奶！！！</strong><small>点击记录现在喂奶</small></button><button data-new="milk" class="full">补录喂奶</button></div><div class="card"><h2>🌙 睡眠</h2><button id="sleepNow" class="full sleep-state '+(sl?'sleep':'')+'" aria-pressed="'+Boolean(sl)+'"><strong id="sleepState">'+(sl?'🌙 睡眠中':'☀ 清醒中')+'</strong><span id="sleepElapsed">'+(sl?'已睡眠 '+dur(Date.now()-new Date(sl.started_at)):wake?'已清醒 '+dur(Date.now()-new Date(wake.ended_at)):'清醒时长未知')+'</span><span id="sleepForecast">'+(sl?'预计醒来：'+prediction.estimate(+new Date(sl.started_at),nightStart(sl.started_at)?prediction.nightDur:prediction.napForecast):'预计下次睡觉：'+prediction.estimate(prediction.lastWake?.e,prediction.wakeForecast))+'</span><strong id="sleepPrompt" class="routine-prompt" hidden>🌙 我要睡睡！！</strong><small>'+(sl?'点击记录醒来':'点击记录现在睡着')+'</small></button><button data-new="sleep" class="full">补录睡眠</button></div><div class="grid"><button data-new="food">🥣 记录辅食</button><button data-new="diaper">🧷 更换尿布</button></div><div class="card"><h2>最近记录</h2>'+ (events.slice(0,6).map(entry).join('')||'<p class="muted">还没有记录</p>')+'</div>';v.innerHTML+=vitaminPanel(all);const timeline=document.createElement('div');timeline.id='todayTimeline';timeline.innerHTML=timelineHtml(all);v.children[1].after(timeline);updateBabyMessage(prediction);
 }else if(tab==='history'){
 const list=events.filter(r=>{const [a,b]=bounds(historyDate);const s=+new Date(r.started_at);return r.kind==='sleep'?s<b&&(r.ended_at?+new Date(r.ended_at):Date.now())>=a:s>=a&&s<b});
 v.innerHTML='<div class="card"><h2>历史记录</h2><input id="historyDate" type="date" value="'+historyDate+'"><div class="row" style="margin-top:10px">'+['milk','sleep','food','diaper','growth'].map(k=>'<button data-new="'+k+'">'+kinds[k]+'</button>').join('')+'</div>'+ (list.map(entry).join('')||'<p class="muted">这一天没有记录</p>')+'</div>';
 }else if(tab==='stats'){
 const ds=Array.from({length:30},(_,i)=>{const d=new Date();d.setDate(d.getDate()-i);return {d:dayKey(d),...total(dayKey(d))}});
 const maxM=Math.max(1,...ds.map(x=>x.m)),maxS=Math.max(1,...ds.map(x=>x.s));const avg=(a,k)=>a.reduce((s,x)=>s+x[k],0)/a.length;
 v.innerHTML=milkLearningPanel(all)+growthPanel(all)+weeklyReport(all)+insightPanel(all)+rhythmPanel(all)+foodArchive(all)+'<div class="card"><h2>最近 7 天 / 30 天</h2><p>日均奶量：'+Math.round(avg(ds.slice(0,7),'m'))+' / '+Math.round(avg(ds,'m'))+' ml</p><p>日均睡眠：'+dur(avg(ds.slice(0,7),'s'))+' / '+dur(avg(ds,'s'))+'</p><small>包含无记录日期及今天未完成的数据。</small></div><div class="card"><h2>30 天趋势</h2>'+ds.map(x=>'<div class="item"><small>'+x.d+'</small><div class="row"><small>🍼</small><div class="track"><div class="bar" style="width:'+100*x.m/maxM+'%"></div></div><small>'+x.m+' ml</small></div><div class="row"><small>🌙</small><div class="track"><div class="bar" style="background:var(--purple);width:'+100*x.s/maxS+'%"></div></div><small>'+dur(x.s)+'</small></div></div>').join('')+'</div><div class="card"><h2>成长记录</h2><button data-new="growth" class="full">添加身高、体重或头围</button>'+events.filter(r=>r.kind==='growth').map(entry).join('')+'</div>';
 }else if(tab==='todo'||tab==='shopping'){
 const list=all.filter(r=>r.kind===tab).sort((a,b)=>(a.created_at||'').localeCompare(b.created_at||''));
 const line=r=>'<div class="item row"><input type="checkbox" data-check="'+r.id+'" '+(r.done?'checked':'')+' aria-label="完成"><div class="grow '+(r.done?'done':'')+'">'+esc(r.details)+'</div><button data-edit="'+r.id+'">改</button><button class="danger" data-delete="'+r.id+'">删</button></div>';
 v.innerHTML='<div class="card"><h2>'+kinds[tab]+'</h2><form id="listForm" class="row"><input class="grow" id="listText" required maxlength="1000" placeholder="'+(tab==='todo'?'添加待办事项':'添加商品和数量')+'"><button class="primary">添加</button></form><p class="muted">未完成 · '+list.filter(r=>!r.done).length+'</p>'+list.filter(r=>!r.done).map(line).join('')+'<div class="row space"><p class="muted">已完成 · '+list.filter(r=>r.done).length+'</p><button id="clearDone">清除已完成</button></div>'+list.filter(r=>r.done).map(line).join('')+'</div>';if(tab==='todo')v.innerHTML+=repeatPanel(all);
 }else if(tab==='album'){renderAlbum();
 }else if(tab==='calendar'){v.innerHTML=calendarPanel(all);
 }else{
 v.innerHTML='<div class="card"><h2>'+esc(family.name)+'</h2><p>'+esc(member.display_name)+' · '+esc(session.user.email)+'</p><button id="members" class="full">查看家庭成员</button><div id="memberList"></div>'+(family.owner_id===session.user.id?'<button id="invite" class="full">获取家庭邀请码</button><button id="rotate" class="full">更换邀请码</button><div id="inviteResult"></div>':'')+'</div><div class="card"><h2>数据与同步</h2><p>待同步 '+pending.length+' 条</p><button id="retry" class="full">立即同步 / 重试</button><button id="discard" class="full danger">放弃第一条未同步记录</button><button id="export" class="full">导出 JSON</button><button id="csv" class="full">导出 CSV</button><p class="muted">主题跟随 iPhone 系统深色模式。数据会在当前设备缓存；不要在公共设备使用。</p><button data-logout class="full">退出登录</button></div>';
 v.innerHTML+='<div class="card"><h2>🍼 喂奶设置</h2><button id="editPresets" class="full">自定义快捷奶量</button></div>'+pushPanel();

 }
}
function tick(){if($('undoBar')&&undoAction&&undoAction.until<Date.now())$('undoBar').hidden=true;if(!member||tab!=='home')return;const t=total(dayKey(new Date()));if($('todaySleep'))$('todaySleep').textContent=dur(t.s);const all=merged();const last=all.filter(r=>r.kind==='milk'&&new Date(r.started_at)<=Date.now()).sort((a,b)=>new Date(b.started_at)-new Date(a.started_at))[0];if($('lastMilk'))$('lastMilk').textContent=last?dur(Date.now()-new Date(last.started_at))+'前':'暂无记录';const sl=active();const w=all.filter(r=>r.kind==='sleep'&&r.ended_at&&new Date(r.ended_at)<=Date.now()).sort((a,b)=>new Date(b.ended_at)-new Date(a.ended_at))[0];if($('wake'))$('wake').textContent=sl?'睡眠中 '+dur(Date.now()-new Date(sl.started_at)):w?'清醒 '+dur(Date.now()-new Date(w.ended_at)):'清醒时间未知';if($('sleepElapsed'))$('sleepElapsed').textContent=sl?'已睡眠 '+dur(Date.now()-new Date(sl.started_at)):w?'已清醒 '+dur(Date.now()-new Date(w.ended_at)):'清醒时长未知';if($('milkElapsed'))$('milkElapsed').textContent=last?'距上次喂奶 '+dur(Date.now()-new Date(last.started_at)):'暂无喂奶记录';if($('babyMessage'))updateBabyMessage();if($('todayTimeline'))$('todayTimeline').innerHTML=timelineHtml(all);}
function openEdit(kind,r=null){
 editKind=kind;editRow=r;$('editTitle').textContent=(r?'修改':'补录')+' '+kinds[kind];
 const isList=['todo','shopping','repeat'].includes(kind);const defaultTime=tab==='history'?historyDate+'T'+localInput(new Date()).slice(11):localInput(new Date());let f='';
 if(!isList)f+='<label>'+ (kind==='sleep'?'开始时间':'时间')+'<input id="editStart" type="datetime-local" required value="'+(r?localInput(new Date(r.started_at)):defaultTime)+'"></label>';
 if(kind==='calendar')f+='<label>结束时间（可选）<input id="calendarEnd" type="datetime-local" value="'+(r?.ended_at?localInput(new Date(r.ended_at)):'')+'"></label>';if(kind==='sleep')f+='<label>结束时间（留空表示仍在睡觉）<input id="editEnd" type="datetime-local" value="'+(r?.ended_at?localInput(new Date(r.ended_at)):r?'':defaultTime)+'"></label>';
 if(kind==='repeat')f+='<label>重复频率<select id="repeatFreq"><option value="daily">每天</option><option value="weekly">每周</option></select></label>';if(kind==='milk')f+='<label>奶量 ml<input id="editAmount" type="number" required min="1" max="500" value="'+(r?.amount??milk)+'"></label>';
 f+='<label>'+(isList?'内容':kind==='growth'?'成长信息（例如：体重 6.5 kg、身高 65 cm）':kind==='diaper'?'类型（尿尿 / 便便 / 混合）':kind==='food'?'食物名称':kind==='calendar'?'事项名称':'备注（可选）')+'<input id="editDetails" maxlength="1000" '+(isList||['growth','diaper','food','calendar'].includes(kind)?'required':'')+' value="'+esc(kind==='repeat'&&r?repeatTitle(r):kind==='food'&&r?foodMeta(r).name:r?.details||'')+'"></label>';
 if(kind==='growth'){const x=r?growthMeta(r):null;f='<label>测量时间<input id="editStart" type="datetime-local" required value="'+(r?localInput(new Date(r.started_at)):defaultTime)+'"></label>'+[['weight','体重 kg'],['length','卧位身长 cm'],['head','头围 cm']].map(([k,l])=>'<label>'+l+'<input id="growth_'+k+'" type="number" step="0.01" min="0.1" max="'+(k==='weight'?50:150)+'" value="'+(x?.[k]??'')+'"></label>').join('')+'<label>备注<input id="editDetails" maxlength="500" value="'+esc(x?.note??r?.details??'')+'"></label>'}if(kind==='food'){const x=r?foodMeta(r):{};f+='<label>数量（可选）<input id="foodAmount" maxlength="80" value="'+esc(x.amount||'')+'"></label><label>接受程度<select id="foodPreference"><option value="">未记录</option><option>喜欢</option><option>一般</option><option>不喜欢</option></select></label><label>观察到的反应<select id="foodReaction"><option value="">未观察或未知</option><option>暂未发现异常</option><option>疑似不适或过敏</option></select></label><label>备注<input id="foodNote" maxlength="300" value="'+esc(x.note||'')+'"></label>'}
 $('fields').innerHTML=f;if(kind==='food'&&r){const x=foodMeta(r);$('foodPreference').value=x.preference||'';$('foodReaction').value=x.reaction||''}if(kind==='repeat')$('repeatFreq').value=r?.amount===7?'weekly':'daily';$('edit').showModal()
}
$('cancel').onclick=()=>$('edit').close();
$('editform').onsubmit=e=>{e.preventDefault();const k=editKind;const isList=['todo','shopping','repeat'].includes(k);const data={details:$('editDetails').value.trim()};if(isList&&!data.details)return;if(!isList){const d=new Date($('editStart').value);if(!Number.isFinite(+d)||(k!=='calendar'&&+d>Date.now()+60000)){alert('时间无效或在未来');return}data.started_at=d.toISOString()}if(k==='calendar'){const v=$('calendarEnd').value;const end=v?new Date(v):null;if(end&&(!Number.isFinite(+end)||+end<+new Date(data.started_at))){alert('结束时间不能早于开始时间');return}data.ended_at=end?end.toISOString():null;}if(k==='sleep'){const end=$('editEnd').value?new Date($('editEnd').value):null;if(end&&(+end<+new Date(data.started_at)||+end>Date.now()+60000)){alert('结束时间不正确');return}data.ended_at=end?end.toISOString():null;if(!end&&active()&&active().id!==editRow?.id){alert('已有一个睡眠计时');return}}if(k==='milk')data.amount=Number($('editAmount').value);if(k==='repeat'){data.amount=$('repeatFreq').value==='weekly'?7:1;data.details=JSON.stringify({title:data.details,period:editRow&&Number(editRow.amount)===data.amount?repeatMeta(editRow).period:''});}if(k==='growth'){const x={note:data.details};for(const k of ['weight','length','head']){const v=$('growth_'+k).value;if(v)x[k]=Number(v)}if(!['weight','length','head'].some(k=>x[k]>0)){alert('至少填写一项测量值');return}data.details=JSON.stringify(x)}if(k==='food'){if(!data.details)return;data.details=JSON.stringify({name:data.details.slice(0,200),amount:$('foodAmount').value.trim(),preference:$('foodPreference').value,reaction:$('foodReaction').value,note:$('foodNote').value.trim()});if(data.details.length>1000){alert('记录过长');return}}if(editRow)patch(editRow,data);else add(k,data);$('edit').close()};
async function auth(signup){if(busy)return;busy=true;try{const email=$('email').value.trim(),password=$('password').value;if(!$('authform').reportValidity())return;if(signup){const d=await call(db.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}}));if(!d.session)notice('请打开验证邮件，完成后回来登录。')}else await call(db.auth.signInWithPassword({email,password}));$('password').value=''}catch(e){notice(error(e),true)}finally{busy=false}}
$('authform').onsubmit=e=>{e.preventDefault();void auth(false)};$('signup').onclick=()=>void auth(true);
async function familyAction(join){if(busy)return;const display=$('display').value.trim();const name=$('familyname').value.trim();const code=$('joincode').value.trim();if(!display||(!join&&!name)||(join&&!code)){notice('请填写称呼及必要信息',true);return}busy=true;try{await call(db.rpc(join?'join_family':'create_family',join?{p_code:code,p_display:display}:{p_name:name,p_display:display}));await setup(session)}catch(e){notice(error(e),true)}finally{busy=false}}
$('createFamily').onclick=()=>void familyAction(false);$('joinFamily').onclick=()=>void familyAction(true);
async function logout(){if(pending.length&&!confirm('还有未同步记录。退出将删除本机缓存，确定？'))return;if(member)localStorage.removeItem(key());if(session)localStorage.removeItem('baby-id:'+session.user.id);try{await call(db.auth.signOut({scope:'local'}))}catch(e){notice(error(e),true)}}
function download(csv){const data=merged();let body=JSON.stringify(data,null,2);if(csv){const cols=['kind','started_at','ended_at','amount','details','done','author_name'];const cell=x=>'"'+String(x??'').replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"';body='\ufeff'+cols.join(',')+'\n'+data.map(r=>cols.map(c=>cell(r[c])).join(',')).join('\n')}const blob=new Blob([body],{type:csv?'text/csv;charset=utf-8':'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='family-'+dayKey(new Date())+(csv?'.csv':'.json');a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-logout')){void logout();return}if(!member)return;
 const d=b.dataset;
 if(d.tab){if(tab==='album'&&d.tab!=='album')clearPhotoUrls();tab=d.tab;render();if(tab==='album')void loadAlbum();return}
 if(b.id==='editPresets'){openPresets();return}
 if(d.amount!==undefined){updateMilk(d.amount);return}
 if(d.new){openEdit(d.new);return}
 if(d.edit){const r=merged().find(x=>x.id===d.edit);if(r)openEdit(r.kind,r);return}
 if(d.delete){const r=merged().find(x=>x.id===d.delete);if(r&&confirm('确定删除这条记录？'))patch(r,{deleted:true});return}
 if(b.id==='milkNow'){const n=Number($('milkAmount').value);if(!Number.isFinite(n)||n<1||n>500){notice('请输入 1–500 ml',true);return}milk=n;recordMilk();actionFeedback('milkNow')}
 if(b.id==='sleepNow'){sleepAction();actionFeedback('sleepNow')}
 if(b.id==='undoLast'&&undoAction&&undoAction.until>=Date.now()){const r=merged().find(x=>x.id===undoAction.id);const data=undoAction.data;undoAction=null;if(r)patch(r,data);render()}
 if(b.id==='vitaminNow'){if(!merged().some(r=>r.kind==='vitamin'&&dayKey(new Date(r.started_at))===dayKey(new Date())))add('vitamin',{started_at:new Date().toISOString(),details:'维生素D'});}
 if(d.repeatDone){const r=merged().find(x=>x.id===d.repeatDone);if(r){const stamp=repeatPeriod(r);patch(r,{done:!repeatComplete(r),started_at:null,details:JSON.stringify({title:repeatTitle(r),period:repeatComplete(r)?'':stamp})})}}
 if(b.id==='clearDone'&&confirm('清除所有已完成项目？')){for(const r of merged().filter(r=>r.kind===tab&&r.done))patch(r,{deleted:true})}
 if(b.id==='retry'){syncConflict=false;void sync()}
 if(b.id==='discard'&&pending.length&&confirm('确定放弃第一条待同步记录？其后依赖该记录的修改也可能被放弃。')){if(loading){notice('同步进行中，请稍后重试');return}const id=pending[0].id;pending=pending.filter(p=>p.id!==id);syncConflict=false;cache();void sync()}
 if(b.id==='export'||b.id==='csv')download(b.id==='csv');
 if(b.id==='invite'||b.id==='rotate'){
 if(b.id==='rotate'&&!confirm('旧邀请码将失效，确定？'))return;
 try{const code=await call(db.rpc('family_invite',{p_rotate:b.id==='rotate'}));if($('inviteResult')){$('inviteResult').innerHTML='<p style="overflow-wrap:anywhere">'+esc(code)+'</p><button id="copyInvite">复制邀请码</button>';$('copyInvite').onclick=()=>navigator.clipboard.writeText(code).then(()=>notice('邀请码已复制')).catch(()=>notice('请手动复制邀请码'))}}catch(e){notice(error(e),true)}
 }
 if(b.id==='members'){try{const members=await call(db.rpc('list_family_members'));if($('memberList'))$('memberList').innerHTML=members.map(m=>'<div class="item row"><div class="grow">'+esc(m.display_name)+(m.is_owner?'（管理员）':'')+'</div>'+(family.owner_id===session.user.id&&!m.is_owner?'<button data-remove="'+m.user_id+'">移除</button>':'')+'</div>').join('')}catch(e){notice(error(e),true)}}
 if(d.remove&&confirm('移除后该成员将不能继续访问云端家庭数据，确定？'))try{await call(db.rpc('remove_family_member',{p_user:d.remove}));$('members')?.click()}catch(e){notice(error(e),true)}
});
document.addEventListener('change',e=>{if(e.target.id==='historyDate'){historyDate=e.target.value;render()}const id=e.target.dataset.check;if(id){const r=merged().find(x=>x.id===id);if(r)patch(r,{done:e.target.checked})}});
document.addEventListener('submit',e=>{if(e.target.id==='listForm'){e.preventDefault();const text=$('listText').value.trim();if(text)add(tab,{details:text})}});
if(db){db.auth.onAuthStateChange((event,s)=>{if(event==='INITIAL_SESSION'||event==='SIGNED_OUT'||(event==='SIGNED_IN'&&s?.user.id!==session?.user.id))setTimeout(()=>void setup(s),0);else if(s)session=s});setInterval(()=>{if(!document.hidden)void sync()},15000);setInterval(tick,1000);window.addEventListener('online',()=>void sync());window.addEventListener('offline',status);document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();void sync()}})}else{screen('auth');notice('无法加载连接组件，请联网刷新。',true)}
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(e=>console.warn(e));

function repeatMeta(r){try{const x=JSON.parse(r.details);if(x&&typeof x.title==='string')return x}catch{}return {title:r.details,period:''}}
function repeatTitle(r){return repeatMeta(r).title}
function repeatPeriod(r){const d=new Date();if(Number(r.amount)===7)d.setDate(d.getDate()-((d.getDay()+6)%7));return dayKey(d)}
function repeatComplete(r){return repeatMeta(r).period===repeatPeriod(r)}
function repeatPanel(all){const list=all.filter(r=>r.kind==='repeat');return '<div class="card"><h2>🔁 重复待办</h2><button data-new="repeat" class="full">添加每日 / 每周事项</button>'+list.map(r=>'<div class="item row"><button data-repeat-done="'+r.id+'" aria-label="切换完成状态">'+(repeatComplete(r)?'☑':'☐')+'</button><div class="grow '+(repeatComplete(r)?'done':'')+'">'+esc(repeatTitle(r))+'<br><small>'+ (Number(r.amount)===7?'每周一重置':'每天重置')+'</small></div><button data-edit="'+r.id+'">改</button><button data-delete="'+r.id+'">删</button></div>').join('')+'</div>'}
function vitaminPanel(all){const r=all.find(r=>r.kind==='vitamin'&&dayKey(new Date(r.started_at))===dayKey(new Date()));return '<div class="card"><h2>💧 补充剂</h2>'+(r?'<p>维生素D · 今日已记录 · '+esc(timeOnly(r.started_at))+' · '+esc(r.author_name)+'</p><button data-delete="'+r.id+'">撤销今日记录</button>':'<button id="vitaminNow" class="primary full">今日已喂维生素 D</button><p class="muted">仅作记录，不是剂量或用药建议。</p>')+'</div>'}
function calendarPanel(all){const items=all.filter(r=>r.kind==='calendar').sort((a,b)=>new Date(a.started_at)-new Date(b.started_at));return '<div class="card"><h2>家庭共享日历</h2><button data-new="calendar" class="primary full">添加日程 / 预约</button><h2 style="margin-top:20px">日程列表</h2>'+(items.map(entry).join('')||'<p class="muted">暂无日程</p>')+'</div>'}
function rhythmPanel(all){const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return dayKey(d)});let h='<div class="card"><h2>7天 · 24小时作息图</h2><small>紫色：已记录睡眠　橙色：喂奶　空白：未知或未记录</small><div class="rhythm-axis"><span></span><div>'+[0,6,12,18,24].map(x=>'<span>'+x+'</span>').join('')+'</div></div>';for(const d of days){const [a,b]=bounds(d);let marks='';for(const r of all){const t=+new Date(r.started_at);if(r.kind==='sleep'){const e=r.ended_at?+new Date(r.ended_at):Date.now();const l=Math.max(a,t),q=Math.min(b,e);if(q>l)marks+='<i class="rhythm-sleep" style="left:'+100*(l-a)/(b-a)+'%;width:'+100*(q-l)/(b-a)+'%"></i>'}else if(r.kind==='milk'&&t>=a&&t<b)marks+='<i class="rhythm-milk" style="left:'+Math.min(99,100*(t-a)/(b-a))+'%"></i>'}h+='<div class="rhythm-axis"><small>'+d.slice(5)+'</small><div class="rhythm-track">'+marks+'</div></div>'}return h+'</div>'}

function babyAge(){
 const now=new Date(),birth=new Date(2026,6,14);let months=(now.getFullYear()-2026)*12+now.getMonth()-6;
 if(now.getDate()<14)months--;months=Math.max(0,months);
 const anchor=new Date(2026,6+months,14);const days=Math.max(0,Math.round((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(anchor.getFullYear(),anchor.getMonth(),anchor.getDate()))/86400000));
 return Math.floor(months/12)>0?Math.floor(months/12)+'岁 '+months%12+'个月 '+days+'天':months+'个月 '+days+'天';
}
function routineData(all){
 const now=Date.now(),days=7,first=new Date();first.setDate(first.getDate()-days);first.setHours(0,0,0,0);
 const start=+first, today=dayKey(new Date());
 const milk=all.filter(r=>r.kind==='milk'&&+new Date(r.started_at)<=now).map(r=>+new Date(r.started_at)).sort((a,b)=>a-b);
 const sleeps=all.filter(r=>r.kind==='sleep'&&r.ended_at).map(r=>({s:+new Date(r.started_at),e:+new Date(r.ended_at)})).filter(r=>r.e>r.s&&r.e<=now).sort((a,b)=>a.s-b.s);
 const intervals=[];for(let i=1;i<milk.length;i++)if(milk[i]>=start&&milk[i]-milk[i-1]>0)intervals.push({s:milk[i-1],e:milk[i],d:milk[i]-milk[i-1]});
 const excluded=new Set();
 const sleepLengths=sleeps.filter(r=>r.s>=start&&r.e-r.s<3*3600000).map(r=>r.e-r.s);const wakes=[];for(let i=1;i<sleeps.length;i++)if(sleeps[i].s>=start&&sleeps[i].s-sleeps[i-1].e>0&&sleeps[i].s-sleeps[i-1].e<=12*3600000)wakes.push(sleeps[i].s-sleeps[i-1].e);
 const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
 const nights=new Map();for(const r of sleeps){if(r.s<start||r.e-r.s<3*3600000)continue;const d=new Date(r.s),h=d.getHours()+d.getMinutes()/60;if(h<17&&h>=5)continue;const night=new Date(d);if(h<5)night.setDate(night.getDate()-1);const k=dayKey(night);if(k>=today)continue;const prev=nights.get(k);if(!prev||r.s<prev.s)nights.set(k,{s:r.s,e:r.e,m:h<5?h+24:h});}
 for(const n of nights.values()){const candidates=intervals.filter(g=>g.s<n.e&&g.e>n.s);if(candidates.length)excluded.add(candidates.reduce((a,b)=>a.d>=b.d?a:b));}
 // If sleep data are missing, exclude the longest overnight interval per night only.
 const fallback=new Map();for(const g of intervals){const d=new Date(g.s);const night=new Date(d);if(d.getHours()<5)night.setDate(night.getDate()-1);const k=dayKey(night);night.setHours(17,0,0,0);const end=new Date(night);end.setDate(end.getDate()+1);end.setHours(5,0,0,0);if(!nights.has(k)&&g.s<+end&&g.e>+night&&g.d>=3*3600000){const prev=fallback.get(k);if(!prev||g.d>prev.d)fallback.set(k,g)}}
 for(const g of fallback.values())excluded.add(g);
 const gaps=intervals.filter(g=>!excluded.has(g)&&g.d<=12*3600000).map(g=>g.d);
 const bed=[...nights.values()].map(x=>x.m),nightDur=[...nights.values()].map(x=>x.e-x.s);const clock=h=>{const m=((Math.round(h*60)%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
 const observed=[];for(let i=1;i<=7;i++){const d=new Date();d.setDate(d.getDate()-i);const k=dayKey(d),[a,b]=bounds(k);const t=total(k);if(all.some(r=>r.kind==='milk'&&+new Date(r.started_at)>=a&&+new Date(r.started_at)<b)||t.s>0)observed.push(t)}
 const metric=(label,value,n)=>'<div class="card"><small>'+label+'</small><div class="metric">'+value+'</div><small>'+n+'</small></div>';
 const lastMilk=milk.at(-1),activeSleep=active(),lastWake=sleeps.filter(r=>r.e<=now).sort((a,b)=>b.e-a.e)[0];
 const estimate=(base,arr)=>{if(!base||arr.length<1)return '数据不足';const t=base+avg(arr);return new Date(t).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})+(t<now?'（已超过估计时间）':'')};
 const feedForecast=contextualInterval(intervals.filter(g=>!excluded.has(g)&&g.d<=12*3600000),lastMilk,now);
 const wakeSamples=[];for(let i=1;i<sleeps.length;i++){const d=sleeps[i].s-sleeps[i-1].e;if(sleeps[i].s>=start&&d>0&&d<=12*3600000)wakeSamples.push({s:sleeps[i-1].e,d})}
 const wakeForecast=contextualInterval(wakeSamples,lastWake?.e,now);
 const napForecast=contextualInterval(sleeps.filter(r=>r.s>=start&&r.e-r.s<3*3600000).map(r=>({s:r.s,d:r.e-r.s})),activeSleep?+new Date(activeSleep.started_at):0,now);
 return {gaps,wakes,sleepLengths,bed,nightDur,observed,avg,clock,estimate,lastMilk,activeSleep,lastWake,feedForecast,wakeForecast,napForecast,excluded:excluded.size};
}
function predictionPanel(all){const d=routineData(all);return '<div class="card"><h2>下次作息预测</h2><p>🍼 预计吃奶：<strong>'+d.estimate(d.lastMilk,d.gaps)+'</strong></p><p>🌙 预计睡觉：<strong>'+(d.activeSleep?'正在睡觉':d.estimate(d.lastWake?.e,d.wakes))+'</strong></p><small>基于最近7天已有记录；样本少时仅作初步估计</small></div>'}
function insightPanel(all){const {gaps,wakes,bed,nightDur,observed,avg,clock,excluded}=routineData(all);const metric=(label,value,n)=>'<div class="card"><small>'+label+'</small><div class="metric">'+value+'</div><small>'+n+'</small></div>';return '<div class="card"><h2>Yunshu Aria ☁️雲舒☁️ · 智能作息分析</h2><small>最近7天 · 根据实际记录估计</small><div class="grid">'+metric('平均夜间长睡眠开始',bed.length>=1?clock(avg(bed)):'数据不足',bed.length+' 晚有效记录')+metric('平均夜间长睡眠时长',nightDur.length>=1?dur(avg(nightDur)):'数据不足',nightDur.length+' 晚有效记录')+metric('平均吃奶间隔（去夜间长间隔）',gaps.length>=1?dur(avg(gaps)):'数据不足',gaps.length+' 个间隔 · 排除 '+excluded+' 个夜间间隔')+metric('平均清醒时长',wakes.length>=1?dur(avg(wakes)):'数据不足',wakes.length+' 个间隔')+metric('日均奶量',observed.length?Math.round(avg(observed.map(x=>x.m)))+' ml':'数据不足',observed.length+' 个有记录日')+metric('日均睡眠',observed.length?dur(avg(observed.map(x=>x.s))):'数据不足',observed.length+' 个有记录日')+'</div><small>夜间长睡眠定义：17:00 至次日05:00开始、连续至少3小时的已结束睡眠，每晚取最早符合条件的一次。吃奶间隔每晚排除与长睡眠重叠的最长一次；无长睡眠记录时排除符合夜间条件的最长间隔（至少3小时）。另排除超过12小时的间隔；缺失记录会影响结果。预测仅为历史规律参考，不是喂养或睡眠要求。</small></div>';
}

function nightStart(t){const h=new Date(t).getHours();return h>=17||h<5}

function babyPhrases(){return ["妈妈，我今天也好爱你呀！💕","妈妈今天也好漂亮呀！","想要妈妈一个大大的抱抱！","妈妈辛苦啦，记得好好休息哦！","妈妈笑起来最好看啦！","妈妈，你是我最温暖的小太阳！☀️","妈妈的怀抱有世界上最好闻的味道。","妈妈，送你一个甜甜的笑！","妈妈，今天也要好好吃饭哦！","妈妈，我想牵着你的手！","妈妈，陪我看看小云朵吧！","妈妈，你是我的最爱之一！","爸爸，你是我的超级英雄！","爸爸，快来亲亲我的小脸蛋！","爸爸工作辛苦啦，回来陪我玩呀！","爸爸，你今天有没有想我呀？","爸爸的肩膀是我的专属观景台！","爸爸，今天给我讲个故事吧！","爸爸，我今天也好爱你呀！💕","爸爸，今天带我去散步吧！","爸爸，送你一个甜甜的笑！","爸爸，记得好好吃饭哦！","爸爸，我想牵着你的手！","爸爸，今天也要开心鸭！","外公，我今天也好爱你呀！💕","外公，带我出去看看小云朵吧！","外公的抱抱好温暖呀！","外公，今天也要开开心心鸭！","外公，快来看看我的小脚丫！","外公，给我讲个故事吧！","外公，辛苦啦，记得休息哦！","外公，我想和你一起散步！","外公，送你一个甜甜的笑！","外公，你今天有没有想我呀？","外公，等我长大陪你去旅行！","外公，我的小手想牵你的大手！","爸爸妈妈，今天也要开开心心鸭！","今天带我出去玩好不好呀？","嘿嘿，我是不是世界上最可爱的宝宝？","今天也在努力长大哦！🌱","我最喜欢爸爸妈妈的怀抱啦！","今天想喝奶奶，也想要抱抱！","我的小脚丫是不是很可爱？","我虽然还不会说话，但我超爱你们！","今天也是被爱包围的一天呢！","等我长大了，带爸爸妈妈去旅行！","我负责可爱，你们负责开心！","爸爸妈妈，不要忘记好好吃饭哦！","想和你们一起去看蓝天白云！☁️","今天可以多抱我一会儿吗？","我的小手手想牵着你们的大手手。","我正在偷偷学习怎么叫爸爸妈妈呢！","今天也要收集好多好多快乐！","奶奶喝饱饱，觉觉睡好好！","爸爸妈妈，你们也要照顾好自己呀！","猜猜我今天又学会了什么？","我想看看外面的大世界！🌍","今天我们一起晒晒太阳吧！","我的小肚肚里装满了幸福！","雲舒给你们送来一朵小云彩！☁️","遇到不开心的事情，就来看看我呀！","今天也奖励爸爸妈妈一个甜甜的笑！","我长大一点点，你们就开心一点点！","我们一家人在一起，就是最好的时光。","爸爸妈妈，你们是我的整个世界。","今天有没有给我拍可爱的照片呀？","不许偷偷亲我，要光明正大地亲！","本宝宝宣布，今天是抱抱日！","我是爸爸妈妈的小小幸运星！⭐","我会慢慢长大，你们也要慢慢享受生活哦。","今天的烦恼，就交给小云朵带走吧！","谢谢爸爸妈妈陪我认识这个世界。","能成为你们的宝宝，我好幸福呀！❤️"]}

function babyMessageFor(d,now=Date.now(),role=''){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now));
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 const slot=Math.floor(Date.UTC(+p.year,+p.month-1,+p.day)/86400000)*6+Math.floor(+p.hour/4);
 const special=specialGreeting(p);if(special)return {text:special,kind:'normal'};
 if(d.lastMilk&&now-d.lastMilk>=0&&now-d.lastMilk<20*60000)return {text:'奶奶喝饱啦！好满足呀！💕',kind:'normal'};
 if(d.lastWake&&now-d.lastWake.e>=0&&now-d.lastWake.e<20*60000)return {text:'本宝宝睡醒啦，快来陪我玩！',kind:'normal'};
 const weather=weatherGreeting(now);if(weather&&slot%3===0)return {text:weather,kind:'normal'};
 if(+p.hour>=6&&+p.hour<8&&slot%2===1)return {text:'早安呀，我最爱的家人们！☀️',kind:'normal'};
 if(+p.hour>=20&&+p.hour<24&&slot%2===1)return {text:'今天也很幸福，晚安啦！',kind:'normal'};
 // Deterministic shuffled blocks, with no repeat at the boundary.
 const phrases=babyPhrases().filter(x=>{const roles=['爸爸','妈妈','外公'].filter(r=>x.includes(r));return roles.length!==1||roles[0]===role}),n=phrases.length;
 function permutation(block){let seed=(block^0x9e3779b9)>>>0;const a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
 const block=Math.floor(slot/n),index=((slot%n)+n)%n,a=permutation(block),prev=permutation(block-1);
 if(a[0]===prev[n-1])[a[0],a[1]]=[a[1],a[0]];
 return {text:phrases[a[index]],kind:'normal'};
}
let messageCache=null;
function updateBabyMessage(d){
 const el=$('babyMessage');if(!el)return;
 const now=Date.now();
 void refreshWeather();if(d)messageCache={data:d,time:now,generation};
 else if(!messageCache||messageCache.generation!==generation||now-messageCache.time>=15000)messageCache={data:routineData(merged()),time:now,generation};
 const data=messageCache.data;const role=messageRole(member?.display_name);const m=babyMessageFor(data,now,role);
 const overdue=(base,arr)=>Boolean(base&&arr.length&&now-base-data.avg(arr)>=30*60000);
 const milkPrompt=$('milkPrompt'),sleepPrompt=$('sleepPrompt');
 if(milkPrompt)milkPrompt.hidden=!overdue(data.lastMilk,data.feedForecast);
 if(sleepPrompt)sleepPrompt.hidden=Boolean(data.activeSleep)||!overdue(data.lastWake?.e,data.wakeForecast);
 if(el.textContent!==m.text)el.textContent=m.text;
 el.dataset.kind=m.kind;
}

function foodMeta(r){try{const x=JSON.parse(r.details);if(x&&typeof x.name==='string')return x}catch{}return {name:r.details||''}}
function foodArchive(all){const foods=all.filter(r=>r.kind==='food').sort((a,b)=>new Date(b.started_at)-new Date(a.started_at));const groups=new Map();for(const r of foods){const x=foodMeta(r),k=x.name.trim().toLocaleLowerCase();if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}return '<div class="card"><h2>🥣 辅食尝试档案</h2><button data-new="food" class="full">添加辅食尝试</button><p class="muted">已记录 '+groups.size+' 种食物 · '+foods.length+' 次尝试</p>'+([...groups.values()].map(rs=>'<div class="item"><strong>'+esc(foodMeta(rs[0]).name)+'</strong><p class="muted">'+rs.length+' 次 · '+(rs.some(r=>foodMeta(r).reaction==='疑似不适或过敏')?'曾记录疑似不适，请留意':'查看每次观察')+'</p>'+rs.map(entry).join('')+'</div>').join('')||'<p class="muted">暂无辅食记录</p>')+'</div>'}
function weeklyReport(all){const end=new Date();end.setHours(0,0,0,0);end.setDate(end.getDate()-(end.getDay()+6)%7);const start=new Date(end);start.setDate(start.getDate()-7);let m=0,n=0,s=0,longest=0,covered=0;for(let i=0;i<7;i++){const d=new Date(start);d.setDate(d.getDate()+i);const t=total(dayKey(d));m+=t.m;n+=t.n;s+=t.s;if(t.n||t.s)covered++}for(const r of all.filter(x=>x.kind==='sleep'&&x.ended_at)){const a=+new Date(r.started_at),b=+new Date(r.ended_at);if(a>=+start&&a<+end&&b>a)longest=Math.max(longest,b-a)}const metric=(l,v)=>'<div class="card"><small>'+l+'</small><div class="metric">'+v+'</div></div>';return '<div class="card"><h2>☁️雲舒☁️ 的每周小报告</h2><small>'+dayKey(start)+' 至 '+dayKey(new Date(+end-1))+' · 上一个完整自然周</small><p>爸爸、妈妈、外公，谢谢你们陪我长大！💕</p>'+(covered?'<div class="grid">'+metric('喝掉的奶奶',(m/1000).toFixed(2)+' L')+metric('睡觉觉',dur(s))+metric('吃奶次数',n+' 次')+metric('最长完整睡眠',longest?dur(longest):'暂无')+'</div><small>7天中 '+covered+' 天有吃奶或睡眠记录；仅统计已记录数据。</small>':'<p class="muted">上周暂无记录，继续记录就能看到周报啦。</p>')+'</div>'}
function specialGreeting(p){const y=+p.year,m=+p.month,d=+p.day;if(m===7&&d===14&&y>=2027)return '今天我 '+(y-2026)+' 岁啦！谢谢爸爸妈妈和外公！🎂';if(y===2027&&m===1&&d===14)return '今天我半岁啦！🎂';if(m===1&&d===1)return '新年快乐！我们一家人又开启新的一年啦！🎉';if(m===12&&d===25)return '圣诞快乐！想和你们一起看闪闪的灯！🎄';if(m===12&&d===24)return '平安夜快乐，给家人一个大大的抱抱！';try{const lunar=new Intl.DateTimeFormat('en-u-ca-chinese',{timeZone:'Europe/Berlin',month:'numeric',day:'numeric'}).formatToParts(new Date(Date.UTC(y,m-1,d,12)));if(lunar.find(x=>x.type==='month')?.value==='1'&&lunar.find(x=>x.type==='day')?.value==='1')return '新年好呀！祝爸爸妈妈和外公春节快乐！🧧'}catch{}return ''}
let weatherState=null,weatherAttempt=0,weatherBusy=false;
async function refreshWeather(){const now=Date.now();if(weatherBusy||now-weatherAttempt<30*60000||!navigator.onLine)return;weatherAttempt=now;weatherBusy=true;try{const res=await fetch('https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.405&current=weather_code,is_day&timezone=Europe%2FBerlin',{cache:'no-store'});if(!res.ok)throw Error('weather');const x=await res.json();if(Number.isFinite(x.current?.weather_code))weatherState={code:x.current.weather_code,day:x.current.is_day,time:Date.now()}}catch{}finally{weatherBusy=false}}
function weatherGreeting(now){if(!weatherState||now-weatherState.time>90*60000)return '';const {code,day}=weatherState;if([71,73,75,77,85,86].includes(code))return '外面有雪花呀，想和你们一起看看！❄️';if(code>=51&&code<=67||code>=80&&code<=82)return '外面下雨啦，我们在家一起玩吧！☔';if(day&&code<=1)return '今天阳光好好，带我出去玩吧！☀️';if(day&&code===2)return '天空有小云朵，像不像我呀？☁️';return ''}

let albumRows=[],albumUrls=new Map(),albumLoading=false,albumBusy=false,albumError='',albumMonth='',albumQuality='high',albumLoaded=false,albumToken=0;
const photoBucket=()=>db.storage.from('baby-photos');
function clearPhotoUrls(){for(const url of albumUrls.values())URL.revokeObjectURL(url);albumUrls.clear();const d=$('photoDialog');if(d?.open)d.close()}
function resetAlbum(){albumToken++;clearPhotoUrls();albumRows=[];albumLoaded=false;albumLoading=false;albumBusy=false;albumError='';albumMonth=''}
function photoAge(t){const d=new Date(t);let m=(d.getFullYear()-2026)*12+d.getMonth()-6;if(d.getDate()<14)m--;if(m<0)return '';const a=new Date(2026,6+m,14);const days=Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(a.getFullYear(),a.getMonth(),a.getDate()))/86400000);return m+'个月 '+days+'天'}
function photoMonth(r){return dayKey(new Date(r.captured_at)).slice(0,7)}
function albumNotice(t){albumError=t;if($('albumStatus'))$('albumStatus').textContent=t}
function renderAlbum(){
 if(tab!=='album'||!member)return;
 const used=albumRows.reduce((n,r)=>n+Number(r.bytes),0),months=[...new Set(albumRows.map(photoMonth))];
 if(!albumMonth||!months.includes(albumMonth))albumMonth=months[0]||dayKey(new Date()).slice(0,7);
 const rows=albumRows.filter(r=>photoMonth(r)===albumMonth);
 $('view').innerHTML='<div class="card"><h2>☁️雲舒☁️ 的成长相册</h2><p class="muted">私人家庭相册 · 拍照确认后自动上传</p><label>上传画质<select id="photoQuality"><option value="high">高清 · 2560px / JPEG 95%</option><option value="ultra">超高清 · 3200px / JPEG 95%</option><option value="original">原图 · 保留原始文件</option></select></label><div class="grid"><button class="primary" id="takePhoto">📷 拍照上传</button><button id="pickPhoto">▧ 选择照片</button></div><input hidden type="file" id="cameraFile" accept="image/*" capture="environment"><input hidden type="file" id="galleryFile" accept="image/*" multiple><p id="albumStatus" class="muted">'+esc(albumError||(albumLoading?'正在加载…':''))+'</p><p>相册文件约 '+(used/1000000).toFixed(1)+' MB / 1000 MB</p><div class="track"><div class="bar" style="width:'+Math.min(100,used/10000000)+'%"></div></div>'+(used>=800000000?'<p class="danger">相册接近免费容量，建议下载归档。</p>':'')+'<small>仅统计当前家庭照片索引，不代表项目全部实际用量。</small></div><div class="card"><div class="row"><select id="albumMonth" class="grow">'+(months.length?months:[albumMonth]).map(m=>'<option>'+m+'</option>').join('')+'</select><button id="albumRefresh">刷新</button></div><div class="photo-grid">'+rows.map(r=>'<button class="photo-tile" data-photo="'+r.id+'">'+(albumUrls.has(r.id)?'<img alt="家庭照片" src="'+albumUrls.get(r.id)+'">':'<span>▧</span>')+'<small>'+esc(r.caption||dayKey(new Date(r.captured_at)))+'</small></button>').join('')+'</div>'+(rows.length?'':'<p class="muted">这个月还没有照片。</p>')+'<button id="archivePhotos" class="full">下载本月 ZIP 归档</button></div>';
 $('photoQuality').value=albumQuality;$('albumMonth').value=albumMonth;
 $('takePhoto').disabled=$('pickPhoto').disabled=albumBusy||!albumLoaded;
 $('takePhoto').onclick=()=>$('cameraFile').click();$('pickPhoto').onclick=()=>$('galleryFile').click();
 $('photoQuality').onchange=e=>albumQuality=e.target.value;
 $('albumMonth').onchange=e=>{albumMonth=e.target.value;clearPhotoUrls();renderAlbum();void loadPhotoPreviews()};
 $('cameraFile').onchange=$('galleryFile').onchange=e=>{const files=Array.from(e.target.files||[]);if(files.length)void uploadPhotoBatch(files)};
 $('albumRefresh').onclick=()=>void loadAlbum();$('archivePhotos').onclick=()=>void archiveMonth();
 for(const b of document.querySelectorAll('[data-photo]'))b.onclick=()=>void openPhoto(b.dataset.photo);
}
async function loadAlbum(){if(!member||albumLoading||albumBusy)return;const g=generation,t=++albumToken;albumLoading=true;albumError='';renderAlbum();try{const all=[];for(let i=0;;i+=200){const batch=await call(db.from('baby_photos').select('*').eq('family_id',member.family_id).order('captured_at',{ascending:false}).order('id').range(i,i+199));all.push(...batch);if(batch.length<200)break}if(g!==generation||t!==albumToken)return;clearPhotoUrls();albumRows=all;albumLoaded=true;albumError=''}catch(e){if(g===generation&&t===albumToken){albumLoaded=false;albumError='相册未连接：'+error(e)+'。请确认已执行 V1.2.0 数据库升级。'}}finally{if(g===generation&&t===albumToken){albumLoading=false;renderAlbum();void loadPhotoPreviews()}}}
async function loadPhotoPreviews(){const g=generation,t=albumToken,month=albumMonth;const rows=albumRows.filter(r=>photoMonth(r)===month).slice(0,60);for(const r of rows){if(g!==generation||t!==albumToken||tab!=='album'||month!==albumMonth)return;if(albumUrls.has(r.id))continue;try{const blob=await call(photoBucket().download(r.object_path));if(g!==generation||t!==albumToken||tab!=='album'||month!==albumMonth)return;const url=URL.createObjectURL(blob);albumUrls.set(r.id,url);const b=document.querySelector('[data-photo="'+r.id+'"]');if(b){const img=document.createElement('img');img.src=url;img.alt='家庭照片';b.firstElementChild.replaceWith(img)}}catch{}}}
async function preparePhoto(file,quality){if(quality==='original'){if(!['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(file.type))throw Error('原图格式不支持，请选择高清模式');return file}const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const max=quality==='ultra'?3200:2560,scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('照片转换失败')),'image/jpeg',.95))}finally{URL.revokeObjectURL(url)}}
async function uploadPhoto(file,batch=false){if((albumBusy&&!batch)||!member||!albumLoaded)return false;const g=generation,fid=member.family_id,id=uuid(),path=fid+'/'+id;albumBusy=true;albumNotice('正在处理照片…');renderAlbum();let indexed=false,uploaded=false;try{const blob=await preparePhoto(file,albumQuality);if(blob.size>20971520)throw Error('照片超过20MB，请选择高清模式');if(g!==generation)return;albumNotice('正在上传，请保持 App 打开…');await call(db.from('baby_photos').insert({id,family_id:fid,object_path:path,captured_at:new Date().toISOString(),bytes:blob.size,mime:blob.type}));indexed=true;await call(photoBucket().upload(path,blob,{contentType:blob.type,upsert:false}));uploaded=true;if(g===generation)albumNotice('上传成功！');return true}catch(e){if(indexed&&!uploaded&&g===generation){try{await call(photoBucket().remove([path]));await call(db.from('baby_photos').delete().eq('id',id))}catch{}}if(g===generation)albumNotice('上传失败：'+error(e));return false}finally{if(g===generation&&!batch){albumBusy=false;const msg=albumError;await loadAlbum();albumNotice(msg)}}}
function photoExt(m){return ({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/heic':'heic','image/heif':'heif'})[m]||'img'}
function saveBlob(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)}
async function openPhoto(id,direction=0){const r=albumRows.find(x=>x.id===id);if(!r||!member)return;const g=generation;try{let url=albumUrls.get(id);if(!url){const blob=await call(photoBucket().download(r.object_path));if(g!==generation||tab!=='album')return;url=URL.createObjectURL(blob);albumUrls.set(id,url)}const d=$('photoDialog');d.innerHTML='<button id="photoTitle" class="photo-title" title="点击修改标题">'+esc(r.caption||dayKey(new Date(r.captured_at)))+'</button><div class="photo-stage"><img class="photo-large '+(direction>0?'slide-next':direction<0?'slide-prev':'')+'" alt="家庭照片" src="'+url+'"></div><p class="photo-meta">'+esc(dayKey(new Date(r.captured_at)))+' · '+esc(photoAge(r.captured_at))+'</p>'+'<div class="row photo-actions"><button id="photoClose" autofocus>关闭</button><button id="photoEdit">修改</button><button id="photoDownload">保存照片</button><button id="photoDelete" class="danger">删除</button></div><div id="photoEditFields" hidden></div>';if(!d.open)d.showModal();wirePhotoSwipe(d,id);$('photoTitle').onclick=()=>{const title=$('photoTitle');const input=document.createElement('input');input.className='photo-title-input';input.maxLength=500;input.value=r.caption||'';input.placeholder='输入照片标题';title.replaceWith(input);input.focus();let saving=false;const save=async()=>{if(saving)return;saving=true;try{const caption=input.value.trim();await call(db.from('baby_photos').update({caption}).eq('id',id));r.caption=caption;if(d.open&&input.isConnected){title.textContent=caption||dayKey(new Date(r.captured_at));input.replaceWith(title)}}catch(e){saving=false;alert(error(e))}};input.onblur=save;input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();void save()}if(e.key==='Escape'){saving=true;input.replaceWith(title)}}};$('photoClose').onclick=()=>d.close();$('photoEdit').onclick=()=>{const fields=$('photoEditFields');fields.hidden=false;fields.innerHTML='<label>照片日期<input id="photoDate" type="datetime-local" value="'+localInput(new Date(r.captured_at))+'"></label><label>备注<input id="photoCaption" maxlength="500" value="'+esc(r.caption)+'"></label><div class="row"><button id="photoSave">保存</button><button id="photoCancel">取消</button></div>';$('photoCancel').onclick=()=>{fields.hidden=true;fields.innerHTML=''};$('photoSave').onclick=async()=>{try{const date=new Date($('photoDate').value);if(!Number.isFinite(+date))throw Error('日期无效');await call(db.from('baby_photos').update({caption:$('photoCaption').value.trim(),captured_at:date.toISOString()}).eq('id',id));d.close();void loadAlbum()}catch(e){alert(error(e))}}};const saveButton=$('photoDownload');let shareFile=null;const filename=dayKey(new Date(r.captured_at))+'-'+id+'.'+photoExt(r.mime);saveButton.disabled=true;saveButton.textContent='准备照片…';fetch(url).then(res=>res.blob()).then(blob=>{shareFile=new File([blob],filename,{type:r.mime||blob.type});if(saveButton.isConnected){saveButton.disabled=false;saveButton.textContent='保存照片'}}).catch(()=>{if(saveButton.isConnected){saveButton.disabled=false;saveButton.textContent='下载照片'}});saveButton.onclick=async()=>{try{if(shareFile&&navigator.canShare?.({files:[shareFile]})){await navigator.share({files:[shareFile]});return}saveBlob(shareFile||await call(photoBucket().download(r.object_path)),filename)}catch(e){if(e.name!=='AbortError')alert(error(e))}};$('photoDelete').onclick=async()=>{if(!confirm('确定删除云端照片？请先下载备份。'))return;try{await call(photoBucket().remove([r.object_path]));await call(db.from('baby_photos').delete().eq('id',id));d.close();void loadAlbum()}catch(e){alert(error(e))}}}catch(e){alert(error(e))}}
async function archiveMonth(){if(albumBusy||!member)return;const rows=albumRows.filter(r=>photoMonth(r)===albumMonth);if(!rows.length)return;if(rows.reduce((s,r)=>s+Number(r.bytes),0)>150000000){alert('本月超过150MB，手机内存可能不足。请先单张下载，或在电脑端分批归档。');return}if(!window.JSZip){alert('ZIP组件未加载，请联网刷新');return}const g=generation;albumBusy=true;try{const zip=new JSZip();for(let i=0;i<rows.length;i++){if(g!==generation)return;const r=rows[i];albumNotice('归档 '+(i+1)+' / '+rows.length);zip.file(dayKey(new Date(r.captured_at))+'-'+r.id+'.'+photoExt(r.mime),await call(photoBucket().download(r.object_path)))}zip.file('metadata.json',JSON.stringify(rows.map(r=>({id:r.id,date:r.captured_at,caption:r.caption,age:photoAge(r.captured_at),mime:r.mime})),null,2));const blob=await zip.generateAsync({type:'blob',compression:'STORE'});if(g===generation){saveBlob(blob,'Yunshu-'+albumMonth+'.zip');albumNotice('归档已生成，请确认下载成功。云端照片未删除。')}}catch(e){albumNotice('归档失败：'+error(e))}finally{if(g===generation)albumBusy=false}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&tab==='album'&&!albumBusy)void loadAlbum()});

function messageRole(name){const n=String(name||'').trim().toLowerCase();if(/外公|姥爷|grandpa|grandfather/.test(n))return '外公';if(/爸爸|爸|父亲|dad|father|papa/.test(n))return '爸爸';if(/妈妈|妈|母亲|mom|mum|mother|mama/.test(n))return '妈妈';return ''}

function milkPresets(){try{const a=JSON.parse(localStorage.getItem('milk-presets:'+session.user.id));if(Array.isArray(a)&&a.length===4&&a.every(n=>Number.isInteger(n)&&n>=1&&n<=500))return a}catch{}return [120,150,180,200]}
function openPresets(){const d=$('presetDialog');d.innerHTML='<form id="presetForm"><h2>自定义快捷奶量</h2>'+milkPresets().map((n,i)=>'<label>按钮 '+(i+1)+'（ml）<input type="number" min="1" max="500" step="1" required id="preset'+i+'" value="'+n+'"></label>').join('')+'<div class="row"><button type="button" id="presetCancel">取消</button><button class="primary">保存</button></div></form>';d.showModal();$('presetCancel').onclick=()=>d.close();$('presetForm').onsubmit=e=>{e.preventDefault();const a=Array.from({length:4},(_,i)=>Number($('preset'+i).value));if(!a.every(n=>Number.isInteger(n)&&n>=1&&n<=500))return;localStorage.setItem('milk-presets:'+session.user.id,JSON.stringify(a));d.close();render()}}
function growthMeta(r){try{const x=JSON.parse(r.details);if(x&&['weight','length','head'].some(k=>Number.isFinite(x[k])&&x[k]>0))return x}catch{}return null}
function growthPanel(all){
 // WHO simplified girls monthly tables, birth through 12 months. Columns -2 SD, median, +2 SD.
 const ref={weight:[[2.4,3.2,4.2],[3.2,4.2,5.5],[3.9,5.1,6.6],[4.5,5.8,7.5],[5,6.4,8.2],[5.4,6.9,8.8],[5.7,7.3,9.3],[6,7.6,9.8],[6.3,7.9,10.2],[6.5,8.2,10.5],[6.7,8.5,10.9],[6.9,8.7,11.2],[7,8.9,11.5]],length:[[45.4,49.1,52.9],[49.8,53.7,57.6],[53,57.1,61.1],[55.6,59.8,64],[57.8,62.1,66.4],[59.6,64,68.5],[61.2,65.7,70.3],[62.7,67.3,71.9],[64,68.7,73.5],[65.3,70.1,75],[66.5,71.5,76.4],[67.7,72.8,77.8],[68.9,74,79.2]],head:[[31.5,33.9,36.2],[34.2,36.5,38.9],[35.8,38.3,40.7],[37.1,39.5,42],[38.1,40.6,43.1],[38.9,41.5,44],[39.6,42.2,44.8],[40.2,42.8,45.5],[40.7,43.4,46],[41.2,43.8,46.5],[41.5,44.2,46.9],[41.9,44.6,47.3],[42.2,44.9,47.6]]};
 const records=all.filter(r=>r.kind==='growth').map(r=>({r,x:growthMeta(r)})).filter(a=>a.x);
 function age(t){const d=new Date(t);return (Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2026,6,14))/86400000/30.4375}
 function chart(k,label,unit){const a=ref[k],pts=records.map(({r,x})=>({m:age(r.started_at),v:x[k]})).filter(p=>p.m>=0&&p.m<=12&&Number.isFinite(p.v)).sort((a,b)=>a.m-b.m);const lo=Math.min(...a.map(r=>r[0]),...pts.map(p=>p.v)),hi=Math.max(...a.map(r=>r[2]),...pts.map(p=>p.v));const x=m=>38+m/12*250,y=v=>150-(v-lo)/(hi-lo)*120;let h='<svg viewBox="0 0 320 180" width="100%" role="img" aria-label="'+label+' WHO参考曲线">';for(let i=0;i<=12;i+=3)h+='<text x="'+x(i)+'" y="168" text-anchor="middle" font-size="10" fill="currentColor">'+i+'</text>';for(let i=0;i<3;i++)h+='<polyline fill="none" stroke="'+(i===1?'#287b68':'#94a3b8')+'" stroke-width="1.5" points="'+a.map((r,j)=>x(j)+','+y(r[i])).join(' ')+'"/><text x="291" y="'+y(a[12][i])+'" font-size="9" fill="currentColor">'+['−2','0','+2'][i]+'</text>';h+='<polyline fill="none" stroke="#286ca8" stroke-width="2" points="'+pts.map(p=>x(p.m)+','+y(p.v)).join(' ')+'"/>'+pts.map(p=>'<circle cx="'+x(p.m)+'" cy="'+y(p.v)+'" r="3" fill="#286ca8"/>').join('')+'</svg>';const p=pts.at(-1);return '<h3>'+label+' ('+unit+')</h3>'+(p?'<p>最近：'+p.v+' '+unit+' · '+p.m.toFixed(1)+' 月龄</p>':'<p class="muted">暂无结构化测量记录</p>')+h}
 return '<div class="card"><h2>WHO 女宝宝成长曲线</h2><button data-new="growth" class="full">添加测量记录</button><small>0–12月龄 · WHO 月龄简表 −2 SD / 中位数 / +2 SD；蓝点为实测。月龄按平均月长近似，不提供精确百分位。旧文字记录可编辑补充数值。</small>'+chart('weight','体重','kg')+chart('length','卧位身长','cm')+chart('head','头围','cm')+'<small>仅供成长趋势参考，不用于诊断。<a href="https://www.who.int/tools/child-growth-standards/standards" target="_blank" rel="noopener">WHO 原始标准</a></small></div>';
}


const PUSH_KEY="BLqdvA2eb41AX7VOSQU-qpVzwVqDdZNvgruCsWQZxqV6Eif9_8qxtW3iCaLUPBX4Wq0d6SuoNFtkHha5iMgpnxs";

let pushBusy=false,pushText='',pushPrefs=null;
const pushFields=[['milk','吃奶超时'],['sleep','睡眠超时'],['vitamin','维生素D'],['calendar','家庭日程'],['todo','新增待办'],['shopping','新增购物'],['message','悄悄话'],['quiet','23:00–07:00 免打扰']];
function pushPanel(){let p={};try{p=JSON.parse(localStorage.getItem('push-prefs:'+session.user.id)||'{}')}catch{}return '<div class="card"><h2>🔔 通知设置</h2><p>系统权限：'+esc(typeof Notification==='undefined'?'不支持':({default:'尚未授权',granted:'已允许',denied:'已拒绝'}[Notification.permission]||'未知'))+'</p><p class="muted">公钥已配置。每台设备独立设置。</p>'+pushFields.map(([k,l])=>'<label class="row"><input type="checkbox" id="push_'+k+'" '+(p[k]!==false?'checked':'')+'>'+l+'</label>').join('')+'<label>超时分钟<select id="pushDelay">'+[15,30,60].map(n=>'<option '+(n===(p.delay||30)?'selected':'')+'>'+n+'</option>').join('')+'</select></label><button id="pushEnable" class="primary full">开启 / 保存通知</button><button id="pushTest" class="full">本机测试通知</button><button id="pushDisable" class="full">关闭本机通知</button><p id="pushStatus" role="status" aria-live="polite">'+esc(pushText||'尚未检查设备注册状态')+'</p></div>'}
function pushStatus(t){pushText=t;const el=$('pushStatus');if(el)el.textContent=t}
async function pushReady(){return await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Service Worker 未就绪，请联网刷新后重试')),10000))])}
async function pushSettings(enable,test=false){if(pushBusy)return;pushBusy=true;const g=generation;try{
 if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))throw Error('当前环境不支持推送，请从 iOS 16.4 或以上的主屏幕 App 打开');
 const prefs=Object.fromEntries(pushFields.map(([k])=>[k,$('push_'+k)?.checked??true]));prefs.delay=Number($('pushDelay')?.value||30);
 if(enable&&Notification.permission!=='granted'){
 if(Notification.permission==='denied')throw Error('系统通知权限已拒绝，请在 iPhone 设置中检查通知权限');
 // Must invoke permission directly in the click handler before awaiting anything else.
 const permission=Notification.requestPermission();pushStatus('正在请求系统通知授权…');if(await permission!=='granted')throw Error('未获得系统通知授权');
 }
 pushStatus('正在检查推送服务…');const reg=await pushReady();if(g!==generation)return;
 if(test){await reg.showNotification('☁️雲舒☁️',{body:'本机测试通知成功！'});pushStatus('本机测试通知已请求显示（不验证云端推送）');return}
 let sub=await reg.pushManager.getSubscription();if(!enable){if(sub){await call(db.from('push_devices').delete().eq('endpoint',sub.endpoint));await sub.unsubscribe()}pushStatus('已关闭本机通知');return}
 if(!sub){const raw=atob(PUSH_KEY.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(PUSH_KEY.length/4)*4,'='));sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(raw,c=>c.charCodeAt(0))})}
 if(g!==generation)return;await call(db.from('push_devices').upsert({user_id:session.user.id,endpoint:sub.endpoint,subscription:sub.toJSON(),prefs},{onConflict:'endpoint'}));localStorage.setItem('push-prefs:'+session.user.id,JSON.stringify(prefs));pushStatus('系统已授权，设备已注册，通知设置已保存。');
 }catch(e){pushStatus('操作失败：'+error(e))}finally{pushBusy=false}}
document.addEventListener('click',e=>{const id=e.target.closest('button')?.id;if(id==='pushEnable')void pushSettings(true);if(id==='pushDisable')void pushSettings(false);if(id==='pushTest')void pushSettings(true,true)});

function contextualInterval(samples,base,now=Date.now()){
 if(!base||!samples.length)return [];
 const hour=t=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t));return Number(p.find(x=>x.type==='hour').value)+Number(p.find(x=>x.type==='minute').value)/60};
 const sorted=samples.map(x=>x.d).sort((a,b)=>a-b),median=sorted[Math.floor(sorted.length/2)];
 const valid=samples.length>=5?samples.filter(x=>x.d>=median*.35&&x.d<=median*2.5):samples;
 const target=hour(base);let sum=0,w=0;
 for(const x of valid){const diff=Math.abs(hour(x.s)-target),dist=Math.min(diff,24-diff);const weight=Math.exp(-Math.max(0,now-x.s)/(4*86400000))*(valid.length>=4?(.25+.75*Math.exp(-dist*dist/18)):1);sum+=weight*x.d;w+=weight}
 return w?[sum/w]:[];
}

function actionFeedback(id){try{navigator.vibrate?.(35)}catch{}requestAnimationFrame(()=>{const b=$(id);if(b){b.classList.remove('action-flash');void b.offsetWidth;b.classList.add('action-flash')}})}
function timelineHtml(all){const [a,b]=bounds(dayKey(new Date())),now=Date.now(),x=t=>12+296*Math.max(0,Math.min(1,(t-a)/(b-a)));let svg='<svg viewBox="0 0 320 88" width="100%" role="img" aria-label="今日睡眠和吃奶时间轴">';for(let i=0;i<=24;i+=4){const p=12+296*i/24;svg+='<text x="'+p+'" y="12" font-size="9" fill="currentColor" text-anchor="middle">'+i+'</text><path d="M'+p+' 18V65" stroke="currentColor" opacity=".15"/>'}svg+='<rect x="12" y="24" width="296" height="22" rx="4" fill="currentColor" opacity=".08"/>';for(const r of all){const t=+new Date(r.started_at);if(r.kind==='sleep'){const e=r.ended_at?+new Date(r.ended_at):now;if(t<b&&e>a&&e>t)svg+='<rect x="'+x(t)+'" y="24" width="'+Math.max(1,x(e)-x(t))+'" height="22" rx="3" fill="#9375c4"/>'}if(r.kind==='milk'&&t>=a&&t<b&&t<=now)svg+='<circle cx="'+x(t)+'" cy="58" r="3.5" fill="#438bc7"/>'}svg+='<path d="M'+x(now)+' 18V68" stroke="#d97757" stroke-dasharray="3 2"/><text x="'+Math.max(22,Math.min(298,x(now)))+'" y="80" text-anchor="middle" font-size="10" fill="#d97757">现在</text></svg>';return '<div class="card"><h2>今日作息时间轴</h2>'+svg+'<small><span style="color:#9375c4">■</span> 睡眠　<span style="color:#438bc7">●</span> 喂奶</small></div>'}
function wirePhotoSwipe(d,id){const rows=albumRows.filter(r=>photoMonth(r)===albumMonth),i=rows.findIndex(r=>r.id===id);const img=d.querySelector('.photo-large');let x=0,y=0;const go=step=>{const r=rows[i+step];if(r&&$('photoEditFields')?.hidden)void openPhoto(r.id,step)};img.addEventListener('touchstart',e=>{if(e.touches.length!==1)return;x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});img.addEventListener('touchend',e=>{const t=e.changedTouches[0];if(!t)return;const dx=t.clientX-x,dy=t.clientY-y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)go(dx<0?1:-1)},{passive:true});const nav=document.createElement('div');nav.className='row';nav.innerHTML='<button id="photoPrev" '+(i<=0?'disabled':'')+'>‹ 上一张</button><small>'+(i+1)+' / '+rows.length+'</small><button id="photoNext" '+(i>=rows.length-1?'disabled':'')+'>下一张 ›</button>';nav.classList.add('photo-nav');d.querySelector('.photo-meta').after(nav);$('photoPrev').onclick=()=>go(-1);$('photoNext').onclick=()=>go(1)}

async function uploadPhotoBatch(files){if(albumBusy||!member||!albumLoaded)return;const g=generation;albumBusy=true;let ok=0;try{for(let i=0;i<files.length;i++){if(g!==generation)return;albumNotice('正在上传 '+(i+1)+' / '+files.length);if(await uploadPhoto(files[i],true))ok++}}finally{if(g===generation){albumBusy=false;await loadAlbum();albumNotice('上传完成：'+ok+' / '+files.length+' 张成功'+(ok<files.length?'，失败照片请重新选择上传。':''))}}}

function milkLearning(all,now=Date.now()){
 const rows=all.filter(r=>r.kind==='milk'&&!r.deleted&&Number(r.amount)>0&&Number(r.amount)<=500&&Number.isFinite(+new Date(r.started_at))&&+new Date(r.started_at)<=now).map(r=>({t:+new Date(r.started_at),v:Number(r.amount)})).sort((a,b)=>a.t-b.t);
 const day=86400000,H=3600000,weight=(t,at)=>Math.pow(2,-Math.max(0,at-t)/(8*day));
 const mean=(a,at)=>{let n=0,w=0;for(const r of a){const k=weight(r.t,at);n+=k*r.v;w+=k}return w?n/w:0};
 function predict(history,at,mode){
 const a=history.filter(r=>r.t>=at-30*day),last=a.at(-1);if(!last)return null;
 const mu=mean(a,at);if(mode===0)return mu;
 // Fit a single shrunk compensation coefficient, using only prior observations.
 let xy=0,xx=0;for(let i=1;i<a.length;i++){const prior=a.slice(0,i),m=mean(prior,a[i-1].t),x=m-a[i-1].v,y=a[i].v-m,w=weight(a[i].t,at);xy+=w*x*y;xx+=w*x*x}
 const beta=Math.max(-.8,Math.min(.8,xy/(xx+20000)));
 return Math.max(10,Math.min(500,mu+beta*(mu-last.v)));
 }
 const errors=[[],[]];for(let i=5;i<rows.length;i++){const hist=rows.slice(0,i),at=hist.at(-1).t;if(at<now-30*day)continue;for(let m=0;m<2;m++){const p=predict(hist,at,m);if(p!==null)errors[m].push({t:rows[i].t,e:Math.abs(p-rows[i].v),signed:p-rows[i].v})}}
 const mae=a=>{let n=0,w=0;for(const r of a){const k=weight(r.t,now);n+=k*r.e;w+=k}return w?n/w:null};
 const base=mae(errors[0]),alt=mae(errors[1]);const mode=rows.length>=20&&errors[1].length>=10&&alt<base*.9?1:0;
 const p=predict(rows,now,mode),e=errors[mode],err=mae(e);
 return {n:rows.length,p:p===null?null:Math.round(p/10)*10,mode,base,alt,err,count:e.length,within:e.length?e.filter(r=>r.e<=20).length/e.length:null};
}
function milkLearningText(all){const m=milkLearning(all);return m.p===null?'数据不足':m.p+' ml（'+(m.mode?'补偿模型':'近期加权')+'）'}
function milkLearningPanel(all){const m=milkLearning(all),fmt=v=>v===null?'—':Math.round(v)+' ml';return '<div class="card"><h2>奶量预测 · 自适应</h2><p>下次参考奶量：'+(m.p===null?'数据不足':m.p+' ml')+'</p><p>模型：'+(m.mode?'奶量补偿':'近期加权平均')+' · '+m.n+' 条记录</p><p>滚动历史模拟：'+m.count+' 次</p><p>基准 MAE：'+fmt(m.base)+' · 补偿 MAE：'+fmt(m.alt)+'</p><p>当前模型 MAE：'+fmt(m.err)+' · ±20 ml：'+(m.within===null?'—':Math.round(m.within*100)+'%')+'</p><small>最近30天训练，8天权重半衰期；每次记录自动重算。至少20条记录且补偿模型历史误差降低10%才启用。历史模拟并非独立前瞻验证；预测仅供准备奶量参考，按宝宝饥饱信号喂养。</small></div>'}
