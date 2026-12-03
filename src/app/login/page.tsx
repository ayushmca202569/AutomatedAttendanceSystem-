 "use client";
import { useState } from "react";
export default function Login() {
 const [email,setEmail]=useState("admin@attendwise.local"),[password,setPassword]=useState("Password@123"),[error,setError]=useState("");
 async function submit(e:React.FormEvent){e.preventDefault();setError("");const r=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});const d=await r.json();if(!r.ok){setError(d.error||"Login failed");return}location.href=d.role==="STUDENT"?"/student":"/dashboard";}
 return <main className="shell"><div className="card" style={{maxWidth:430,margin:"70px auto"}}><h1>Sign in</h1><form onSubmit={submit}><label>Email</label><input className="input" value={email} onChange={e=>setEmail(e.target.value)} type="email"/><label>Password</label><input className="input" value={password} onChange={e=>setPassword(e.target.value)} type="password"/><button className="button">Sign in</button></form>{error&&<p>{error}</p>}<p className="muted">Demo password: Password@123</p></div></main>;
}