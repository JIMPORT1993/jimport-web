(()=>{
 const dashboard=document.getElementById('dashboard');
 if(!dashboard||document.getElementById('jimportSocialStudioLink'))return;
 const panel=document.createElement('section');
 panel.id='jimportSocialStudioLink';panel.className='panel';
 panel.innerHTML=`<div style="padding:20px;border-radius:16px;background:linear-gradient(135deg,#132236,#253b53);color:white">
 <small style="color:#a6ffe0;letter-spacing:2px">JIMPORT · MARKETING</small>
 <h2 style="color:white;margin:8px 0 16px">Elige tu estudio</h2>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:14px">
 <div style="background:#ffffff0d;padding:16px;border-radius:12px"><h3 style="color:white;margin:0">JIMPORT Studio</h3>
 <p style="color:#e4efff">Versión original con tus campañas, carruseles e historial de publicaciones.</p>
 <a href="/social-studio.html" style="display:inline-block;padding:12px;background:white;color:#132236;border-radius:9px;font-weight:700;text-decoration:none">Abrir Studio original →</a></div>
 <div style="background:#ffffff0d;padding:16px;border-radius:12px"><h3 style="color:#a6ffe0;margin:0">JIMPORT Studio Plus</h3>
 <p style="color:#e4efff">Flyers con características, guiones y videos con tu propia narración.</p>
 <a href="/studio-plus.html" style="display:inline-block;padding:12px;background:#92ffdb;color:#12352a;border-radius:9px;font-weight:700;text-decoration:none">Abrir Studio Plus →</a></div>
 </div></div>`;
 dashboard.prepend(panel);
})();
