import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Info, TriangleAlert } from "lucide-react-native";
import Svg, { Path } from "react-native-svg";
import { ScenicFooter } from "./ScenicFooter";
import { Masthead } from "./Masthead";
import { useProfileStore } from "@/store/useProfileStore";
import { useEffect, useRef } from "react";
import type { ReactNode, ComponentRef } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import type { KeyboardTypeOptions } from "react-native";
import type { LucideIcon } from "lucide-react-native";
export const palette = {
  blue: "#0039C9",
  aqua: "#A7ECEC",
  ink: "#101318",
  muted: "#566173",
  line: "#D2D8E2",
  sand: "#FFF3DF",
};
export function Button({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  icon: Icon,
  compact = false,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "outline" | "danger" | "aqua";
  disabled?: boolean;
  loading?: boolean;
  icon?: LucideIcon;
  compact?: boolean;
}) {
  const contrast = useProfileStore((s) => s.data.highContrast);
  const large = useProfileStore((s) => s.data.largeText);
  const primary = contrast ? "#000" : palette.blue;
  const color = variant === "aqua" ? "#000" : variant === "outline" ? primary : "#FFF";
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      activeOpacity={0.8}
      style={{
        flexShrink: 0,
        minHeight: compact ? 44 : 56,
        width: "100%",
        borderRadius: 12,
        borderWidth: variant === "outline" ? 1.7 : 1,
        borderColor: variant === "aqua" ? palette.aqua : variant === "danger" ? "#B42332" : primary,
        backgroundColor:
          variant === "aqua" ? palette.aqua : variant === "outline"
            ? "white"
            : variant === "danger"
              ? "#B42332"
              : primary,
        paddingHorizontal: compact ? 7 : 14,
        paddingVertical: compact ? 9 : 13,
        opacity: disabled || loading ? 0.55 : 1,
        justifyContent: "center",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        }}
      >
        {loading ? (
          <ActivityIndicator color={color} />
        ) : Icon ? (
          <Icon size={22} color={color} strokeWidth={2.2} accessible={false} />
        ) : null}
        <Text
          style={{
            color,
            fontSize: large ? 23 : compact ? 16 : 20,
            fontWeight: "800",
            textAlign: "center",
            flexShrink: 1,
          }}
        >
          {loading ? "Aguarde…" : title}
        </Text>
      </View>
    </TouchableOpacity>
  );
}
export function Card({
  title,
  children,
  tone = "white",
}: {
  title: string;
  children: ReactNode;
  tone?: "white" | "sand" | "aqua";
}) {
  const contrast = useProfileStore((s) => s.data.highContrast);
  return (
    <View
      style={{
        gap: 11,
        borderRadius: 18,
        borderWidth: contrast ? 2 : 1.2,
        borderColor: contrast ? "black" : tone === "white" ? palette.line : "transparent",
        backgroundColor: tone === "sand" ? palette.sand : tone === "aqua" ? "#CEEFF0" : "white",
        padding: 12,
      }}
    >
      <Text
        accessibilityRole="header"
        style={{ fontSize: 20, fontWeight: "700", color: palette.ink }}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}
export function Body({ children }: { children: ReactNode }) {
  const large = useProfileStore((s) => s.data.largeText);
  return (
    <Text
      style={{
        fontSize: large ? 20 : 16,
        lineHeight: large ? 29 : 23,
        color: "black",
      }}
    >
      {children}
    </Text>
  );
}
export function Heading({ children }: { children: ReactNode }) {
  return <View style={{gap:3}}><Text accessibilityRole="header" style={{fontSize:28,fontWeight:"900",letterSpacing:-0.8,color:"black"}}>{children}</Text><Svg width={62} height={8} viewBox="0 0 80 10" accessibilityElementsHidden><Path d="M0 9Q29 -5 80 4Q36 2 0 10" fill="#DE9414"/></Svg></View>;
}
export function Notice({
  children,
  error = false,
}: {
  children: ReactNode;
  error?: boolean;
}) {
  return (
    <View
      style={{
        borderRadius: 12,
        padding: 12,
        flexDirection: "row", alignItems: "center", gap: 10,
        backgroundColor: error ? "#FFF0C2" : "#C8F3F3",
        borderWidth: 1,
        borderColor: error ? "#EBBC43" : "transparent",
      }}
    >
      {error ? <TriangleAlert size={25} color="#A46A00"/> : <Info size={23} color={palette.blue}/>}
      <Text
        accessibilityRole={error ? "alert" : "text"}
        style={{ flex: 1, fontSize: 14, lineHeight: 19, fontWeight: "600", color: "black" }}
      >
        {children}
      </Text>
    </View>
  );
}
export function Screen({ children, scrollKey, header = true, headerVariant = "river" }: { children: ReactNode; scrollKey?: string | number; header?: boolean; headerVariant?: "river" | "split" | "simple" | "backup" }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => { scroll.current?.scrollTo({y:0,animated:false}); }, [scrollKey]);
  const insets = useSafeAreaInsets();
  const masthead = header;
  return (
    <ScrollView
      ref={scroll}
      style={{flex:1,backgroundColor:"white"}}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        padding: 16,
        paddingBottom: 32 + insets.bottom,
        gap: 12,
        width: "100%",
        maxWidth: 560,
        alignSelf: "center",
      }}
    >
      {masthead ? <Masthead variant={headerVariant}/> : null}
      {children}
      {masthead ? <View style={{marginHorizontal:-16,marginBottom:-32}}><ScenicFooter/></View> : null}
    </ScrollView>
  );
}
export function Field({
  label,
  value,
  onChangeText,
  multiline = false,
  keyboardType = "default",
  editable = true,
  placeholder = "",
  compact = false,
  hideLabel = false,
  prefix,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  multiline?: boolean;
  keyboardType?: KeyboardTypeOptions;
  editable?: boolean;
  placeholder?: string;
  compact?: boolean;
  hideLabel?: boolean;
  prefix?: string;
}) {
  const large = useProfileStore((s) => s.data.largeText);
  return (
    <View style={{ gap: 5 }}>
      {!hideLabel ? <Text style={{ fontSize: 15, fontWeight: "800", color: "black" }}>
        {label}
      </Text> : null}
      <View style={prefix ? {flexDirection:"row",alignItems:"center",borderWidth:1.2,borderColor:"#85898D",borderRadius:7,backgroundColor:"white",paddingLeft:10} : undefined}>
      {prefix ? <Text style={{fontSize:17,color:"black"}}>{prefix}</Text> : null}
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        editable={editable}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={keyboardType === "email-address" ? "none" : "sentences"}
        placeholder={placeholder}
        placeholderTextColor="#687181"
        textAlignVertical={multiline ? "top" : "center"}
        style={{
          borderRadius: 7,
          flex: prefix ? 1 : undefined,
          minWidth: 0,
          borderWidth: prefix ? 0 : 1.2,
          borderColor: "#85898D",
          backgroundColor: editable ? "white" : "#F2F5F8",
          padding: compact ? 9 : 11,
          fontSize: large ? 20 : 17,
          color: "black",
          minHeight: compact ? (multiline ? 60 : 44) : multiline ? 76 : 48,
          lineHeight: 20,
          paddingVertical: compact && multiline ? 8 : 11,
        }}
      />
      </View>
    </View>
  );
}
export function Choice({
  title,
  detail,
  selected,
  onPress,
}: {
  title: string;
  detail: string;
  selected: boolean;
  onPress: () => void;
}) {
  const contrast = useProfileStore((s) => s.data.highContrast);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${title}. ${detail}`}
      onPress={onPress}
      style={{
        padding: 13,
        gap: 4,
        minHeight: 60,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: selected
          ? contrast
            ? "black"
            : palette.blue
          : palette.line,
        backgroundColor: selected ? (contrast ? "black" : "#E5F8F6") : "white",
      }}
    >
      <Text
        style={{
          fontSize: 17,
          fontWeight: "700",
          color: contrast && selected ? "white" : "black",
        }}
      >
        {selected ? "✓ " : ""}
        {title}
      </Text>
      <Text
        style={{
          fontSize: 14,
          lineHeight: 20,
          color: contrast && selected ? "white" : palette.muted,
        }}
      >
        {detail}
      </Text>
    </Pressable>
  );
}
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
  appearance = "default",
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  appearance?: "default" | "filter";
}) {
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: "row",
        backgroundColor: "#B4EDEC",
        borderRadius: 12,
        padding: 3,
        gap: 3,
      }}
    >
      {options.map((option) => (
        <Pressable
          key={option.value}
          accessibilityRole="tab"
          accessibilityState={{ selected: value === option.value, disabled }}
          disabled={disabled}
          onPress={() => onChange(option.value)}
          style={{
            flex: 1,
            minHeight: 48,
            paddingHorizontal: 7,
            paddingVertical: 10,
            justifyContent: "center",
            borderRadius: 10,
            backgroundColor:
              value === option.value ? appearance === "filter" ? palette.aqua : palette.blue : appearance === "filter" ? "white" : "transparent",
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: "800",
              textAlign: "center",
              color: value === option.value && appearance !== "filter" ? "white" : "black",
            }}
          >
            {option.label}{appearance === "filter" && value === option.value ? " ✓" : ""}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export function Metric({label,value,icon:Icon,accent="#33CBD6"}:{label:string;value:string;icon?:LucideIcon;accent?:string}) {
 return <View style={{flex:1,minWidth:130,minHeight:90,borderWidth:1,borderColor:palette.line,borderRadius:14,padding:10,paddingBottom:17,flexDirection:"row",alignItems:"center",gap:8}}>{Icon?<Icon size={29} color={palette.blue}/>:null}<View style={{flex:1,gap:5}}><Text style={{fontSize:13,fontWeight:"800",color:"black"}}>{label}</Text><Text style={{fontSize:21,fontWeight:"900",color:"black",letterSpacing:-0.7}}>{value}</Text></View><View style={{position:"absolute",left:9,right:9,bottom:7,height:3,backgroundColor:accent,borderRadius:2}}/></View>;
}
