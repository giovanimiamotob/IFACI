"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "./contexts/AuthContext";
import { useRouter } from "next/navigation";
import {
  getIotCurrentValues, getIotHistory, getIotAlarms, acknowledgeAlarm,
  getIotStatus,
  IotReading, IotAlarm, IotStatus,
} from "./lib/api";
import Link from "next/link";
import Navbar from "./components/Navbar";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

export default function Home() {
  const { user, authLoading } = useAuth();
  const router = useRouter();
  const [current, setCurrent] = useState<Record<string, IotReading>>({});
  const [tempHistory, setTempHistory] = useState<IotReading[]>([]);
  const [pressHistory, setPressHistory] = useState<IotReading[]>([]);
  const [alarms, setAlarms] = useState<IotAlarm[]>([]);
  const [status, setStatus] = useState<IotStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [cur, tempHist, pressHist, alm, sts] = await Promise.all([
        getIotCurrentValues(),
        getIotHistory("Temperatura", 60),
        getIotHistory("Pressão", 60),
        getIotAlarms(),
        getIotStatus(),
      ]);
      setCurrent(cur);
      setTempHistory(tempHist);
      setPressHistory(pressHist);
      setAlarms(alm);
      setStatus(sts);
      setConnected(true);
    } catch {
      setConnected(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push("/login");
      return;
    }
    loadData();
    intervalRef.current = setInterval(loadData, 3000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [user, authLoading, router, loadData]);

  if (authLoading) return null;
  if (!user) return null;

  const temp = current["Temperatura"];
  const press = current["Pressão"];
  const running = current["Status"];
  const activeAlarms = alarms.filter(a => !a.acknowledged);

  const tempChartData = tempHistory.map(d => ({
    hora: new Date(d.timestamp).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    valor: Number(d.valor),
  }));

  const pressChartData = pressHistory.map(d => ({
    hora: new Date(d.timestamp).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    valor: Number(d.valor),
  }));

  const handleAck = async (id: number) => {
    try {
      await acknowledgeAlarm(id);
      loadData();
    } catch { /* ignore */ }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Dashboard Supervisório</h1>
          <p className="text-gray-600 mt-2">Monitoramento em tempo real do sistema industrial</p>
        </div>

        {/* Connection Status */}
        <div className={`mb-8 p-4 rounded-lg border flex items-center gap-3 ${
          connected 
            ? "bg-emerald-50 border-emerald-300 text-emerald-800" 
            : "bg-red-50 border-red-300 text-red-800"
        }`}>
          <span className={`w-3 h-3 rounded-full ${connected ? "bg-emerald-500 animate-pulse" : "bg-red-500"}`} />
          <span className="font-medium">
            {connected ? "✓ Sistema conectado e operacional" : "✗ Sistema desconectado"}
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600 mb-4"></div>
              <p className="text-gray-600">Carregando dados...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Active Alarms */}
            {activeAlarms.length > 0 && (
              <div className="mb-8 space-y-3">
                {activeAlarms.map(a => (
                  <div 
                    key={a.id} 
                    className={`flex items-center justify-between p-4 rounded-lg border-l-4 ${
                      a.priority === "ALTA" 
                        ? "bg-red-50 border-l-red-600 border-red-200" 
                        : "bg-amber-50 border-l-amber-600 border-amber-200"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span className="text-2xl">
                        {a.priority === "ALTA" ? "🚨" : "⚠️"}
                      </span>
                      <div>
                        <p className={`font-semibold ${a.priority === "ALTA" ? "text-red-900" : "text-amber-900"}`}>
                          ALARME {a.type} - {a.tag}
                        </p>
                        <p className={`text-sm ${a.priority === "ALTA" ? "text-red-700" : "text-amber-700"}`}>
                          {a.message}
                        </p>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleAck(a.id)}
                      className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 font-medium text-sm transition"
                    >
                      Reconhecer
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Real-time Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {/* Temperature Card */}
              <div className="bg-white rounded-lg shadow border border-gray-200 p-6 hover:shadow-md transition">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Temperatura</p>
                    <p className="text-gray-500 text-xs mt-1">
                      {temp ? new Date(temp.timestamp).toLocaleTimeString("pt-BR") : "--:--:--"}
                    </p>
                  </div>
                  <span className="text-3xl">🌡️</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className={`text-4xl font-bold ${
                    !temp ? "text-gray-400" :
                    Number(temp.valor) > 80 ? "text-red-600" : 
                    Number(temp.valor) > 60 ? "text-amber-600" : 
                    "text-emerald-600"
                  }`}>
                    {temp ? Number(temp.valor).toFixed(1) : "---"}
                  </p>
                  <p className="text-gray-600 font-medium">°C</p>
                </div>
                <div className="mt-4 bg-gray-200 rounded-full h-2 overflow-hidden">
                  {temp && (
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        Number(temp.valor) > 80 ? "bg-red-500" : 
                        Number(temp.valor) > 60 ? "bg-amber-500" : 
                        "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, (Number(temp.valor) / 100) * 100))}%` }}
                    />
                  )}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-gray-600">
                  <div>Min: 10°C</div>
                  <div>Max: 80°C</div>
                </div>
              </div>

              {/* Pressure Card */}
              <div className="bg-white rounded-lg shadow border border-gray-200 p-6 hover:shadow-md transition">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Pressão</p>
                    <p className="text-gray-500 text-xs mt-1">
                      {press ? new Date(press.timestamp).toLocaleTimeString("pt-BR") : "--:--:--"}
                    </p>
                  </div>
                  <span className="text-3xl">⚙️</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className={`text-4xl font-bold ${
                    !press ? "text-gray-400" :
                    Number(press.valor) > 5 ? "text-red-600" : 
                    Number(press.valor) > 3.5 ? "text-amber-600" : 
                    "text-emerald-600"
                  }`}>
                    {press ? Number(press.valor).toFixed(2) : "---"}
                  </p>
                  <p className="text-gray-600 font-medium">bar</p>
                </div>
                <div className="mt-4 bg-gray-200 rounded-full h-2 overflow-hidden">
                  {press && (
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        Number(press.valor) > 5 ? "bg-red-500" : 
                        Number(press.valor) > 3.5 ? "bg-amber-500" : 
                        "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, (Number(press.valor) / 6) * 100))}%` }}
                    />
                  )}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-gray-600">
                  <div>Min: 0.5 bar</div>
                  <div>Max: 5.0 bar</div>
                </div>
              </div>

              {/* Status Card */}
              <div className="bg-white rounded-lg shadow border border-gray-200 p-6 hover:shadow-md transition">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Status do Processo</p>
                    <p className="text-gray-500 text-xs mt-1">
                      {running ? new Date(running.timestamp).toLocaleTimeString("pt-BR") : "--:--:--"}
                    </p>
                  </div>
                  <span className="text-3xl">🔌</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center ${
                    running?.valor ? "bg-emerald-100" : "bg-red-100"
                  }`}>
                    <div className={`w-8 h-8 rounded-full ${
                      running?.valor ? "bg-emerald-500 animate-pulse" : "bg-red-500"
                    }`} />
                  </div>
                  <div>
                    <p className={`text-lg font-bold ${
                      running?.valor ? "text-emerald-600" : "text-red-600"
                    }`}>
                      {running ? (running.valor ? "LIGADO" : "DESLIGADO") : "---"}
                    </p>
                    <p className="text-gray-600 text-sm">
                      {running?.valor ? "Em execução" : "Parado"}
                    </p>
                  </div>
                </div>
                {status && (
                  <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-2 gap-2">
                    <div className="bg-gray-50 rounded p-3">
                      <p className="text-gray-600 text-xs font-medium">Leituras</p>
                      <p className="text-lg font-bold text-gray-900">{status.totalReadings}</p>
                    </div>
                    <div className="bg-gray-50 rounded p-3">
                      <p className="text-gray-600 text-xs font-medium">Alarmes Ativos</p>
                      <p className={`text-lg font-bold ${status.activeAlarms > 0 ? "text-red-600" : "text-emerald-600"}`}>
                        {status.activeAlarms}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Temperature Trend */}
              <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Tendência - Temperatura</h2>
                {tempChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={tempChartData}>
                      <defs>
                        <linearGradient id="gradTemp" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                      <XAxis dataKey="hora" tick={{ fill: "#9ca3af", fontSize: 11 }} interval="preserveStartEnd" />
                      <YAxis tick={{ fill: "#9ca3af" }} domain={[0, 100]} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: "#fff", border: "1px solid #e5e7eb", borderRadius: "8px" }}
                        formatter={(value: any) => [`${value?.toFixed(1)} °C`, "Temperatura"]}
                        labelStyle={{ color: "#1f2937" }}
                      />
                      <Area type="monotone" dataKey="valor" stroke="#10b981" strokeWidth={2} fill="url(#gradTemp)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-64 flex items-center justify-center text-gray-500">
                    <p>Aguardando dados...</p>
                  </div>
                )}
              </div>

              {/* Pressure Trend */}
              <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Tendência - Pressão</h2>
                {pressChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={pressChartData}>
                      <defs>
                        <linearGradient id="gradPress" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                      <XAxis dataKey="hora" tick={{ fill: "#9ca3af", fontSize: 11 }} interval="preserveStartEnd" />
                      <YAxis tick={{ fill: "#9ca3af" }} domain={[0, 6]} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: "#fff", border: "1px solid #e5e7eb", borderRadius: "8px" }}
                        formatter={(value: any) => [`${value?.toFixed(2)} bar`, "Pressão"]}
                        labelStyle={{ color: "#1f2937" }}
                      />
                      <Area type="monotone" dataKey="valor" stroke="#6366f1" strokeWidth={2} fill="url(#gradPress)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-64 flex items-center justify-center text-gray-500">
                    <p>Aguardando dados...</p>
                  </div>
                )}
              </div>
            </div>

            {/* Alarms Table */}
            {alarms.length > 0 && (
              <div className="bg-white rounded-lg shadow border border-gray-200 p-6 mb-8">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Histórico de Alarmes</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-gray-300">
                        <th className="py-3 px-4 text-gray-600 font-semibold">Prioridade</th>
                        <th className="py-3 px-4 text-gray-600 font-semibold">Tag</th>
                        <th className="py-3 px-4 text-gray-600 font-semibold">Tipo</th>
                        <th className="py-3 px-4 text-gray-600 font-semibold">Mensagem</th>
                        <th className="py-3 px-4 text-gray-600 font-semibold">Data/Hora</th>
                        <th className="py-3 px-4 text-gray-600 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {alarms.map(a => (
                        <tr key={a.id} className="border-b border-gray-200 hover:bg-gray-50">
                          <td className="py-3 px-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                              a.priority === "ALTA" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                            }`}>
                              {a.priority}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-900 font-medium">{a.tag}</td>
                          <td className="py-3 px-4 text-gray-700">{a.type}</td>
                          <td className="py-3 px-4 text-gray-600">{a.message}</td>
                          <td className="py-3 px-4 text-gray-600">{new Date(a.timestamp).toLocaleString("pt-BR")}</td>
                          <td className="py-3 px-4">
                            {a.acknowledged ? (
                              <span className="text-emerald-600 font-medium text-xs">✓ Reconhecido</span>
                            ) : (
                              <button 
                                onClick={() => handleAck(a.id)}
                                className="px-3 py-1 bg-amber-500 text-white rounded text-xs font-medium hover:bg-amber-600 transition"
                              >
                                Reconhecer
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Action Links */}
            <div className="mt-8 flex gap-4 justify-center">
              <Link href="/devices" className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium transition">
                ⚙️ Gerenciar Dispositivos
              </Link>
              <Link href="/historico" className="px-6 py-2 bg-gray-200 text-gray-900 rounded-lg hover:bg-gray-300 font-medium transition">
                📈 Ver Histórico
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
