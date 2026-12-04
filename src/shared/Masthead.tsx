import { Image, Pressable, Text, View } from "react-native";
import { ArrowLeft } from "lucide-react-native";
import { router } from "expo-router";
import { BrandLogo } from "./BrandLogo";
export function Masthead({variant="river", home=false}:{variant?:"river"|"split"|"simple"|"backup";home?:boolean}) {
  const backup = variant === "backup";
  const simple = variant === "simple";
  const split = variant === "split";
  return <View style={{height:backup||simple?72:split?98:126,marginHorizontal:-16,marginTop:-12,marginBottom:-8}}>
    {!backup&&!simple ? <Image source={require("../../assets/illustrations/river-masthead.png")} resizeMode="stretch" accessible={false} style={{position:"absolute",width:split?"49%":"100%",height:split?85:126,right:0,bottom:0}}/> : null}
    <View style={{position:"absolute",top:10,left:backup?undefined:split?42:0,right:backup?14:split?undefined:0,alignItems:"center",transform:split?[{scale:0.84}]:backup?[{scale:0.8}]:[]}}><BrandLogo compact/></View>
    <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={()=>home?router.navigate("/(tabs)"):router.canGoBack()?router.back():router.replace("/(tabs)")} style={{position:"absolute",left:split?6:16,top:12,width:split?36:44,height:44,borderRadius:10,backgroundColor:backup||simple?"white":"#AFF0EF",alignItems:"center",justifyContent:"center"}}><ArrowLeft color="#052F73" size={25}/></Pressable>
    {backup?<Text style={{position:"absolute",left:66,top:23,fontSize:22,fontWeight:"800",color:"black"}}>Backup</Text>:null}
  </View>;
}
