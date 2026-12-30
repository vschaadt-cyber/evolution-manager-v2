import { Instance } from "@/types/evolution.types";

import { AcoesPareamento, codigoDaResposta } from "@/lib/codigoPareamento";

import { api } from "../api";
import { fetchInstance } from "./fetchInstance";

/** Chamadas à Evolution usadas pelo código de pareamento, com a chave da própria instância. */
export function acoesPareamento(instancia: Pick<Instance, "id" | "name" | "token">): AcoesPareamento {
  const nome = encodeURIComponent(instancia.name);
  const headers = { apikey: instancia.token };
  return {
    estado: async () => (await api.get(`/instance/connectionState/${nome}`, { headers })).data?.instance?.state,
    statusGravado: async () => (await fetchInstance({ instanceId: instancia.id }))?.connectionStatus,
    conectar: async (numero) => codigoDaResposta((await api.get(`/instance/connect/${nome}`, { headers, params: { number: numero } })).data),
    fechar: async () => {
      await api.delete(`/instance/logout/${nome}`, { headers });
    },
    esperar: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  };
}
