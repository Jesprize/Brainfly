'use client';
import dynamic from 'next/dynamic';
const World=dynamic(()=>import('./world'),{ssr:false,loading:()=> <p>Opening Crumb Corner…</p>});
export default function Page(){return <World/>}
