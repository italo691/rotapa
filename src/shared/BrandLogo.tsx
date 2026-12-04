import { useId } from "react";
import { Text, View } from "react-native";
import Svg, { Path, Circle, Defs, LinearGradient, Stop } from "react-native-svg";
export function BrandLogo({ compact = false }: { compact?: boolean }) {
  const gradientId = `pin${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return <View accessible accessibilityLabel="Rota PA — Caminhos do Velho Chico" style={{flexDirection:"row",alignItems:"center",gap:5}}>
    <Svg width={compact ? 49 : 64} height={compact ? 49 : 64} viewBox="0 0 70 70" accessibilityElementsHidden>
      <Defs><LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FBB12D"/><Stop offset="1" stopColor="#BD7300"/></LinearGradient></Defs>
      <Path d="M35 2C10 2 9 27 21 41L35 56 49 34C59 16 48 2 35 2Z" fill={`url(#${gradientId})`}/>
      <Circle cx="35" cy="20" r="9" fill="white"/>
      <Path d="M2 64Q15 47 32 58T68 55Q51 74 31 64T2 64Z" fill="#053CAD"/>
      <Path d="M8 69Q24 57 40 65T69 64Q53 77 36 70T8 69Z" fill="#3DC7D9"/>
    </Svg>
    <View><Text style={{fontSize:compact?25:32,fontWeight:"900",color:"#063D91",letterSpacing:-1}}>ROTA <Text style={{color:"#D58A12"}}>PA</Text></Text><Text style={{fontSize:compact?10:12,fontWeight:"600",color:"#000"}}>Caminhos do Velho Chico</Text></View>
  </View>;
}
