"use client";
import React, { useState } from "react";
import { submitVerifiedOrderReviews } from "@/lib/actions/reviews";
type Product = { id: string; name: string };
function Stars({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return <div className="flex gap-1" role="radiogroup" aria-label="Calificación">{[1,2,3,4,5].map((n) => <button key={n} type="button" role="radio" aria-checked={value===n} aria-label={n+" estrellas"} onClick={() => onChange(n)} className={"text-2xl "+(n<=value?"text-amber-400":"text-slate-600")}>★</button>)}</div>;
}
export function OrderReviewForm({ trackingCode, products, deliveryDays }: { trackingCode: string; products: Product[]; deliveryDays: number | null }) {
  const [phone,setPhone]=useState("");
  const [ratings,setRatings]=useState<Record<string,number>>({});
  const [qualities,setQualities]=useState<Record<string,"GOOD"|"REGULAR"|"BAD">>({});
  const [comments,setComments]=useState<Record<string,string>>({});
  const [deliveryRating,setDeliveryRating]=useState(0);
  const [deliveryComment,setDeliveryComment]=useState("");
  const [loading,setLoading]=useState(false);
  const [message,setMessage]=useState("");
  const submit=async(e:React.FormEvent)=>{e.preventDefault();setMessage("");if(products.some(p=>!ratings[p.id]||!qualities[p.id])){setMessage("Califica cada producto antes de enviar.");return;}setLoading(true);try{const result=await submitVerifiedOrderReviews({trackingCode,phone,productReviews:products.map(p=>({productId:p.id,rating:ratings[p.id],quality:qualities[p.id],comment:comments[p.id]})),deliveryRating,deliveryComment});setMessage(result.success?"Opiniones guardadas. Gracias por compartir tu experiencia.":result.error||"No se pudieron guardar las opiniones.");}catch{setMessage("No se pudo conectar con el servidor.");}finally{setLoading(false);}};
  return <form onSubmit={submit} className="space-y-5">
    <div><label className="mb-2 block text-xs font-bold uppercase text-slate-300">Teléfono usado en la compra</label><input value={phone} onChange={e=>setPhone(e.target.value)} inputMode="tel" autoComplete="tel" required className="w-full rounded-xl border border-slate-700 bg-[#090e1a] p-3 text-white" placeholder="Tu número de teléfono"/></div>
    {products.map(product=><section key={product.id} className="rounded-2xl border border-slate-800 bg-[#090e1a] p-4">
      <h2 className="font-bold text-white">{product.name}</h2>
      <p className="mt-3 text-xs font-bold uppercase text-slate-400">Calidad del producto</p><Stars value={ratings[product.id]||0} onChange={v=>setRatings(s=>({...s,[product.id]:v}))}/>
      <div className="mt-3 flex flex-wrap gap-2">{([{v:"GOOD",t:"Buena calidad"},{v:"REGULAR",t:"Regular"},{v:"BAD",t:"Mala calidad"}] as const).map(q=><button key={q.v} type="button" onClick={()=>setQualities(s=>({...s,[product.id]:q.v}))} className={"rounded-full border px-3 py-2 text-xs font-bold "+(qualities[product.id]===q.v?"border-[#cca758] bg-[#cca758]/15 text-[#cca758]":"border-slate-700 text-slate-300")}>{q.t}</button>)}</div>
      <textarea value={comments[product.id]||""} onChange={e=>setComments(s=>({...s,[product.id]:e.target.value}))} maxLength={1000} rows={2} className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white" placeholder="¿Cómo te salió el producto? (opcional)"/>
    </section>)}
    <section className="rounded-2xl border border-slate-800 bg-[#090e1a] p-4"><h2 className="font-bold text-white">Tiempo y experiencia de entrega</h2>{deliveryDays!==null&&<p className="mt-1 text-xs text-slate-400">Tiempo registrado: {deliveryDays===0?"menos de un día":deliveryDays+" día(s)"}</p>}<Stars value={deliveryRating} onChange={setDeliveryRating}/><textarea value={deliveryComment} onChange={e=>setDeliveryComment(e.target.value)} maxLength={1000} rows={2} className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white" placeholder="¿Llegó a tiempo? ¿Cómo fue la atención? (opcional)"/></section>
    {message&&<p role="status" className="rounded-xl border border-slate-700 p-3 text-sm text-slate-200">{message}</p>}
    <button disabled={loading||!deliveryRating} className="w-full rounded-xl bg-[#cca758] px-5 py-4 text-sm font-black uppercase text-slate-950 disabled:opacity-50">{loading?"Guardando...":"Enviar opiniones verificadas"}</button>
  </form>;
}
