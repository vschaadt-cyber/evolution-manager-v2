import { ChevronRight, Copy, EllipsisVertical, MessageCircle, Settings } from "lucide-react";
import { ReactNode, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

import { copyToClipboard } from "@/utils/copy-to-clipboard";

import { Button } from "./ui/button";

const Icone = ({ children, verde }: { children: ReactNode; verde?: boolean }) => (
  <span className={`mx-1 inline-flex h-6 w-6 items-center justify-center rounded-md align-middle ${verde ? "bg-emerald-600 text-white" : "border border-muted-foreground/60 text-muted-foreground"}`}>
    {children}
  </span>
);

/** Tela do código de pareamento, no mesmo formato do WhatsApp Web ("Insira o código no seu celular"). */
export function ConexaoPorCodigo({ codigo, telefone, onUsarQr }: { codigo: string; telefone: string | null; onUsarQr: () => void }) {
  const { t } = useTranslation();
  const p = (chave: string) => t(`instance.dashboard.pairing.${chave}`);

  const quadro = useRef<HTMLDivElement>(null);

  // Ctrl+C com o código na tela copia os 8 caracteres juntos, sem traço nem quebra de linha.
  // Vale sem nada selecionado, com a seleção dentro do código ou passando da borda sem pegar outro texto;
  // fora disso, o navegador copia o normal. (Sem isto, cada quadradinho colava em uma linha.)
  useEffect(() => {
    const aoCopiar = (evento: ClipboardEvent) => {
      if (evento.target instanceof HTMLInputElement || evento.target instanceof HTMLTextAreaElement) return;
      const selecao = window.getSelection();
      const vazia = !selecao || selecao.isCollapsed;
      const noCodigo = !!quadro.current && !!selecao && quadro.current.contains(selecao.anchorNode) && quadro.current.contains(selecao.focusNode);
      const soCodigo = !!selecao && selecao.toString().replace(/[^A-Za-z0-9]/g, "") === codigo;
      if (!evento.clipboardData || (!vazia && !noCodigo && !soCodigo)) return;
      evento.clipboardData.setData("text/plain", codigo);
      evento.preventDefault();
      toast.success("Copiado para a área de transferência");
    };
    document.addEventListener("copy", aoCopiar);
    return () => document.removeEventListener("copy", aoCopiar);
  }, [codigo]);

  const passos: ReactNode[] = [
    <>
      {p("steps.open")} <strong className="font-semibold">WhatsApp</strong>
      <Icone verde>
        <MessageCircle size={15} />
      </Icone>
      {p("steps.onPhone")}
    </>,
    <>
      {p("steps.tap")} <strong className="font-semibold">{p("steps.more")}</strong>
      <Icone>
        <EllipsisVertical size={15} />
      </Icone>
      {p("steps.android")} <strong className="font-semibold">{p("steps.settings")}</strong>
      <Icone>
        <Settings size={15} />
      </Icone>
      {p("steps.iphone")}
    </>,
    <>
      {p("steps.tap")} <strong className="font-semibold">{p("steps.devices")}</strong> {p("steps.then")} <strong className="font-semibold">{p("steps.link")}</strong>.
    </>,
    <>
      {p("steps.tap")} <strong className="font-semibold">{p("steps.byPhone")}</strong> {p("steps.enter")}
    </>,
  ];

  return (
    <div>
      <h2 className="text-2xl font-normal sm:text-3xl">{p("title")}</h2>
      {telefone && (
        <p className="mt-1">
          {p("account")} <strong className="whitespace-nowrap font-semibold">{telefone}</strong>
        </p>
      )}

      <div className="mt-6 rounded-lg bg-muted px-2 py-6 text-center">
        <div ref={quadro} className="flex items-center justify-center gap-1 sm:gap-2" role="text" aria-label={codigo.split("").join(" ")}>
          {codigo.split("").map((letra, index) => (
            <span key={index} className="contents">
              {index === 4 && <span className="text-2xl font-bold">-</span>}
              <span className="flex h-11 w-8 items-center justify-center rounded-lg border border-muted-foreground/60 bg-background text-xl font-semibold sm:h-12 sm:w-11 sm:text-2xl">{letra}</span>
            </span>
          ))}
        </div>
        <Button variant="outline" size="sm" className="mt-4 gap-2" onClick={() => copyToClipboard(codigo)}>
          <Copy size={15} /> {p("copy")}
        </Button>
        <p className="mt-3 text-xs text-muted-foreground">{p("hint")}</p>
      </div>

      <ol className="mt-6">
        {passos.map((passo, index) => (
          <li key={index} className="relative flex gap-3 pb-5 last:pb-0">
            {index < passos.length - 1 && <span aria-hidden className="absolute bottom-0 left-[13px] top-7 w-px bg-foreground" />}
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-foreground text-sm">{index + 1}</span>
            <span className="pt-0.5">{passo}</span>
          </li>
        ))}
      </ol>

      <button type="button" onClick={onUsarQr} className="ml-10 mt-5 inline-flex items-center gap-1 font-semibold">
        <span className="border-b-2 border-emerald-500">{p("useQr")}</span>
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
