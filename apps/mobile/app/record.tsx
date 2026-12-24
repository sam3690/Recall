import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Link } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder, useAudioRecorderState, useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { deleteAsync } from "expo-file-system/legacy";
import { SafeAreaView } from "react-native-safe-area-context";

type Recording = { id: string; uri: string; createdAt: string; durationMillis: number; title: string };
const KEY = "@recall/local-recordings";
const C = { bg: "#F7F8F5", ink: "#17211D", muted: "#78827C", green: "#245B48", soft: "#E7F0EA", border: "#E7EBE6", white: "#FFFFFF" };
const clock = (ms: number) => { const s=Math.floor(ms/1000), m=Math.floor(s/60); return `${String(Math.floor(m/60)).padStart(2,"0")}:${String(m%60).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`; };

export default function RecordScreen() {
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, directory: "document" });
  const status = useAudioRecorderState(recorder, 250);
  const [items,setItems] = useState<Recording[]>([]);
  const [loaded,setLoaded] = useState(false);
  const [permission,setPermission] = useState<boolean|null>(null);
  const [canAsk,setCanAsk] = useState(true);
  const [paused,setPaused] = useState(false);
  const [saving,setSaving] = useState(false);
  const [selectedUri,setSelectedUri] = useState<string|null>(null);
  const player = useAudioPlayer(selectedUri);
  const playback = useAudioPlayerStatus(player);
  const active = status.isRecording || paused;

  const load = useCallback(async () => {
    try { const raw=await AsyncStorage.getItem(KEY); setItems(raw?JSON.parse(raw):[]); }
    catch { Alert.alert("Unable to load recordings","The local recording list could not be read."); }
    finally { setLoaded(true); }
  },[]);
  useEffect(() => {
    load();
    AudioModule.getRecordingPermissionsAsync().then(p=>{setPermission(p.granted);setCanAsk(p.canAskAgain);}).catch(()=>setPermission(false));
    setAudioModeAsync({allowsRecording:true,playsInSilentMode:true,interruptionMode:"doNotMix"}).catch(()=>undefined);
  },[load]);

  const saveList = async (next:Recording[]) => { await AsyncStorage.setItem(KEY,JSON.stringify(next)); setItems(next); };
  const askPermission = async () => {
    try { const p=await AudioModule.requestRecordingPermissionsAsync(); setPermission(p.granted);setCanAsk(p.canAskAgain);return p.granted; }
    catch { Alert.alert("Microphone unavailable","Recall couldn't request microphone access.");return false; }
  };
  const start = async () => {
    if(permission!==true && !(await askPermission())) {
      Alert.alert("Microphone access needed",canAsk?"Allow microphone access to record.":"Enable microphone access in your device settings."); return;
    }
    try { await setAudioModeAsync({allowsRecording:true,playsInSilentMode:true,interruptionMode:"doNotMix"}); await recorder.prepareToRecordAsync(); recorder.record();setPaused(false); }
    catch(e) { Alert.alert("Couldn't start recording",e instanceof Error?e.message:"Please try again."); }
  };
  const stop = async () => {
    if(saving)return;setSaving(true);
    try {
      const duration=recorder.getStatus().durationMillis;
      await recorder.stop();
      const uri=recorder.uri;if(!uri)throw new Error("No audio file was created.");
      const createdAt=new Date().toISOString();
      const item={id:String(Date.now()),uri,createdAt,durationMillis:duration,title:"Recording "+new Date(createdAt).toLocaleDateString()};
      await saveList([item,...items]);setPaused(false);
      Alert.alert("Recording saved","Your audio is stored in this app's document directory.");
    } catch(e) { Alert.alert("Couldn't save recording",e instanceof Error?e.message:"Please try again."); }
    finally { setSaving(false); }
  };
  const play = (item:Recording) => {
    if(selectedUri===item.uri && playback.playing){player.pause();return;}
    if(selectedUri===item.uri && playback.isLoaded){player.play();return;}
    player.pause();setSelectedUri(item.uri);
  };
  useEffect(()=>{if(selectedUri && playback.isLoaded && !playback.playing)player.play();},[selectedUri,playback.isLoaded]);
  const remove = (item:Recording) => Alert.alert("Delete recording?","This permanently deletes its audio file from this device.",[
    {text:"Cancel",style:"cancel"},
    {text:"Delete",style:"destructive",onPress:async()=>{
      try { if(selectedUri===item.uri){player.pause();setSelectedUri(null);} await deleteAsync(item.uri,{idempotent:true}); await saveList(items.filter(x=>x.id!==item.id)); }
      catch { Alert.alert("Couldn't delete recording","Please try again."); }
    }}
  ]);

  return <SafeAreaView style={s.screen}>
    <View style={s.header}><Link href="/" style={s.back}>‹  Home</Link><Text style={s.kicker}>CAPTURE</Text></View>
    <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <Text style={s.eyebrow}>YOUR PERSONAL MEMORY</Text>
      <Text style={s.heading}>Capture the moment.</Text>
      <Text style={s.sub}>Start when you're ready. Your recording stays on this device.</Text>

      <View style={s.card}>
        <View style={s.statusRow}><View style={[s.dot,status.isRecording&&s.live,paused&&s.pausedDot]}/><Text style={s.status}>{saving?"SAVING":status.isRecording?"RECORDING":paused?"PAUSED":"READY WHEN YOU ARE"}</Text></View>
        <Text style={s.timer}>{clock(status.durationMillis)}</Text>
        <Text style={s.timerCaption}>{active?"Recording duration":"Your next memory starts here"}</Text>
        {saving?<ActivityIndicator color={C.green} style={{marginTop:28}}/>:!active?
          <Pressable onPress={start} style={s.primary}><View style={s.recordDot}/><Text style={s.primaryText}>Start recording</Text></Pressable>:
          <View style={s.controls}>
            <Pressable onPress={()=>{if(paused){recorder.record();setPaused(false);}else{recorder.pause();setPaused(true);}}} style={s.secondary}><Text style={s.secondaryText}>{paused?"Resume":"Pause"}</Text></Pressable>
            <Pressable onPress={stop} style={s.stop}><View style={s.stopSquare}/><Text style={s.primaryText}>Stop & save</Text></Pressable>
          </View>}
        <Text style={s.privacy}>●  Recording only happens when you start it.</Text>
      </View>

      {permission===false&&<View style={s.permission}><Text style={s.itemTitle}>Microphone permission is off</Text><Text style={s.meta}>Enable microphone access to capture audio.</Text><Pressable onPress={askPermission}><Text style={s.allow}>{canAsk?"Allow microphone access":"Check device settings"}</Text></Pressable></View>}

      <View style={s.section}><View><Text style={s.sectionTitle}>Saved on this device</Text><Text style={s.meta}>Private local recordings</Text></View><Text style={s.count}>{items.length}</Text></View>
      {!loaded?<ActivityIndicator color={C.green}/>:items.length===0?
        <View style={s.empty}><Text style={s.emptyTitle}>Nothing recorded yet</Text><Text style={s.meta}>Your saved audio will appear here when you stop a recording.</Text></View>:
        <View style={{gap:9}}>{items.map(item=><View key={item.id} style={s.item}>
          <Pressable onPress={()=>play(item)} style={s.play}><Text style={{color:C.green}}>{selectedUri===item.uri&&playback.playing?"Ⅱ":"▶"}</Text></Pressable>
          <View style={{flex:1,marginLeft:11}}><Text style={s.itemTitle}>{item.title}</Text><Text style={s.meta}>{new Date(item.createdAt).toLocaleString()} · {clock(item.durationMillis)}</Text></View>
          <Pressable onPress={()=>remove(item)} hitSlop={10}><Text style={s.delete}>×</Text></Pressable>
        </View>)}</View>}
    </ScrollView>
  </SafeAreaView>;
}
const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:C.bg},header:{paddingHorizontal:24,paddingTop:10,paddingBottom:12,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},back:{color:C.green,fontSize:15,fontWeight:"600"},kicker:{color:C.muted,fontSize:10,fontWeight:"700",letterSpacing:1.5},
 content:{paddingHorizontal:24,paddingBottom:36,paddingTop:22},eyebrow:{color:C.muted,fontSize:10,fontWeight:"700",letterSpacing:1.6},heading:{color:C.ink,fontSize:29,fontWeight:"700",letterSpacing:-1,marginTop:9},sub:{color:C.muted,fontSize:13,lineHeight:20,marginTop:8,marginBottom:23},
 card:{backgroundColor:C.white,borderRadius:23,borderWidth:1,borderColor:C.border,padding:22,alignItems:"center"},statusRow:{flexDirection:"row",alignItems:"center",gap:8},dot:{width:7,height:7,borderRadius:4,backgroundColor:"#AAB3AD"},live:{backgroundColor:"#D84D48"},pausedDot:{backgroundColor:"#D49B3D"},status:{color:C.muted,fontSize:10,fontWeight:"700",letterSpacing:1.3},
 timer:{color:C.ink,fontSize:53,fontWeight:"300",letterSpacing:-2,fontVariant:["tabular-nums"],marginTop:24},timerCaption:{color:C.muted,fontSize:12,marginTop:2},
 primary:{marginTop:28,height:53,width:"100%",borderRadius:15,backgroundColor:C.green,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:10},recordDot:{width:12,height:12,borderRadius:6,backgroundColor:C.white},primaryText:{color:C.white,fontSize:14,fontWeight:"700"},
 controls:{flexDirection:"row",gap:10,width:"100%",marginTop:28},secondary:{flex:1,height:52,borderRadius:15,borderWidth:1,borderColor:C.border,alignItems:"center",justifyContent:"center"},secondaryText:{color:C.ink,fontSize:14,fontWeight:"700"},stop:{flex:1.35,height:52,borderRadius:15,backgroundColor:C.green,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:9},stopSquare:{width:10,height:10,borderRadius:2,backgroundColor:C.white},privacy:{color:C.muted,fontSize:10,marginTop:18},
 permission:{marginTop:13,backgroundColor:"#FFF6E8",padding:15,borderRadius:15},allow:{color:C.green,fontSize:12,fontWeight:"700",marginTop:9},
 section:{marginTop:30,marginBottom:13,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},sectionTitle:{color:C.ink,fontSize:17,fontWeight:"700"},meta:{color:C.muted,fontSize:10,marginTop:4},count:{color:C.green,backgroundColor:C.soft,borderRadius:14,overflow:"hidden",paddingHorizontal:10,paddingVertical:6,fontWeight:"700"},
 empty:{backgroundColor:C.white,borderWidth:1,borderColor:C.border,borderRadius:17,padding:22,alignItems:"center"},emptyTitle:{color:C.ink,fontSize:13,fontWeight:"700",marginBottom:5},
 item:{backgroundColor:C.white,borderWidth:1,borderColor:C.border,borderRadius:15,padding:13,flexDirection:"row",alignItems:"center"},play:{width:38,height:38,borderRadius:13,backgroundColor:C.soft,alignItems:"center",justifyContent:"center"},itemTitle:{color:C.ink,fontSize:12,fontWeight:"700"},delete:{color:"#B84B45",fontSize:23,paddingHorizontal:7}
});
