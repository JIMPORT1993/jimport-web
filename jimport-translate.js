// Traducción local de Chrome; no envía datos a servicios externos.
window.JIMPORT_TRANSLATE_ES=async function(text){
 const original=String(text||'');
 const english=/\b(the|with|for|and|your|charging|compatible with|features|designed|supports|built-in|cable length|fast charging|noise cancellation)\b/i.test(original);
 if(!english)return original;
 if(globalThis.Translator){let translator;try{
 const options={sourceLanguage:'en',targetLanguage:'es'};
 if(await Translator.availability(options)!=='unavailable'){
 translator=await Translator.create(options);
 const lines=[];for(const line of original.split('\n'))lines.push(line.trim()?await translator.translate(line):line);
 const translated=lines.join('\n');if(translated.trim())return translated;
 }
 }catch(e){console.warn('Traducción local no disponible',e);}finally{translator?.destroy?.();}}
 const translated=prompt('La traducción automática de Chrome no está disponible. Pega una traducción al español del texto siguiente (Cancelar conserva el original para revisión):\n\n'+original, '');
 return translated?.trim()||original;
};
