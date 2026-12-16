import {
  alterar, getDados, novoId, hojeISO,
  type FrequenciaErroPartida, type RegistroErroPartida,
  type RevisaoPartida, type StatusErroPartida,
} from "./store";

export type NovoErroPartida = Omit<RegistroErroPartida, "chave" | "status">;

function novaChave(): string {
  try { return crypto.randomUUID(); }
  catch { return "erro-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2); }
}

export function salvarRevisaoPartida(input: {
  date?: string; map: string; agent: string; result: RevisaoPartida["result"];
  rr?: string; erros: NovoErroPartida[];
}): RevisaoPartida {
  return alterar((dados) => {
    const revisao: RevisaoPartida = {
      id: novoId(), date: input.date || hojeISO(), map: input.map,
      agent: input.agent || "Não informado", result: input.result, rr: input.rr?.trim() || "",
      erros: input.erros.map((erro) => ({ ...erro, chave: novaChave(), status: "Pendente" })),
      created_at: new Date().toISOString(),
    };
    dados.erros_partida.push(revisao);
    return revisao;
  });
}

export function historicoRevisoesPartida(): RevisaoPartida[] {
  return [...getDados().erros_partida].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
}
export function atualizarStatusErroPartida(id:number,chave:string,status:StatusErroPartida):void {
  alterar((dados)=>{const partida=dados.erros_partida.find((p)=>p.id===id);const erro=partida?.erros.find((e)=>e.chave===chave);if(erro)erro.status=status;});
}
export function excluirRevisaoPartida(id:number):void {
  alterar((dados)=>{dados.erros_partida=dados.erros_partida.filter((p)=>p.id!==id);});
}
export function pesoFrequenciaErro(f:FrequenciaErroPartida):number {
  return f==="4+ vezes"?4:f==="2–3 vezes"?2.5:1;
}
