import type { ReactNode } from "react";
import { Text, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
export function InfoPanel({title,icon:Icon,children}:{title:string;icon:LucideIcon;children:ReactNode}) {
 return <View style={{flexDirection:"row",gap:10,borderWidth:1,borderColor:"#C5CBD1",borderRadius:12,padding:10,alignItems:"flex-start"}}><View style={{backgroundColor:"#FFF1DA",borderRadius:10,width:47,minHeight:47,alignItems:"center",justifyContent:"center"}}><Icon color="#9B610A" size={29}/></View><View style={{width:1,backgroundColor:"#B68C51",alignSelf:"stretch"}}/><View style={{flex:1,gap:4}}><Text style={{fontSize:19,fontWeight:"800",color:"black"}}>{title}</Text>{children}</View></View>;
}
