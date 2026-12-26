{
const C=window.SITE,$=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const sb=supabase.createClient(C.supabaseUrl,C.supabaseKey);
const base=location.origin+location.pathname;
const temas=['Fé','Família','Gratidão','Descanso','Amizade','Oração','Esperança'];
const hoje=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(new Date());
const fmt=s=>{const[a,m,d]=s.split('-');return new Date(a,m-1,d).toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'})};
const guarda=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}},le=(k,p)=>{try{return JSON.parse(localStorage.getItem(k))??p}catch{return p}};
let posts=[],favs=le('re-favs',[]),z=le('re-letra',1),user=null,leitor=null,autora=false,tema='',ed=null,atual=null,rel,pronto=false,falha=false,novaSenha=false;

const aviso=m=>{$('aviso').textContent=m;$('aviso').hidden=false;clearTimeout(rel);rel=setTimeout(()=>$('aviso').hidden=true,7000)};
const erro=e=>{const c=e?.code||'',m=e?.message||'';
 if(c==='invalid_credentials')return'E-mail ou senha incorretos.';
 if(c==='email_not_confirmed')return'Confirme o seu e-mail antes de entrar. Procure o link na caixa de entrada e no spam.';
 if(c==='weak_password')return'Escolha uma senha mais forte, com pelo menos 8 caracteres.';
 if(c==='same_password')return'A nova senha precisa ser diferente da atual.';
 if(/rate_limit/.test(c))return'Muitas tentativas agora. Espere alguns minutos e tente de novo.';
 if(c==='42501'||/row-level security/.test(m))return'Só a conta autora pode fazer isso.';
 return'Não deu certo. Confira a internet e tente de novo.'};
const ocupa=async(b,f)=>{if(b.disabled)return;b.disabled=true;try{await f()}catch(e){console.error(e);aviso(erro(e))}finally{b.disabled=false}};
const ok=r=>{if(r.error)throw r.error;return r.data};

const deLinha=p=>({id:p.id,t:p.titulo,c:p.tema,d:p.publica_em,v:p.versiculo||'',r:p.referencia||'',x:p.reflexao,a:p.audio_url,i:p.imagem_url,y:p.video_url});
const carrega=async()=>{try{
 const inteiros=ok(await sb.from('devocionais').select('*').order('publica_em',{ascending:false}).order('criado_em',{ascending:false})).map(deLinha);
 if(user)posts=inteiros;
 else posts=ok(await sb.rpc('lista_titulos')).map(p=>inteiros.find(q=>q.id===p.id)||deLinha(p));
 falha=false}catch(e){console.error(e);falha=true}
 pronto=true;mostra()};
const conta=async s=>{user=s?.user||null;leitor=null;autora=false;
 if(user)try{
  autora=ok(await sb.rpc('eh_autora'))===true;
  leitor=ok(await sb.from('leitores').select('nome,aceita_email').eq('user_id',user.id).maybeSingle());
  const m=user.user_metadata||{};
  if(!leitor&&m.nome)leitor=ok(await sb.from('leitores').insert({nome:String(m.nome).slice(0,80),aceita_email:m.aceita_email===true}).select('nome,aceita_email').single());
 }catch(e){console.error(e)}
 await carrega()};

const arq={'Fé':'fe','Família':'familia','Gratidão':'gratidao','Descanso':'descanso','Amizade':'amizade','Oração':'oracao','Esperança':'esperanca'},capa=p=>linkhttps(p.i)||`img/${arq[p.c]||'ler'}.svg`;
const vis=()=>posts.filter(p=>p.d<=hoje());
const item=p=>{const l=(p.x||'').split('\n')[0];return`<a class="item" href="#d-${esc(p.id)}"><img src="${esc(capa(p))}" alt="" loading="lazy"><div><small>${esc(p.c)}, ${fmt(p.d)}</small><h3>${esc(p.t)}</h3><p>${p.x?esc(l.slice(0,120))+(l.length>120?'…':''):'Faça o cadastro gratuito para ler.'}</p></div></a>`};
const lista=()=>{const so=location.hash==='#favoritos',q=$('busca').value.trim().toLowerCase();
 const r=vis().filter(p=>(!so||favs.includes(p.id))&&(!tema||p.c===tema)&&(!q||[p.t,p.x,p.v,p.r].join(' ').toLowerCase().includes(q)));
 $('ttodos').textContent=so?'Seus favoritos':'Todos os devocionais';$('itens').innerHTML=r.map(item).join('');
 $('vazio').hidden=!!r.length;$('vazio').textContent=falha?'Não foi possível carregar os devocionais. Atualize a página.':!pronto?'Carregando…':!vis().length?'O primeiro devocional chega em breve. Enquanto isso, conheça os temas.':so&&!favs.length?'Você ainda não guardou nenhum. Abra um devocional e toque em “Guardar”.':'Nada encontrado. Tente outra palavra ou outro tema.';
 $('tvazio').hidden=!!vis().length;$('busca').hidden=$('temas').hidden=!vis().length;$('temas').innerHTML=['',...temas].map(t=>`<button data-t="${t}" aria-pressed="${t===tema}">${t||'Todos'}</button>`).join('')};
const linkhttps=u=>/^https:\/\//i.test(u||'')?u:'';
const idyt=u=>{try{const l=new URL(u),h=l.hostname.replace(/^(www|m)\./,'');const i=h==='youtu.be'?l.pathname.slice(1):h==='youtube.com'?(l.searchParams.get('v')||l.pathname.split('/')[2]):'';return/^[\w-]{11}$/.test(i||'')?i:''}catch{return''}};
const cala=()=>{try{speechSynthesis.cancel()}catch{}$('voz').textContent='Ouvir agora'};
const texto=p=>[p.t,p.v&&`“${p.v}” ${p.r}`,p.x].filter(Boolean).join('\n\n');
const link=p=>base+'#d-'+p.id;
const ler=()=>{const p=atual;$('lmeta').textContent=p.c+', '+fmt(p.d);$('ltit').textContent=p.t;$('lver').textContent=p.v;$('lref').textContent=p.r;$('ltxt').textContent=p.x||'';$('ltxt').style.setProperty('--z',z);
 $('porta').hidden=!!p.x;$('corpo').hidden=!p.x;
 const f=favs.includes(p.id);$('fav').textContent=f?'Guardado':'Guardar';$('fav').setAttribute('aria-pressed',f);$('fav').className=f?'main':'';$('ledit').hidden=!autora;
 $('zap').href='https://wa.me/?text='+encodeURIComponent('*'+p.t+'*\n'+link(p))};
const midia=p=>{cala();const a=linkhttps(p.a),y=idyt(p.y),i=linkhttps(p.i);
 $('som').hidden=!a;$('voz').hidden=!!a;if(a)$('som').src=a;else $('som').removeAttribute('src');$('aobs').textContent=a?'':'Leitura automática do celular ou computador.';
 $('cvideo').hidden=!y;$('video').innerHTML=y?`<iframe src="https://www.youtube-nocookie.com/embed/${y}" title="Vídeo do devocional" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>`:'';
 $('limg').hidden=false;$('limg').src=capa(p);$('limg').className=i?'':'gen';$('limg').alt=i?'Arte do devocional':''};
let auto='',achado=null,vez=0,relogio;
const recado=(m,b)=>{$('f-m').textContent=m;$('f-u').hidden=!b};
const usa=()=>{$('f-v').value=auto=achado.texto;recado('Versículo preenchido. Você pode ajustar o texto.')};
const versiculo=async()=>{const n=++vez,q=$('f-r').value;achado=null;if(!q.trim())return recado('');
 try{const x=await Biblia.busca(q,$('f-b').value);if(n!==vez)return;if(!x)return recado('Escreva livro, capítulo e versículo, como Josué 1:9.');
  achado=x;if(document.activeElement!==$('f-r'))$('f-r').value=x.ref;const v=$('f-v').value.trim();
  if(!v||v===auto)usa();else if(v===x.texto)recado('');else recado('O versículo já tem um texto seu.',true)
 }catch(e){if(n===vez)recado(e.aviso||'Não consegui buscar agora. Você pode escrever o versículo.')}};
const zera=()=>{vez++;clearTimeout(relogio);auto='';achado=null;recado('');$('f-b').value=le('re-biblia','bpm')==='blivre'?'blivre':'bpm'};
const limpa=()=>{ed=null;$('form').reset();zera();$('f-d').value=hoje();$('ftit').textContent='Novo devocional';$('salvar').textContent='Publicar';$('cancelar').hidden=true};
const edita=p=>{ed=p.id;$('form').reset();zera();$('f-t').value=p.t;$('f-c').value=p.c;$('f-d').value=p.d;$('f-v').value=p.v;$('f-r').value=p.r;$('f-x').value=p.x;$('f-y').value=p.y||'';$('ftit').textContent='Editar devocional';$('salvar').textContent='Salvar alterações';$('cancelar').hidden=false};
const meus=()=>{$('meus').innerHTML=posts.map(p=>`<div class="meu"><h3>${esc(p.t)}</h3><span class="meta">${p.d>hoje()?'Agendado para':'Publicado em'} ${fmt(p.d)}</span><div class="row"><button data-e="${esc(p.id)}">Editar</button><button data-a="${esc(p.id)}">Apagar</button><button data-z="${esc(p.id)}">Copiar para o WhatsApp</button></div></div>`).join('')||'<p style="margin-top:20px">Nenhum texto ainda. Escreva o primeiro.</p>'};
const cads=()=>{$('fora').hidden=!!user;$('cok').hidden=!user;$('fnova').hidden=!user||!novaSenha;
 if(user){$('coi').textContent='Que bom ter você aqui'+(leitor?.nome?', '+leitor.nome.split(' ')[0]:'')+'!';$('cmail').textContent=user.email;$('cav').checked=!!leitor?.aceita_email;$('cavl').hidden=!leitor}};

const mostra=()=>{const h=location.hash.slice(1);let v={mentorias:'ment',sobre:'sobre',cadastro:'cad',privacidade:'priv'}[h]||'hoje';
 if(h==='todos'||h==='favoritos')v='todos';else if(h==='publicar')v=autora?'pub':'cad';
 else if(h.startsWith('d-')){atual=posts.find(p=>p.id===h.slice(2));if(atual)v='ler'}
 for(const s of['hoje','todos','ler','pub','ment','sobre','cad','priv'])$('v-'+s).hidden=s!==v;
 $('navpub').hidden=!autora;$('navcad').textContent=user?'Minha conta':'Entrar';$('tabcad').textContent=user?'Conta':'Entrar';$('chama').hidden=!!user;
 document.querySelectorAll('nav a,.tabs a').forEach(a=>a.hash===(v==='hoje'?'#inicio':location.hash)?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 cala();$('som').pause();if(v!=='ler')$('video').innerHTML='';
 if(v==='hoje'){const[p,...r]=vis();$('hler').hidden=!p;$('hdata').textContent=p?fmt(p.d):'';$('htit').textContent=p?p.t:falha?'Não foi possível carregar':pronto?'O primeiro devocional vem aí':'Devocional do dia';$('hver').textContent=p?(p.v?`“${p.v}” ${p.r}`:''):falha?'Confira a internet e atualize a página.':pronto?'Volte em breve para ler, ouvir e assistir.':'Carregando…';if(p)$('hler').href='#d-'+p.id;$('brec').hidden=!r.length;$('recentes').innerHTML=r.slice(0,4).map(item).join('')}
 if(v==='todos')lista();if(v==='ler'){ler();midia(atual)}if(v==='pub')meus();if(v==='cad')cads()};

// Textos que vêm do config.js
const lm=linkhttps(C.linkMentoria);$('comprar').hidden=!lm;if(lm)$('comprar').href=lm;$('embreve').hidden=!!lm;$('preco').textContent=C.precoMentoria||(lm?'':'Em breve');
$('contato').textContent=C.contato||'pelas redes sociais da Pastora Rute Ester';
$('redes').innerHTML=Object.entries(C.redes||{}).filter(([,u])=>linkhttps(u)).map(([n,u])=>`<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('');
const canal=(C.redes||{})['Canal do WhatsApp']||'',temCanal=/^https:\/\/(www\.)?whatsapp\.com\/channel\/[\w-]+/i.test(canal);
$('bcanal').hidden=!temCanal;document.querySelectorAll('[data-canal]').forEach(a=>{a.hidden=!temCanal;if(temCanal)a.href=canal});
$('f-c').innerHTML=temas.map(t=>`<option>${t}</option>`).join('');limpa();

document.querySelectorAll('[data-temas]').forEach(d=>{d.innerHTML=temas.map(t=>`<button data-t="${t}"><img src="img/${arq[t]}.svg" alt="" loading="lazy"><span>${t}</span></button>`).join('');d.onclick=e=>{const b=e.target.closest('button');if(!b)return;tema=b.dataset.t;$('busca').value='';if(location.hash==='#todos'){lista();scrollTo(0,0)}else location.hash='todos'}});
addEventListener('hashchange',()=>{mostra();scrollTo(0,0)});
$('busca').oninput=lista;$('temas').onclick=e=>{const b=e.target.closest('button');if(b){tema=b.dataset.t;lista()}};
$('mais').onclick=()=>{z=Math.min(1.6,z+.15);guarda('re-letra',z);ler()};$('menos').onclick=()=>{z=Math.max(.85,z-.15);guarda('re-letra',z);ler()};
$('fav').onclick=()=>{favs=favs.includes(atual.id)?favs.filter(i=>i!==atual.id):[...favs,atual.id];guarda('re-favs',favs);ler()};
$('copiar').onclick=async()=>{try{await navigator.clipboard.writeText(texto(atual));aviso('Texto copiado.')}catch{aviso('Não deu para copiar. Selecione o texto e copie.')}};
$('voz').onclick=()=>{try{if(speechSynthesis.speaking)return cala();const u=new SpeechSynthesisUtterance(texto(atual));u.lang='pt-BR';u.rate=.95;u.onend=u.onerror=()=>$('voz').textContent='Ouvir agora';speechSynthesis.speak(u);$('voz').textContent='Parar'}catch{$('aobs').textContent='Este navegador não tem leitura em voz alta.'}};
$('f-r').oninput=()=>{vez++;clearTimeout(relogio);relogio=setTimeout(versiculo,600)};$('f-r').onchange=()=>{clearTimeout(relogio);versiculo()};
$('f-b').onchange=()=>{guarda('re-biblia',$('f-b').value);versiculo()};$('f-u').onclick=usa;
$('ledit').onclick=()=>{edita(atual);location.hash='publicar'};$('cancelar').onclick=limpa;

// Conta
$('fcad').onsubmit=e=>{e.preventDefault();ocupa(e.submitter,async()=>{const nome=$('c-n').value.trim();if(!nome)return aviso('Escreva o seu nome.');
 const d=ok(await sb.auth.signUp({email:$('c-e').value.trim(),password:$('c-s').value,options:{emailRedirectTo:base,data:{nome,aceita_email:$('c-av').checked}}}));
 $('fcad').reset();aviso(d.session?'Cadastro concluído.':'Falta um passo: abra o link que enviamos para o seu e-mail.')})};
$('fent').onsubmit=e=>{e.preventDefault();ocupa(e.submitter,async()=>{ok(await sb.auth.signInWithPassword({email:$('l-e').value.trim(),password:$('l-s').value}));$('fent').reset();aviso('Você entrou.')})};
$('esqueci').onclick=e=>ocupa(e.target,async()=>{const m=$('l-e').value.trim();if(!m||!$('l-e').checkValidity())return aviso('Escreva o seu e-mail acima e toque de novo.');ok(await sb.auth.resetPasswordForEmail(m,{redirectTo:base}));aviso('Se houver uma conta com esse e-mail, o link chega em alguns minutos.')});
$('troca').onclick=()=>{novaSenha=!novaSenha;cads()};
$('fnova').onsubmit=e=>{e.preventDefault();ocupa(e.submitter,async()=>{ok(await sb.auth.updateUser({password:$('n-s').value}));$('fnova').reset();novaSenha=false;cads();aviso('Senha salva.')})};
$('sair').onclick=e=>ocupa(e.target,async()=>{ok(await sb.auth.signOut({scope:'local'}));location.hash='inicio'});
$('cav').onchange=e=>ocupa(e.target,async()=>{const q=e.target.checked;const r=await sb.from('leitores').update({aceita_email:q}).eq('user_id',user.id);if(r.error){e.target.checked=!q;throw r.error}leitor.aceita_email=q;aviso(q?'Você vai receber os avisos por e-mail.':'Você não vai mais receber os avisos.')});
$('apaga').onclick=e=>ocupa(e.target,async()=>{if(!confirm('Apagar a sua conta e os seus dados? Não dá para desfazer.'))return;ok(await sb.rpc('apagar_minha_conta'));await sb.auth.signOut({scope:'local'});location.hash='inicio';aviso('Conta apagada.')});

// Publicação (o banco recusa quem não é autora, mesmo que chegue até aqui)
const envia=async(f,max)=>{if(f.size>max*1048576)throw Object.assign(new Error('grande'),{aviso:`O arquivo “${f.name}” passa de ${max} MB. Envie um menor.`});
 const ext=(f.name.split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,5),n=crypto.randomUUID()+'.'+ext;
 ok(await sb.storage.from('midia').upload(n,f,{contentType:f.type}));return sb.storage.from('midia').getPublicUrl(n).data.publicUrl};
const tira=async us=>{const n=us.filter(Boolean).map(u=>u.split('/midia/')[1]).filter(Boolean);if(n.length)await sb.storage.from('midia').remove(n)};
$('form').onsubmit=e=>{e.preventDefault();const b=$('salvar'),rot=b.textContent;ocupa(b,async()=>{
 const v=i=>$(i).value.trim(),l={titulo:v('f-t'),tema:v('f-c'),publica_em:v('f-d'),versiculo:v('f-v')||null,referencia:v('f-r')||null,reflexao:v('f-x'),video_url:v('f-y')||null};
 if(!l.titulo||!l.reflexao)return aviso('Preencha o título e a reflexão.');
 if(l.video_url&&!idyt(l.video_url))return aviso('Use o link de um vídeo do YouTube, como https://youtu.be/...');
 const novos=[];try{const era=posts.find(p=>p.id===ed),fa=$('f-a').files[0],fi=$('f-i').files[0],velhos=[];b.textContent='Enviando…';
  if(fa){novos.push(l.audio_url=await envia(fa,45));velhos.push(era?.a)}
  if(fi){novos.push(l.imagem_url=await envia(fi,8));velhos.push(era?.i)}
  ok(ed?await sb.from('devocionais').update(l).eq('id',ed).select('id').single():await sb.from('devocionais').insert(l).select('id').single());
  await tira(velhos);limpa();await carrega();aviso(era?'Alterações salvas.':l.publica_em>hoje()?'Agendado para '+fmt(l.publica_em)+'.':'Publicado.');
 }catch(x){b.textContent=rot;tira(novos);if(x.aviso)return aviso(x.aviso);throw x}})};
$('meus').onclick=e=>{const b=e.target.closest('button');if(!b)return;const p=posts.find(p=>p.id===(b.dataset.e||b.dataset.a||b.dataset.z));
 if(b.dataset.e){edita(p);$('ftit').scrollIntoView();$('f-t').focus()}
 else if(b.dataset.a)ocupa(b,async()=>{if(!confirm(`Apagar “${p.t}”? Não dá para desfazer.`))return;ok(await sb.from('devocionais').delete().eq('id',p.id).select('id').single());await tira([p.a,p.i]);if(ed===p.id)limpa();await carrega();aviso('Devocional apagado.')});
 else navigator.clipboard.writeText('*'+p.t+'*\n'+(p.v?'_'+p.v+'_ '+p.r+'\n':'')+'\nLeia, ouça ou assista:\n'+link(p)).then(()=>aviso('Mensagem copiada. É só colar no canal.'),()=>aviso('Não deu para copiar neste navegador.'))};

// Links de e-mail (confirmação, convite e nova senha) chegam pelo endereço da página
const chegada=location.hash;if(/type=(invite|recovery)/.test(chegada))novaSenha=true;
if(/error_code=/.test(chegada)){history.replaceState(null,'',base);setTimeout(()=>aviso('Este link venceu ou já foi usado. Peça um novo.'),300)}
mostra();
sb.auth.onAuthStateChange((ev,s)=>{if(ev==='PASSWORD_RECOVERY')novaSenha=true;
 if(ev==='TOKEN_REFRESHED'||ev==='USER_UPDATED'||(ev==='SIGNED_IN'&&user&&s?.user.id===user.id))return;
 setTimeout(async()=>{await conta(s);if(user&&novaSenha&&location.hash!=='#cadastro')location.hash='cadastro'},0)});
}
