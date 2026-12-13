import React, { useCallback, useEffect, useState } from "react";
import {
  SafeAreaView, ScrollView, View, Text, TouchableOpacity,
  ActivityIndicator, StyleSheet, Alert, PermissionsAndroid, Platform
} from "react-native";
import DeviceInfo from "react-native-device-info";
import Constants from "expo-constants";

const API = (Constants.expoConfig?.extra?.apiBaseUrl || "").replace(/\/$/, "");
const fmt = (n, unit) => n == null ? "Unavailable" : `${n} ${unit}`;

export default function App() {
  const [carrier, setCarrier] = useState("Detecting…");
  const [network, setNetwork] = useState("Checking…");
  const [signal, setSignal] = useState(null);
  const [online, setOnline] = useState(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  const requestPhonePermission = useCallback(async () => {
    if (Platform.OS !== "android" || Number(Platform.Version) < 23) return true;
    try {
      const permission = PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE;
      const current = await PermissionsAndroid.check(permission);
      if (current) return true;
      const answer = await PermissionsAndroid.request(permission, {
        title: "Phone information permission",
        message: "Network Checker uses phone permission to read available SIM operator and network signal information.",
        buttonPositive: "Allow",
        buttonNegative: "Not now"
      });
      return answer === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  }, []);

  const deviceInfo = useCallback(async () => {
    const allowed = await requestPhonePermission();
    try {
      const value = await DeviceInfo.getCarrier();
      setCarrier(value || "Unknown operator");
    } catch {
      setCarrier(allowed ? "Unavailable on this device" : "Permission not granted");
    }
    try {
      setNetwork(await DeviceInfo.getNetworkType());
    } catch {
      setNetwork("Unavailable");
    }
    try {
      const value = await DeviceInfo.getSignalStrength();
      setSignal(typeof value === "number" && value >= 0 ? value : null);
    } catch {
      setSignal(null);
    }
  }, [requestPhonePermission]);

  const checkConnection = useCallback(async () => {
    if (!API || API.includes("YOUR-RENDER")) {
      setOnline(false);
      return;
    }
    try {
      const response = await fetch(`${API}/api/health?ts=${Date.now()}`);
      setOnline(response.ok);
    } catch {
      setOnline(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([deviceInfo(), checkConnection()]);
    setRefreshing(false);
  }, [deviceInfo, checkConnection]);

  useEffect(() => {
    refresh();
    const timer = setInterval(() => {
      deviceInfo();
      checkConnection();
    }, 20000);
    return () => clearInterval(timer);
  }, [refresh, deviceInfo, checkConnection]);

  async function runTest() {
    if (!API) {
      Alert.alert("Backend URL missing", "Check extra.apiBaseUrl in app.json.");
      return;
    }
    setBusy(true);
    setResult(null);
    const started = Date.now();
    try {
      const pingStart = Date.now();
      const pingResponse = await fetch(`${API}/api/ping?ts=${Date.now()}`);
      if (!pingResponse.ok) throw new Error("Backend ping failed");
      const ping = Date.now() - pingStart;

      const downloadBytes = 2 * 1024 * 1024;
      const downloadStart = Date.now();
      const downloadResponse = await fetch(`${API}/api/speed/download?bytes=${downloadBytes}&ts=${Date.now()}`);
      if (!downloadResponse.ok) throw new Error("Download test failed");
      const downloaded = await downloadResponse.arrayBuffer();
      const download = (downloaded.byteLength * 8 / Math.max(Date.now() - downloadStart, 1)) * 1000 / 1000000;

      const payload = new Uint8Array(512 * 1024);
      const uploadStart = Date.now();
      const uploadResponse = await fetch(`${API}/api/speed/upload`, {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: payload
      });
      if (!uploadResponse.ok) throw new Error("Upload test failed");
      await uploadResponse.json();
      const upload = (payload.byteLength * 8 / Math.max(Date.now() - uploadStart, 1)) * 1000 / 1000000;

      const item = {
        carrier, network, ping,
        download: Number(download.toFixed(2)),
        upload: Number(upload.toFixed(2)),
        createdAt: new Date().toISOString(),
        duration: Date.now() - started
      };
      setResult(item);
      setOnline(true);
      setHistory(previous => [item, ...previous].slice(0, 10));
      fetch(`${API}/api/tests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item)
      }).catch(() => {});
    } catch (error) {
      setOnline(false);
      Alert.alert("Network test failed", `${error.message || "Please try again."}\nCheck your internet connection and backend URL.`);
    } finally {
      setBusy(false);
    }
  }

  const status = online === true ? "ONLINE" : online === false ? "OFFLINE / SERVER UNREACHABLE" : "CHECKING";
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.brand}>NETWORK CHECKER</Text>
        <Text style={styles.sub}>Live mobile network and internet diagnostics</Text>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>BACKEND / INTERNET CHECK</Text>
          <Text style={[styles.status, { color: online === true ? "#48e0a0" : online === false ? "#ff7373" : "#ffd166" }]}>{status}</Text>
          <Text style={styles.muted}>Checks connection to your online test server</Text>
        </View>

        <View style={styles.grid}>
          <Metric title="SIM / Operator" value={carrier} />
          <Metric title="Network type" value={network} />
          <Metric title="Signal reading" value={fmt(signal, "level")} />
          <Metric title="Ping" value={result ? fmt(result.ping, "ms") : "— ms"} />
          <Metric title="Download" value={result ? fmt(result.download, "Mbps") : "— Mbps"} />
          <Metric title="Upload" value={result ? fmt(result.upload, "Mbps") : "— Mbps"} />
        </View>

        <TouchableOpacity style={styles.button} onPress={runTest} disabled={busy}>
          {busy ? <ActivityIndicator color="#06111f" /> : <Text style={styles.buttonText}>START FULL NETWORK TEST</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.refreshButton} onPress={refresh} disabled={refreshing}>
          {refreshing ? <ActivityIndicator color="#fff" /> : <Text style={styles.refreshText}>REFRESH NETWORK DETAILS</Text>}
        </TouchableOpacity>

        <Text style={styles.note}>
          Operator and signal details depend on Android, SIM permissions and phone support. Speed is measured between this phone and your Render test server; it is not a carrier-certified result.
        </Text>
        <Text style={styles.section}>RECENT TESTS (THIS SESSION)</Text>
        {history.length === 0
          ? <Text style={styles.muted}>No tests yet. Run your first test.</Text>
          : history.map((item, index) => (
            <View key={item.createdAt + index} style={styles.history}>
              <Text style={styles.historyTitle}>{item.carrier} · {item.network}</Text>
              <Text style={styles.muted}>{item.download} Mbps down · {item.upload} Mbps up · {item.ping} ms ping</Text>
              <Text style={styles.historyDate}>{new Date(item.createdAt).toLocaleTimeString()}</Text>
            </View>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function Metric({ title, value }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricTitle}>{title}</Text>
      <Text numberOfLines={2} style={styles.metricValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#07111f" },
  container: { padding: 20, paddingBottom: 40 },
  brand: { fontSize: 25, fontWeight: "900", color: "#fff", letterSpacing: 1 },
  sub: { color: "#91a4bb", marginTop: 5, marginBottom: 20 },
  hero: { backgroundColor: "#13243a", padding: 22, borderRadius: 20, alignItems: "center", marginBottom: 14 },
  eyebrow: { color: "#91a4bb", fontSize: 12, letterSpacing: 2, textAlign: "center" },
  status: { fontSize: 25, fontWeight: "900", marginVertical: 8, textAlign: "center" },
  muted: { color: "#91a4bb", fontSize: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  metric: { width: "48%", backgroundColor: "#13243a", padding: 15, borderRadius: 15, marginBottom: 12, minHeight: 85 },
  metricTitle: { color: "#91a4bb", fontSize: 12 },
  metricValue: { color: "#fff", fontSize: 17, fontWeight: "700", marginTop: 8 },
  button: { backgroundColor: "#48e0a0", padding: 18, borderRadius: 15, alignItems: "center", marginTop: 8, minHeight: 54, justifyContent: "center" },
  buttonText: { color: "#06111f", fontWeight: "900" },
  refreshButton: { backgroundColor: "#243b57", padding: 16, borderRadius: 15, alignItems: "center", marginTop: 10, minHeight: 50, justifyContent: "center" },
  refreshText: { color: "#fff", fontWeight: "800" },
  note: { color: "#8295aa", fontSize: 11, lineHeight: 17, marginTop: 14 },
  section: { color: "#fff", fontSize: 16, fontWeight: "800", marginTop: 25, marginBottom: 10 },
  history: { backgroundColor: "#13243a", padding: 14, borderRadius: 12, marginBottom: 8 },
  historyTitle: { color: "#fff", fontWeight: "700", marginBottom: 4 },
  historyDate: { color: "#71869f", fontSize: 10, marginTop: 5 }
});
