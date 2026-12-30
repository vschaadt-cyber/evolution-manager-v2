import assert from "node:assert/strict";
import test from "node:test";

import { AcoesPareamento, codigoDaResposta, FalhaPareamento, gerarCodigoPareamento, lerCodigoAtual, numeroPareamento, telefoneInternacional } from "./codigoPareamento";

/** Imita a Evolution 2.3.7: em "connecting" o número é ignorado; o código só sai de conexão aberta pelo número. */
function evolutionFalsa(inicial: { estado: string; gravado: string; aberta?: "qr" | "numero"; codigo?: string }) {
  const s = { ...inicial, chamadas: [] as string[], leituras: 0 };
  const acoes: AcoesPareamento = {
    estado: async () => s.estado,
    statusGravado: async () => s.gravado,
    conectar: async (numero) => {
      s.chamadas.push(numero ? `conectar:${numero}` : "conectar");
      if (s.estado === "close") {
        s.estado = "connecting";
        s.aberta = numero ? "numero" : "qr";
        return s.codigo ?? null;
      }
      if (s.aberta !== "numero") return null;
      return ++s.leituras >= 2 ? "ABCD1234" : (s.codigo ?? null);
    },
    fechar: async () => {
      s.chamadas.push("fechar");
      s.estado = "close";
      throw new Error("500"); // a Evolution pode responder erro mesmo tendo fechado
    },
    esperar: async () => undefined,
  };
  return { s, acoes };
}
const motivo = (m: string) => (e: unknown) => e instanceof FalhaPareamento && e.motivo === m;

test("numeroPareamento: acrescenta o 55 e usa a forma da conta quando é o mesmo número", () => {
  assert.equal(numeroPareamento({ number: "47999991234" }), "5547999991234");
  assert.equal(numeroPareamento({ number: "5547999991234" }), "5547999991234");
  assert.equal(numeroPareamento({ number: "47999991234", ownerJid: "554799991234@s.whatsapp.net" }), "554799991234");
  assert.equal(numeroPareamento({ number: "47999991234", ownerJid: "554788887777@s.whatsapp.net" }), "5547999991234");
  assert.equal(numeroPareamento({ number: "", ownerJid: null }), null);
});

test("presa em 'Conectando' pelo QR: fecha, abre pelo número e devolve o código", async () => {
  const { s, acoes } = evolutionFalsa({ estado: "connecting", gravado: "connecting", aberta: "qr" });
  assert.equal(await gerarCodigoPareamento(acoes, "5547999991234"), "ABCD1234");
  assert.deepEqual(s.chamadas.slice(0, 3), ["conectar", "fechar", "conectar:5547999991234"]);
});

test("número pareado que só oscilou NUNCA é fechado", async () => {
  const { s, acoes } = evolutionFalsa({ estado: "connecting", gravado: "open", aberta: "qr" });
  await assert.rejects(gerarCodigoPareamento(acoes, "5547999991234"), motivo("reconectando"));
  assert.equal(s.chamadas.includes("fechar"), false);
});

test("conectado ou sem número: explica e não chama nada", async () => {
  const { s, acoes } = evolutionFalsa({ estado: "open", gravado: "open" });
  await assert.rejects(gerarCodigoPareamento(acoes, "5547999991234"), motivo("jaConectado"));
  await assert.rejects(gerarCodigoPareamento(acoes, null), motivo("semNumero"));
  assert.deepEqual(s.chamadas, []);
});

test("desconectado: ignora o código velho e espera o novo", async () => {
  const { acoes } = evolutionFalsa({ estado: "close", gravado: "close", codigo: "VELHO000" });
  assert.equal(await gerarCodigoPareamento(acoes, "5547999991234", "VELHO000"), "ABCD1234");
});

test("WhatsApp não respondeu: erro em vez de tela vazia", async () => {
  const { acoes } = evolutionFalsa({ estado: "close", gravado: "close" });
  await assert.rejects(gerarCodigoPareamento({ ...acoes, conectar: async () => null }, "5547999991234"), motivo("semCodigo"));
});

test("lerCodigoAtual: com a conexão fechada não abre outra", async () => {
  const { s, acoes } = evolutionFalsa({ estado: "close", gravado: "close" });
  assert.equal(await lerCodigoAtual(acoes), null);
  assert.deepEqual(s.chamadas, []);
});

test("telefoneInternacional: igual ao WhatsApp", () => {
  assert.equal(telefoneInternacional({ number: "47999991234", ownerJid: "554799991234@s.whatsapp.net" }), "+55 47 99999-1234");
  assert.equal(telefoneInternacional({ number: "", ownerJid: "554799991234@s.whatsapp.net" }), "+55 47 9999-1234");
  assert.equal(telefoneInternacional({}), null);
});

test("WhatsApp recusou (429): mostra o limite e não pede outro código em seguida", async () => {
  assert.equal(codigoDaResposta({ pairingCode: "ABCD1234", pairingError: null }), "ABCD1234");
  assert.equal(codigoDaResposta({ pairingCode: null }), null);
  assert.throws(() => codigoDaResposta({ pairingCode: null, pairingError: "408" }), motivo("recusado"));
  const { s, acoes } = evolutionFalsa({ estado: "connecting", gravado: "connecting", aberta: "numero" });
  const recusada = { ...acoes, conectar: async () => codigoDaResposta({ pairingCode: null, pairingError: "429" }) };
  await assert.rejects(gerarCodigoPareamento(recusada, "5547999991234"), motivo("limite"));
  assert.equal(s.chamadas.includes("fechar"), false);
});
