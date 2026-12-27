"use client";

import { useEffect, useState } from "react";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const COR = "#FFB547";
const COR_CLARA = "#FFD58A";

// Lançamento à meia-noite de Brasília do dia anunciado; sai da lista quando o dia termina.
const inicio = (d) => new Date(`${d}T00:00:00-03:00`).getTime();
const fim = (d) => inicio(d) + 86400000;

function dataCurta(d) {
  const [, m, dia] = d.split("-");
  return `${dia}/${m}`;
}

function dataLonga(d) {
  const [, m, dia] = d.split("-");
  return `${Number(dia)} de ${MESES[Number(m) - 1]}`;
}

function restante(alvo) {
  const diff = alvo - Date.now();
  if (diff <= 0) return null;
  return {
    dias: Math.floor(diff / 86400000),
    horas: Math.floor((diff % 86400000) / 3600000),
    min: Math.floor((diff % 3600000) / 60000),
    seg: Math.floor((diff % 60000) / 1000),
  };
}

function Bloco({ valor, rotulo }) {
  return (
    <div className="flex min-w-[52px] flex-col items-center border bg-ink/65 px-2.5 py-1.5" style={{ borderColor: `${COR}73` }}>
      <span className="font-display text-xl text-paper">{String(valor).padStart(2, "0")}</span>
      <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: COR_CLARA }}>{rotulo}</span>
    </div>
  );
}

function Contagem({ data }) {
  const [t, setT] = useState(null);
  useEffect(() => {
    const alvo = inicio(data);
    setT(restante(alvo));
    const id = setInterval(() => setT(restante(alvo)), 1000);
    return () => clearInterval(id);
  }, [data]);
  if (!t) {
    return <p className="font-mono text-xs uppercase tracking-widest" style={{ color: COR_CLARA }}>Chega hoje</p>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Bloco valor={t.dias} rotulo="dias" />
      <Bloco valor={t.horas} rotulo="horas" />
      <Bloco valor={t.min} rotulo="min" />
      <Bloco valor={t.seg} rotulo="seg" />
    </div>
  );
}

function Nome({ item }) {
  return (
    <>
      {item.jogo}
      {item.versao && <span className="ml-1.5 font-mono text-[10px] uppercase tracking-wider text-dim">({item.versao})</span>}
    </>
  );
}

export default function Lancamentos2027({ dados }) {
  const [agora, setAgora] = useState(null);
  useEffect(() => {
    setAgora(Date.now());
    const id = setInterval(() => setAgora(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const proximos = dados.datados
    .filter((j) => agora === null || fim(j.data) > agora)
    .sort((a, b) => a.data.localeCompare(b.data));

  if (proximos.length === 0 && dados.semDia.length === 0) return null;

  const destaque = proximos[0];
  const mesmoDia = destaque ? proximos.filter((j) => j.data === destaque.data) : [];
  const lista = proximos.slice(mesmoDia.length);

  const porMes = [];
  for (const j of lista) {
    const m = Number(j.data.slice(5, 7)) - 1;
    const ultimo = porMes[porMes.length - 1];
    if (ultimo && ultimo.m === m) ultimo.itens.push(j);
    else porMes.push({ m, itens: [j] });
  }

  return (
    <section className="py-8" aria-label="Lançamentos de 2027">
      <div className="overflow-hidden border" style={{ borderColor: `${COR}80` }}>
        <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="flex flex-col justify-center gap-3 p-6 md:p-8" style={{ background: "linear-gradient(135deg, #2A1606 0%, #3A1D08 45%, #1B0F06 100%)" }}>
            <p className="font-mono text-[10px] uppercase tracking-[0.3em]" style={{ color: COR_CLARA }}>Especial · Lançamentos de 2027</p>
            {destaque ? (
              <>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-paper/60">Próximo lançamento</p>
                <h2 className="font-display text-2xl uppercase leading-tight text-paper md:text-3xl">
                  {mesmoDia.map((j, i) => (
                    <span key={j.jogo + (j.versao || "")} className="block">
                      {i > 0 && <span className="mr-2" style={{ color: COR }}>+</span>}
                      {j.jogo}
                      {j.versao && <span className="ml-2 align-middle font-mono text-[10px] tracking-wider text-paper/60">({j.versao})</span>}
                    </span>
                  ))}
                </h2>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: COR }}>{dataLonga(destaque.data)} de 2027</p>
                {mesmoDia.map((j) => (
                  <p key={"p" + j.jogo + (j.versao || "")} className="font-mono text-[10px] uppercase tracking-[0.18em] text-paper/60">
                    {mesmoDia.length > 1 && <span className="text-paper/80">{j.jogo}: </span>}
                    {j.plataformas}
                  </p>
                ))}
                <Contagem data={destaque.data} />
              </>
            ) : (
              <h2 className="font-display text-2xl uppercase leading-tight text-paper md:text-3xl">O que ainda vem em 2027</h2>
            )}
          </div>

          <div className="bg-ink/80 p-5 md:p-6">
            {porMes.length > 0 && (
              <div className="max-h-[440px] overflow-y-auto pr-2">
                {porMes.map((g) => (
                  <div key={g.m} className="mb-4 last:mb-0">
                    <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.3em]" style={{ color: COR }}>{MESES[g.m]}</p>
                    <ul>
                      {g.itens.map((j) => (
                        <li key={j.jogo + (j.versao || "")} className="grid grid-cols-[48px_minmax(0,1fr)] gap-x-3 border-t border-paper/10 py-2 sm:grid-cols-[48px_minmax(0,1fr)_minmax(0,auto)]">
                          <span className="font-mono text-xs text-paper/70">{dataCurta(j.data)}</span>
                          <span className="text-sm font-semibold leading-snug text-paper"><Nome item={j} /></span>
                          <span className="col-start-2 font-mono text-[10px] uppercase leading-snug tracking-wider text-dim sm:col-start-3 sm:text-right">{j.plataformas}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {dados.semDia.length > 0 && (
              <div className={porMes.length > 0 ? "mt-5 border-t pt-4" : ""} style={{ borderColor: `${COR}40` }}>
                <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.3em]" style={{ color: COR }}>Ainda em 2027, sem dia marcado</p>
                <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  {dados.semDia.map((j) => (
                    <li key={j.jogo} className="leading-snug">
                      <span className="text-sm font-semibold text-paper">{j.jogo}</span>
                      <span className="block font-mono text-[10px] uppercase tracking-wider text-dim">{j.quando} · {j.plataformas}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
