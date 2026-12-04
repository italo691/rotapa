import { Image, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
export function BackupArt() {
 return <View accessible={false} style={{width:155,height:140,justifyContent:"center",alignItems:"center"}}>
 <Image source={require("../../assets/illustrations/river-masthead.png")} style={{position:"absolute",width:180,height:85,bottom:0}} resizeMode="stretch"/>
 <Svg style={{zIndex:1,position:"relative"}} width={100} height={138} viewBox="0 0 100 138"><Rect x="16" y="2" width="73" height="128" rx="14" fill="#73BFF0" stroke="#003B9F" strokeWidth="3" transform="rotate(8 50 70)"/><Rect x="23" y="14" width="57" height="102" rx="9" fill="white"/><Path d="M43 8H63" stroke="#003B9F" strokeWidth="3" strokeLinecap="round"/><Path d="M35 44H58L70 57V91H35Z" fill="#E9F4FF" stroke="#003B9F" strokeWidth="3"/><Path d="M58 44V59H70" fill="none" stroke="#003B9F" strokeWidth="3"/><Rect x="46" y="71" width="16" height="15" rx="3" fill="#003BC7"/><Path d="M49 71V66A5 5 0 0 1 59 66V71" fill="none" stroke="#003BC7" strokeWidth="3"/></Svg>
 </View>;
}
