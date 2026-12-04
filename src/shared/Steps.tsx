import { Text, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
export function Steps({step}:{step:number}) {
 return <View accessibilityLabel={`Etapa ${step} de 3`} style={{flexDirection:"row",backgroundColor:"#AEECED",borderRadius:16,overflow:"hidden",minHeight:44}}>{["Passeio","Alimentação","Revisão"].map((label,index)=><View key={label} style={{flex:1,flexDirection:"row",gap:4,alignItems:"center",justifyContent:"center",backgroundColor:step===index+1?"#0039C9":"transparent",paddingVertical:8}}><View style={{width:23,height:23,borderRadius:12,backgroundColor:"white",alignItems:"center",justifyContent:"center"}}><Text style={{fontSize:16,fontWeight:"800",color:step===index+1?"#0039C9":"#14525C"}}>{index+1}</Text></View><Text style={{fontSize:12,fontWeight:"800",color:step===index+1?"white":"black"}}>{label}</Text>{index<2?<ChevronRight color="white" size={13}/>:null}</View>)}</View>;
}
