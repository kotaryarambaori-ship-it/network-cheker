import React, {useEffect, useState} from "react";
import {SafeAreaView, ScrollView, View, Text, TouchableOpacity, ActivityIndicator, StyleSheet, Alert} from "react-native";
import DeviceInfo from "react-native-device-info";
import Constants from "expo-constants";

const API = Constants.expoConfig?.extra?.apiBaseUrl || "https://YOUR-RENDER-SERVICE.onrender.com";
const fmt = (n, unit) => n == null ? "Unavailable" : `${n} ${unit}`;

export default function App() {
  const [carrier,setCarrier]=useState("Detecting…");
  const [network,setNetwork]=useState("Checking…");
  const [signal,setSignal]=useState(null);
  const [online,setOnline]=useState(null);
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState(null);
  const [history,setHistory]=useState([]);

  async function deviceInfo(){
    try { setCarrier(await DeviceInfo.getCarrier() || "Unknown operator"); } catch { setCarrier("Permission/device unavailable"); }
    try { setNetwork(await DeviceInfo.getNetworkType()); } catch { setNetwork("Unavailable"); }
    try { const s=await DeviceInfo.getSignalStrength(); setSignal(typeof s==="number" ? s : null); } catch { setSignal(null); }
  }
  async function checkConnection(){
    try { const r=await fetch(API+"/api/health",{method:"GET"}); setOnline(r.ok); } catch { setOnline(false); }
  }
  useEffect(()=>{deviceInfo();checkConnection();const t=setInterval(()=>{deviceInfo();checkConnection();},15000);return()=>clearInterval(t);},[]);

  async function runTest(){
    setBusy(true); setResult(null);
    const started=Date.now();
    try {
      const pingStart=Date.now(); const p=await fetch(API+"/api/ping?ts="+Date.now()); if(!p.ok) throw new Error("Backend ping failed"); const ping=Date.now()-pingStart;
      const bytes=2*1024*1024; const d0=Date.now(); const d=await fetch(API+"/api/speed/download?bytes="+bytes); if(!d.ok) throw new Error("Download test failed"); const blob=await d.arrayBuffer(); const dl=(blob.byteLength*8/Math.max(Date.now()-d0,1))*1000/1000000;
      const payload=new Uint8Array(512*1024); const u0=Date.now(); const u=await fetch(API+"/api/speed/upload",{method:"POST",headers:{"Content-Type":"application/octet-stream"},body:payload}); if(!u.ok) throw new Error("Upload test failed"); await u.json(); const ul=(payload.byteLength*8/Math.max(Date.now()-u0,1))*1000/1000000;
      const item={carrier,network,ping,download:dl,upload:ul,createdAt:new Date().toISOString(),duration:Date.now()-started};
      setResult(item);setOnline(true);setHistory(h=>[item,...h].slice(0,10));
      fetch(API+"/api/tests",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(item)}).catch(()=>{});
    } catch(e){setOnline(false);Alert.alert("Network test failed",e.message+"\nCheck internet and backend URL.");}
    finally{setBusy(false);}
  }

  const status=online===true?"ONLINE":online===false?"OFFLINE":"CHECKING";
  return <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.container}>
    <Text style={styles.brand}>NETWORK CHECKER</Text><Text style={styles.sub}>Live internet & mobile network diagnostics</Text>
    <View style={styles.hero}><Text style={styles.eyebrow}>INTERNET STATUS</Text><Text style={[styles.status,{color:online===true?"#48e0a0":online===false?"#ff7373":"#ffd166"}]}>{status}</Text><Text style={styles.muted}>Backend reachability check</Text></View>
    <View style={styles.grid}>
      <Metric title="SIM / Operator" value={carrier}/><Metric title="Network type" value={network}/>
      <Metric title="Signal strength" value={fmt(signal,"dBm")}/><Metric title="Ping" value={result?fmt(result.ping,"ms"):"— ms"}/>
      <Metric title="Download" value={result?fmt(result.download.toFixed(2),"Mbps"):"— Mbps"}/><Metric title="Upload" value={result?fmt(result.upload.toFixed(2),"Mbps"):"— Mbps"}/>
    </View>
    <TouchableOpacity style={styles.button} onPress={runTest} disabled={busy}>{busy?<ActivityIndicator color="#06111f"/>:<Text style={styles.buttonText}>START FULL NETWORK TEST</Text>}</TouchableOpacity>
    <Text style={styles.note}>Operator and signal details depend on Android version, SIM permissions and device support. Speed results measure the connection to your configured test server, not a carrier-certified speed.</Text>
    <Text style={styles.section}>RECENT TESTS</Text>
    {history.length===0?<Text style={styles.muted}>No tests yet. Run your first test.</Text>:history.map((h,i)=><View key={i} style={styles.history}><Text style={styles.historyTitle}>{h.carrier} · {h.network}</Text><Text style={styles.muted}>{h.download.toFixed(2)} Mbps down · {h.upload.toFixed(2)} Mbps up · {h.ping} ms ping</Text></View>)}
  </ScrollView></SafeAreaView>;
}
function Metric({title,value}){return <View style={styles.metric}><Text style={styles.metricTitle}>{title}</Text><Text numberOfLines={2} style={styles.metricValue}>{value}</Text></View>}
const styles=StyleSheet.create({safe:{flex:1,backgroundColor:"#07111f"},container:{padding:20,paddingBottom:40},brand:{fontSize:24,fontWeight:"900",color:"#fff",letterSpacing:1},sub:{color:"#91a4bb",marginTop:5,marginBottom:20},hero:{backgroundColor:"#13243a",padding:22,borderRadius:20,alignItems:"center",marginBottom:14},eyebrow:{color:"#91a4bb",fontSize:12,letterSpacing:2},status:{fontSize:32,fontWeight:"900",marginVertical:8},muted:{color:"#91a4bb",fontSize:12},grid:{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between"},metric:{width:"48%",backgroundColor:"#13243a",padding:15,borderRadius:15,marginBottom:12,minHeight:85},metricTitle:{color:"#91a4bb",fontSize:12},metricValue:{color:"#fff",fontSize:17,fontWeight:"700",marginTop:8},button:{backgroundColor:"#48e0a0",padding:18,borderRadius:15,alignItems:"center",marginTop:8},buttonText:{color:"#06111f",fontWeight:"900"},note:{color:"#8295aa",fontSize:11,lineHeight:17,marginTop:14},section:{color:"#fff",fontSize:16,fontWeight:"800",marginTop:25,marginBottom:10},history:{backgroundColor:"#13243a",padding:14,borderRadius:12,marginBottom:8},historyTitle:{color:"#fff",fontWeight:"700",marginBottom:4}});
