// Código de pareamento (8 caracteres), o mesmo do "Conectar com número de telefone" do WhatsApp.
//
// Como a Evolution 2.3.7 se comporta em GET /instance/connect/{nome}?number=...
//   - "close": abre a conexão com o número e passa a pedir o código ao WhatsApp (chega 2 a 5 s depois).
//   - "connecting": IGNORA o número e só devolve o que já existe. Aberta por QR Code, o código vem sempre vazio.
// Por isso, um número que está "Conectando" pelo QR precisa ser fechado antes de pedir o código.
//
// Só pode fechar quem está SEM vínculo: fechar um número pareado que caiu por segundos apagaria o vínculo.
// O sinal é o status gravado no banco da Evolution: ela só grava "connecting" quando emite um QR (sem vínculo);
// na queda rápida de um número pareado o gravado continua "open".
import { soDigitosDoNumero } from "./numero";

export type EstadoConexao = "open" | "connecting" | "close";

export interface AcoesPareamento {
  /** Estado ao vivo (GET /instance/connectionState). */
  estado: () => Promise<string | undefined>;
  /** Status gravado no banco da Evolution (GET /instance/fetchInstances). */
  statusGravado: () => Promise<string | undefined>;
  /** GET /instance/connect; devolve o código, se houver, e lança FalhaPareamento se o WhatsApp recusou o pedido. */
  conectar: (numero?: string) => Promise<string | null>;
  /** DELETE /instance/logout: fecha a conexão e apaga só a sessão (mensagens e contatos ficam). */
  fechar: () => Promise<void>;
  esperar: (ms: number) => Promise<void>;
}

export type ErroPareamento = "semNumero" | "jaConectado" | "reconectando" | "naoFechou" | "semCodigo" | "limite" | "recusado";

export class FalhaPareamento extends Error {
  constructor(public motivo: ErroPareamento) {
    super(motivo);
  }
}

/** Resposta de GET /instance/connect. `pairingError` vem da imagem da VPS (`/docker/evolution/build-codigo`): 429 = pedidos demais. */
export function codigoDaResposta(resposta: { pairingCode?: string | null; pairingError?: string | null } | null | undefined): string | null {
  if (resposta?.pairingError) throw new FalhaPareamento(resposta.pairingError === "429" ? "limite" : "recusado");
  return resposta?.pairingCode ?? null;
}

const comDdi = (digitos: string): string | null => {
  if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`;
  return digitos.length >= 12 && digitos.length <= 15 ? digitos : null;
};

/**
 * Número com DDI para pedir o código. O cadastro costuma vir sem o 55, e sem ele o WhatsApp não acha a conta.
 * Se a última conta conectada (ownerJid) for o mesmo número, usa a forma dela: é como o WhatsApp o conhece
 * (há contas antigas sem o 9).
 */
export function numeroPareamento(instancia: { number?: string | null; ownerJid?: string | null }): string | null {
  const cadastro = comDdi(soDigitosDoNumero(instancia.number));
  const conta = comDdi(soDigitosDoNumero(instancia.ownerJid));
  if (!cadastro) return conta;
  const mesmo = conta && conta.slice(0, 4) === cadastro.slice(0, 4) && conta.slice(-8) === cadastro.slice(-8);
  return mesmo ? conta : cadastro;
}

/** Telefone como o WhatsApp mostra: +55 47 99999-1234. Usa o do cadastro (com o 9); sem ele, o da conta. */
export function telefoneInternacional(instancia: { number?: string | null; ownerJid?: string | null }): string | null {
  const d = comDdi(soDigitosDoNumero(instancia.number)) ?? comDdi(soDigitosDoNumero(instancia.ownerJid));
  if (!d) return null;
  if (!d.startsWith("55") || d.length > 13) return `+${d}`;
  return `+55 ${d.slice(2, 4)} ${d.slice(4, -4)}-${d.slice(-4)}`;
}

const TENTATIVAS_FECHAR = 8;
const TENTATIVAS_CODIGO = 14;

/** Gera o código. `anterior` é o último mostrado: a Evolution pode devolvê-lo por instantes antes do novo. */
export async function gerarCodigoPareamento(acoes: AcoesPareamento, numero: string | null, anterior = ""): Promise<string> {
  if (!numero) throw new FalhaPareamento("semNumero");

  const estado = await acoes.estado();
  if (estado === "open") throw new FalhaPareamento("jaConectado");

  if (estado === "connecting") {
    // Já aberta pelo número: o código atual serve.
    const atual = await acoes.conectar();
    if (atual) return atual;

    if ((await acoes.statusGravado()) === "open") throw new FalhaPareamento("reconectando");

    // A Evolution às vezes responde erro no logout mesmo tendo fechado; o que vale é o estado conferido a seguir.
    await acoes.fechar().catch(() => undefined);
    let fechou = false;
    for (let i = 0; i < TENTATIVAS_FECHAR && !fechou; i++) {
      await acoes.esperar(1000);
      fechou = (await acoes.estado()) === "close";
    }
    if (!fechou) throw new FalhaPareamento("naoFechou");
    await acoes.esperar(1500); // a Evolution ainda está apagando a sessão antiga
  }

  let codigo = await acoes.conectar(numero);
  for (let i = 0; i < TENTATIVAS_CODIGO && (!codigo || codigo === anterior); i++) {
    await acoes.esperar(1500);
    codigo = await lerCodigoAtual(acoes);
  }
  if (!codigo || codigo === anterior) throw new FalhaPareamento("semCodigo");
  return codigo;
}

/** Código em vigor: um por conexão, que o WhatsApp fecha em cerca de 3 min 30 s. Nunca abre conexão nova. */
export async function lerCodigoAtual(acoes: Pick<AcoesPareamento, "estado" | "conectar">): Promise<string | null> {
  return (await acoes.estado()) === "connecting" ? acoes.conectar() : null;
}
