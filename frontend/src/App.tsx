import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#0ea5e9";
const ABI = [
  { name:"lockETH", type:"function", stateMutability:"payable", inputs:[{name:"targetChain",type:"uint256"}], outputs:[{type:"uint256"}] },
  { name:"getLock", type:"function", stateMutability:"view", inputs:[{name:"id",type:"uint256"}], outputs:[{type:"tuple",components:[{name:"sender",type:"address"},{name:"amount",type:"uint256"},{name:"targetChain",type:"uint256"},{name:"released",type:"bool"},{name:"lockedAt",type:"uint256"}]}] },
  { name:"getMyLocks", type:"function", stateMutability:"view", inputs:[{name:"user",type:"address"}], outputs:[{type:"uint256[]"}] },
  { name:"totalLocks", type:"function", stateMutability:"view", inputs:[], outputs:[{type:"uint256"}] },
] as const;
const s: Record<string,React.CSSProperties> = {
  page:{minHeight:"100vh",background:"#080b14",color:"#e2e8f0",fontFamily:"Inter,sans-serif",padding:"24px"},
  header:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:32},
  title:{fontSize:24,fontWeight:700,color:ACCENT},
  tabs:{display:"flex",gap:8,marginBottom:24},
  tab:(a:boolean)=>({padding:"8px 20px",borderRadius:8,border:"none",cursor:"pointer",background:a?ACCENT:"#1e2533",color:a?"#000":"#94a3b8",fontWeight:600}),
  card:{background:"#111827",borderRadius:12,padding:20,marginBottom:16,border:"1px solid #1e2533"},
  label:{display:"block",fontSize:13,color:"#94a3b8",marginBottom:6},
  input:{width:"100%",background:"#1e2533",border:"1px solid #374151",borderRadius:8,padding:"10px 14px",color:"#e2e8f0",fontSize:14,boxSizing:"border-box" as const,marginBottom:14},
  btn:{background:ACCENT,color:"#000",border:"none",borderRadius:8,padding:"10px 20px",fontWeight:700,cursor:"pointer",fontSize:14},
};
type BridgeLock={sender:string;amount:bigint;targetChain:bigint;released:boolean;lockedAt:bigint};
function LockCard({id}:{id:bigint}){
  const {data}=useReadContract({address:ADDR,abi:ABI,functionName:"getLock",args:[id]});
  if(!data)return null;
  const l=data as BridgeLock;
  return(
    <div style={s.card}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
        <span style={{fontWeight:700}}>🌉 Lock #{id.toString()}</span>
        <span style={{fontSize:11,padding:"2px 8px",borderRadius:12,background:l.released?"#1e2533":ACCENT+"22",color:l.released?"#64748b":ACCENT}}>{l.released?"Released":"Pending"}</span>
      </div>
      <div style={{display:"flex",gap:20}}>
        <div><div style={{fontSize:12,color:"#64748b"}}>Amount</div><div style={{fontWeight:700,color:ACCENT}}>{formatEther(l.amount)} ETH</div></div>
        <div><div style={{fontSize:12,color:"#64748b"}}>Target Chain</div><div style={{fontWeight:700}}>{l.targetChain.toString()}</div></div>
        <div><div style={{fontSize:12,color:"#64748b"}}>Locked</div><div style={{fontWeight:700}}>{new Date(Number(l.lockedAt)*1000).toLocaleDateString()}</div></div>
      </div>
    </div>
  );
}
export default function App(){
  const {isConnected,address}=useAccount();
  const [tab,setTab]=useState<"lock"|"history">("lock");
  const [form,setForm]=useState({amount:"0.01",targetChain:"1"});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading:confirming}=useWaitForTransactionReceipt({hash});
  const {data:myLocks}=useReadContract({address:ADDR,abi:ABI,functionName:"getMyLocks",args:[address!],query:{enabled:!!address}});
  const {data:total}=useReadContract({address:ADDR,abi:ABI,functionName:"totalLocks"});
  return(
    <div style={s.page}>
      <div style={s.header}><div><div style={s.title}>🌉 ByteBridge</div><div style={{fontSize:13,color:"#64748b"}}>Cross-chain ETH bridge • {total?.toString()??0} locks</div></div><ConnectButton/></div>
      {!isConnected?<div style={{textAlign:"center",padding:60,color:"#64748b"}}>Connect wallet to bridge ETH</div>:(
        <><div style={s.tabs}><button style={s.tab(tab==="lock")} onClick={()=>setTab("lock")}>Lock ETH</button><button style={s.tab(tab==="history")} onClick={()=>setTab("history")}>My Locks</button></div>
        {tab==="lock"&&<div style={s.card}>
          <div style={{fontWeight:700,marginBottom:16}}>Bridge ETH to Another Chain</div>
          <label style={s.label}>Amount (ETH)</label><input type="number" style={s.input} value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} step="0.001"/>
          <label style={s.label}>Target Chain ID</label><input type="number" style={s.input} value={form.targetChain} onChange={e=>setForm({...form,targetChain:e.target.value})} placeholder="1=Ethereum, 137=Polygon..."/>
          <button style={{...s.btn,opacity:(isPending||confirming)?0.6:1}} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"lockETH",args:[BigInt(form.targetChain)],value:parseEther(form.amount||"0")})} disabled={isPending||confirming}>{isPending||confirming?"Locking...":"Lock & Bridge 🌉"}</button>
        </div>}
        {tab==="history"&&<div>{(myLocks as bigint[])?.length?(myLocks as bigint[]).map(id=><LockCard key={id.toString()} id={id}/>):<div style={{color:"#64748b",padding:20}}>No locks yet</div>}</div>}</>
      )}
    </div>
  );
}