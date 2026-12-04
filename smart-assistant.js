(() => {
 const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const rules={charger:/cargador|charger|adaptador de corriente/,cable:/cable/,audio:/audifono|auricular|headphone|earbud/,bank:/power\s*bank|bateria portatil/};
 function rank(p,type,device,model){
 const title=normalize([p.name,p.category].join(' '));
 const text=normalize([p.name,p.model,p.description,JSON.stringify(p.specifications||''),JSON.stringify(p.features||'')].join(' '));
 if(!rules[type].test(title))return null;
 if(type==='charger' && /power\s*bank|cargador inalambrico|cargador de auto/.test(title))return null;
 const stock=normalize(p.stock); if(/agot|sin stock|no disponible|lleg|proxim|pedido/.test(stock))return null;
 const usb=/usb[ -]?c|tipo[ -]?c/.test(text), pps=/\bpps\b/.test(text), pd=/power delivery|\bpd\b/.test(text);
 let score=0,notes=[];
 if(type==='charger'){
 if(device==='samsung'){if(pps){score+=8;notes.push('PPS indicado en la ficha');}if(pd){score+=3;notes.push('USB Power Delivery indicado');}if(usb)score+=2;}
 else if(pd){score+=4;notes.push('USB Power Delivery indicado');}
 if(device==='laptop' && /\b(65|67|100|120|140|160)\s*w\b/.test(text))score+=3;
 }
 if(model && text.includes(normalize(model))){score+=5;notes.push('Modelo mencionado en la ficha');}
 if(device==='iphone' && /iphone/.test(text))score+=3;
 if(/^(en stock|disponible)$/.test(stock))score+=2;
 return {score,notes:notes.length?notes.join(' · '):'Consulta compatibilidad con tu modelo'};
 }
 window.JIMPORT_SMART_RANK=rank;
})();
