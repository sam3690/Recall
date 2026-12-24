import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View, useColorScheme } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const light = { background:"#F7F8F5", surface:"#FFFFFF", ink:"#17211D", muted:"#66736B", accent:"#245B48", accentSoft:"#E7F0EA", border:"#DCE4DD", onAccent:"#FFFFFF", onAccentMuted:"#E0EEE6", noteBody:"#52645A", footer:"#78827C" };
const dark = { background:"#101714", surface:"#1A2420", ink:"#F2F6F3", muted:"#B0BDB5", accent:"#75D5A8", accentSoft:"#203B30", border:"#34463C", onAccent:"#102219", onAccentMuted:"#1B382B", noteBody:"#C3D0C8", footer:"#A0ADA5" };

export default function HomeScreen() {
  const c = useColorScheme() === "dark" ? dark : light;
  const s = StyleSheet.create({
    screen:{flex:1,backgroundColor:c.background,paddingHorizontal:24,paddingTop:12},
    header:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
    eyebrow:{color:c.muted,fontSize:10,fontWeight:"700",letterSpacing:1.7},
    wordmark:{color:c.ink,fontSize:27,fontWeight:"800",letterSpacing:-1.2,marginTop:3},
    avatar:{width:40,height:40,borderRadius:20,backgroundColor:c.accentSoft,alignItems:"center",justifyContent:"center"},
    avatarText:{color:c.accent,fontWeight:"800",fontSize:15},
    intro:{marginTop:52,marginBottom:26},
    greeting:{color:c.ink,fontSize:30,fontWeight:"700",letterSpacing:-1.1},
    subtitle:{color:c.muted,fontSize:14,lineHeight:21,marginTop:9,maxWidth:290},
    recordCard:{minHeight:112,borderRadius:22,backgroundColor:c.accent,padding:20,flexDirection:"row",alignItems:"center"},
    recordIcon:{width:46,height:46,borderRadius:15,backgroundColor:c.onAccentMuted,alignItems:"center",justifyContent:"center"},
    recordDot:{width:15,height:15,borderRadius:8,backgroundColor:c.onAccent},
    recordCopy:{flex:1,marginLeft:14},
    recordTitle:{color:c.onAccent,fontSize:16,fontWeight:"700"},
    recordSubtitle:{color:c.onAccentMuted,fontSize:12,marginTop:6},
    recordArrow:{color:c.onAccent,fontSize:23,marginLeft:8},
    sectionHeader:{flexDirection:"row",alignItems:"baseline",justifyContent:"space-between",marginTop:35,marginBottom:14},
    sectionTitle:{color:c.ink,fontSize:18,fontWeight:"700"},
    sectionHint:{color:c.muted,fontSize:11},
    actions:{gap:10},
    actionCard:{backgroundColor:c.surface,borderRadius:17,borderWidth:1,borderColor:c.border,paddingHorizontal:17,paddingVertical:17,flexDirection:"row",alignItems:"center"},
    actionCopy:{flex:1},
    cardTitle:{color:c.ink,fontWeight:"700",fontSize:14},
    cardDescription:{color:c.muted,fontSize:12,marginTop:5},
    arrow:{color:c.muted,fontSize:24,marginLeft:12},
    note:{flexDirection:"row",backgroundColor:c.accentSoft,borderRadius:17,padding:16,marginTop:24},
    noteMark:{color:c.accent,fontSize:20,marginRight:12},
    noteCopy:{flex:1},
    noteTitle:{color:c.ink,fontSize:12,fontWeight:"700"},
    noteBody:{color:c.noteBody,fontSize:11,lineHeight:17,marginTop:5},
    footer:{color:c.footer,fontSize:10,textAlign:"center",marginTop:"auto",paddingTop:20,paddingBottom:16},
    pressed:{opacity:0.78}
  });
  const action=(title:string,description:string,href:"/memories"|"/tasks")=>(
    <Link href={href} asChild><Pressable accessibilityRole="button" style={({pressed})=>[s.actionCard,pressed&&s.pressed]}>
      <View style={s.actionCopy}><Text style={s.cardTitle}>{title}</Text><Text style={s.cardDescription}>{description}</Text></View>
      <Text style={s.arrow}>›</Text>
    </Pressable></Link>
  );
  return <SafeAreaView style={s.screen}>
    <View style={s.header}><View><Text style={s.eyebrow}>YOUR PERSONAL MEMORY</Text><Text style={s.wordmark}>Recall</Text></View><View style={s.avatar}><Text style={s.avatarText}>R</Text></View></View>
    <View style={s.intro}><Text style={s.greeting}>Make it memorable.</Text><Text style={s.subtitle}>Capture a conversation today. Find what matters when you need it.</Text></View>
    <Link href="/record" asChild><Pressable accessibilityRole="button" style={({pressed})=>[s.recordCard,pressed&&s.pressed]}>
      <View style={s.recordIcon}><View style={s.recordDot}/></View>
      <View style={s.recordCopy}><Text style={s.recordTitle}>Start a recording</Text><Text style={s.recordSubtitle}>Save a conversation to come back to</Text></View>
      <Text style={s.recordArrow}>↗</Text>
    </Pressable></Link>
    <View style={s.sectionHeader}><Text style={s.sectionTitle}>Your space</Text><Text style={s.sectionHint}>A little at a time</Text></View>
    <View style={s.actions}>{action("Memories","Browse saved conversations and notes","/memories")}{action("Tasks","Review actions worth following up","/tasks")}</View>
    <View style={s.note}><Text style={s.noteMark}>✳</Text><View style={s.noteCopy}><Text style={s.noteTitle}>Your memory, your control</Text><Text style={s.noteBody}>Record only when you choose. Review what Recall extracts before it becomes part of your day.</Text></View></View>
    <Text style={s.footer}>A clearer mind starts with remembering.</Text>
  </SafeAreaView>;
}
