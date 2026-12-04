import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllPosts, getPost } from "../../../lib/posts";
import { Cover, CategoryTag, Nota, NewsCard } from "../../../components/Cards";
import TweetEmbed from "../../../components/TweetEmbed";
import RedditEmbed from "../../../components/RedditEmbed";
import ShareButtons from "../../../components/ShareButtons";
import NewsletterBox from "../../../components/NewsletterBox";
import GrupoWhatsApp from "../../../components/GrupoWhatsApp";
import QRCode from "../../../components/QRCode";
import Comentarios from "../../../components/Comentarios";
import { comentariosAtivos } from "../../../lib/comentarios";
import ArticleGallery from "../../../components/ArticleGallery";
import { imgOtimizada, altDaLegenda } from "../../../lib/img";
import { EmpresaTags } from "../../../components/Empresas";

function redditId(texto) {
  const m = texto.match(/reddit\.com\/r\/\w+\/comments\/([a-z0-9]+)/i);
  return m ? m[1] : texto.trim();
}

function tweetId(texto) {
  const m = texto.match(/(?:twitter\.com|x\.com)\/\w+\/status\/(\d+)/);
  return m ? m[1] : null;
}

function youTubeId(texto) {
  const m = texto.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/) || texto.match(/^([\w-]{11})$/);
  return m ? m[1] : null;
}

// Matérias assinadas pela redação (campo "author" começando com "Redação") não levam ao perfil do editor.
function ehRedacao(post) {
  return typeof post.author === "string" && post.author.startsWith("Redação");
}

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }) {
  const post = getPost(params.slug);
  if (!post) return {};
  const url = `/noticia/${post.slug}`;
  const og = `/og/${post.slug}.jpg`;
  return {
    title: `${post.title} — Acerto Games`,
    description: post.excerpt,
    authors: [ehRedacao(post) ? { name: post.author, url: "https://acertogames.com.br" } : { name: post.author, url: "https://acertogames.com.br/autor/bruno-vazquez" }],
    alternates: { canonical: url },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      url,
      type: "article",
      siteName: "Acerto Games",
      locale: "pt_BR",
      publishedTime: post.publicadoEm,
      ...((post.atualizadoEm || post.publicadoEm) ? { modifiedTime: post.atualizadoEm || post.publicadoEm } : {}),
      authors: [post.author],
      section: post.category,
      // Imagem própria de compartilhamento: JPEG 1200x630 leve, gerado a partir da capa
      // (ver app/og/[slug]/route.js). Garante a prévia no WhatsApp, Facebook e X.
      images: [{ url: og, secureUrl: `https://acertogames.com.br${og}`, width: 1200, height: 630, type: "image/jpeg", alt: post.imageAlt || post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: [{ url: og, alt: post.imageAlt || post.title }],
    },
  };
}

function relacionadas(post) {
  const palavras = post.title.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
  return getAllPosts()
    .filter((p) => p.slug !== post.slug)
    .map((p) => {
      const texto = `${p.title} ${p.excerpt}`.toLowerCase();
      const pontos = palavras.filter((w) => texto.includes(w)).length * 2 + (p.category === post.category ? 1 : 0);
      return { p, pontos };
    })
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, 3)
    .map((x) => x.p);
}

export default function Noticia({ params }) {
  const post = getPost(params.slug);
  if (!post) notFound();

  const isReview = post.category === "review";
  const isOpinion = post.category === "opinião";
  const tipoSchema = isReview ? "Review" : isOpinion ? "Article" : "NewsArticle";
  const dataPublicacao = post.publicadoEm || undefined;
  const dataModificacao = post.atualizadoEm || dataPublicacao;
  const urlCompleta = `https://acertogames.com.br/noticia/${post.slug}`;

  const schemaArtigo = {
    "@context": "https://schema.org",
    "@type": tipoSchema,
    headline: post.title,
    description: post.excerpt,
    author: ehRedacao(post)
      ? { "@type": "Organization", name: "Acerto Games", url: "https://acertogames.com.br" }
      : {
          "@type": "Person",
          name: post.author,
          url: "https://acertogames.com.br/autor/bruno-vazquez",
          jobTitle: "Fundador e editor-chefe do Acerto Games",
        },
    publisher: {
      "@type": "Organization",
      name: "Acerto Games",
      url: "https://acertogames.com.br",
      logo: {
        "@type": "ImageObject",
        url: "https://acertogames.com.br/icon.png",
      },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": urlCompleta },
    inLanguage: "pt-BR",
    ...(dataPublicacao ? { datePublished: dataPublicacao } : {}),
    ...(dataModificacao ? { dateModified: dataModificacao } : {}),
    image: [
      `https://acertogames.com.br/og/${post.slug}.jpg`,
      ...(post.image ? [post.image.startsWith("http") ? post.image : `https://acertogames.com.br${post.image}`] : []),
    ],
    ...(isReview
      ? {
          itemReviewed: {
            "@type": "VideoGame",
            name: post.jogoReviewado || post.title.replace(/^(Review|Análise|Crítica)[: \-]+/i, "").trim(),
          },
          ...(post.nota !== undefined
            ? {
                reviewRating: {
                  "@type": "Rating",
                  ratingValue: post.nota,
                  bestRating: 10,
                  worstRating: 0,
                },
              }
            : {}),
          reviewBody: post.excerpt,
        }
      : {}),
  };

  const schemaBreadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Acerto Games", item: "https://acertogames.com.br/" },
      { "@type": "ListItem", position: 2, name: post.category === "opinião" ? "Opinião" : post.category === "review" ? "Reviews" : "Notícias", item: `https://acertogames.com.br/${post.category === "opinião" ? "opinioes" : post.category === "review" ? "reviews" : "noticias"}` },
      { "@type": "ListItem", position: 3, name: post.title, item: urlCompleta },
    ],
  };

  // Dados estruturados de vídeo (Google): um VideoObject por vídeo do YouTube no corpo
  const idsVideo = [...new Set((post.body || [])
    .filter((par) => typeof par === "string" && par.startsWith("video:"))
    .map((par) => youTubeId(par.slice(6).trim()))
    .filter(Boolean))];
  const schemasVideo = idsVideo.map((id, i) => ({
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: idsVideo.length > 1 ? `${post.title} (vídeo ${i + 1})` : post.title,
    description: post.excerpt || post.title,
    thumbnailUrl: [`https://i.ytimg.com/vi/${id}/hqdefault.jpg`],
    ...(dataPublicacao ? { uploadDate: dataPublicacao } : {}),
    embedUrl: `https://www.youtube.com/embed/${id}`,
    contentUrl: `https://www.youtube.com/watch?v=${id}`,
    inLanguage: "pt-BR",
    isPartOf: { "@type": tipoSchema, "@id": urlCompleta },
  }));

  // Vídeos do Instagram (reel/tv) incorporados no corpo também viram VideoObject,
  // com a capa indicada no marcador ou a imagem principal da matéria como miniatura.
  const absoluta = (src) => (src && src.startsWith("/") ? `https://acertogames.com.br${src}` : src);
  const videosInstagram = [...new Map((post.body || [])
    .filter((par) => typeof par === "string" && par.startsWith("instagram:"))
    .map((par) => {
      const [igUrl, igCapa] = par.slice(10).split("|").map((x) => x.trim());
      const m = (igUrl || "").match(/instagram\.com\/(reel|tv)\/([A-Za-z0-9_-]+)/);
      return m ? [m[2], { tipo: m[1], id: m[2], capa: igCapa && igCapa.startsWith("/") ? igCapa : null }] : null;
    })
    .filter(Boolean)).values()];
  const totalVideos = idsVideo.length + videosInstagram.length;
  videosInstagram.forEach((v, i) => {
    const miniatura = absoluta(v.capa || post.image);
    if (!miniatura) return;
    schemasVideo.push({
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: totalVideos > 1 ? `${post.title} (vídeo ${idsVideo.length + i + 1})` : post.title,
      description: post.excerpt || post.title,
      thumbnailUrl: [miniatura],
      ...(dataPublicacao ? { uploadDate: dataPublicacao } : {}),
      embedUrl: `https://www.instagram.com/${v.tipo}/${v.id}/embed/`,
      contentUrl: `https://www.instagram.com/${v.tipo}/${v.id}/`,
      inLanguage: "pt-BR",
      isPartOf: { "@type": tipoSchema, "@id": urlCompleta },
    });
  });

  const leiaTambem = relacionadas(post);
  const materiasLaterais = getAllPosts()
    .filter((p) => p.slug !== post.slug)
    .slice(0, 5);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaArtigo) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaBreadcrumb) }} />
      {schemasVideo.map((v, i) => (
        <script key={`video-ld-${i}`} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(v) }} />
      ))}

      <Link href="/" className="font-mono text-xs uppercase tracking-widest text-dim hover:text-arcade">
        ◂ Voltar para a home
      </Link>

      <div className="mt-6 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <article className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryTag category={post.category} label={post.rotulo} rumor={post.rumor} />
            <EmpresaTags post={post} />
          </div>
          <h1 className="mt-3 font-display text-3xl leading-tight md:text-4xl">{post.title}</h1>
          <p className="mt-3 text-lg text-dim">{post.excerpt}</p>
          <div className="mt-4 flex items-center gap-3">
            {post.authorImage && (
              <img
                {...imgOtimizada(post.authorImage, "48px", { max: 384 })}
                alt={`Foto de ${post.author}`}
                width="48"
                height="48"
                className="h-12 w-12 shrink-0 rounded-full border border-edge object-cover"
              />
            )}
            <p className="font-mono text-xs uppercase tracking-widest text-dim">
              Por {ehRedacao(post) ? (
                <span className="text-paper">{post.author}</span>
              ) : post.authorImage ? (
                <span className="font-semibold text-paper">{post.author}</span>
              ) : (
                <Link href="/autor/bruno-vazquez" rel="author" className="text-paper hover:text-arcade">{post.author}</Link>
              )}
              {(!post.author || post.author === "Bruno Vazquez") && (
                <span className="normal-case tracking-normal"> - Fundador e editor-chefe do Acerto Games</span>
              )} · {post.date} · {post.readTime} de leitura
            </p>
          </div>

          {isOpinion && (
            <aside className="mt-5 border-l-2 border-[#FF7A45] bg-surface px-4 py-3 text-sm leading-relaxed text-dim">
              <strong className="text-[#FF9A6B]">OPINIÃO DO ACERTO GAMES</strong><br />
              Este texto apresenta uma posição editorial. Os fatos e fontes são separados da interpretação do autor.
            </aside>
          )}

          <Cover colors={post.cover} image={post.image} alt={post.imageAlt || post.title} position={post.imagePos} fit="contain" className="mt-6 aspect-video w-full" />
          {post.imageCredit && (
            <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-dim">📷 {post.imageCredit}</p>
          )}

          {post.nota !== undefined && (
            <div className="mt-6 flex items-center gap-4 border border-edge bg-surface p-4">
              <Nota value={post.nota} size="lg" />
              <p className="font-mono text-sm uppercase tracking-wide text-dim">Nota final do Acerto Games</p>
            </div>
          )}

          <div className="mt-8 space-y-5 text-lg leading-relaxed">
            {post.body.map((paragraph, i) => {
              if (paragraph.toLowerCase().startsWith("veredito:")) {
                const detalhes = paragraph.slice(paragraph.indexOf(":") + 1).split("|").map((x) => x.trim());
                return (
                  <div key={i} className="rounded-lg border border-edge bg-surface p-5">
                    <h3 className="font-display text-xl font-bold text-arcade">Veredito</h3>
                    <p className="mt-2 text-base leading-relaxed">{detalhes[3] || ""}</p>
                    {(detalhes[4] || detalhes[5]) && (
                      <div className="mt-5 grid gap-5 border-t border-edge pt-5 sm:grid-cols-2">
                        {[["Pontos positivos", detalhes[4], "+", "text-arcade"], ["Pontos negativos", detalhes[5], "−", "text-[#FF6B6B]"]].filter(([, lista]) => lista).map(([rotulo, lista, sinal, cor]) => (
                          <div key={rotulo} className="min-w-0">
                            <p className={`font-mono text-xs uppercase tracking-wider ${cor}`}>{rotulo}</p>
                            <ul className="mt-2 space-y-1.5 text-sm leading-snug">
                              {lista.split(";").map((item) => item.trim()).filter(Boolean).map((item, j) => (
                                <li key={j} className="flex gap-2"><span className={`font-mono font-bold ${cor}`} aria-hidden="true">{sinal}</span><span>{item}</span></li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                    {post.fichaTecnica && (
                      <div className="mt-5 grid gap-4 border-t border-edge pt-5 sm:grid-cols-[120px_minmax(0,1fr)]">
                        <img {...imgOtimizada(post.fichaTecnica.imagem || post.image, "(min-width: 640px) 300px, 100vw", { max: 960 })} alt={post.imageAlt || post.title} loading="lazy" className="w-full rounded border border-edge object-cover" />
                        <div className="min-w-0">
                          <p className="font-mono text-xs uppercase tracking-wider text-arcade">Ficha técnica</p>
                          <p className="mt-2 font-display text-lg font-bold text-paper">{post.fichaTecnica.nome}</p>
                          {post.fichaTecnica.nota != null && post.fichaTecnica.nota !== "" ? (
                            <p className="mt-1 font-mono text-2xl font-bold text-arcade">{Number(post.fichaTecnica.nota).toFixed(1)}<span className="text-sm text-dim">/10</span> <span className="text-sm text-paper">{post.fichaTecnica.conceito}</span></p>
                          ) : post.fichaTecnica.conceito ? (
                            <p className="mt-1 font-mono text-xs uppercase tracking-wider text-paper">{post.fichaTecnica.conceito}</p>
                          ) : null}
                          <dl className="mt-3 grid gap-x-3 gap-y-1 text-sm sm:grid-cols-[100px_1fr]">
                            <dt className="text-dim">Lançamento</dt><dd>{post.fichaTecnica.lancamento}</dd>
                            <dt className="text-dim">Plataformas</dt><dd>{post.fichaTecnica.plataformas}</dd>
                            <dt className="text-dim">Desenvolvedora</dt><dd>{post.fichaTecnica.desenvolvedora}</dd>
                            <dt className="text-dim">Distribuidora</dt><dd>{post.fichaTecnica.distribuidora}</dd>
                          </dl>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }
              if (paragraph.startsWith("lista:") || paragraph.startsWith("destaque:")) {
                const grande = paragraph.startsWith("destaque:");
                const [titulo, itens = ""] = paragraph.slice(paragraph.indexOf(":") + 1).split("|").map((s) => s.trim());
                return (
                  <div key={i} className={grande ? "rounded-lg border-2 border-arcade bg-surface p-5 border-arcade" : "rounded-lg border border-edge bg-surface p-4"}>
                    <h3 className={grande ? "font-display text-2xl font-bold text-arcade" : "font-display text-lg font-bold text-arcade"}>{titulo}</h3>
                    <ul className={grande ? "mt-3 space-y-2 text-lg" : "mt-2 space-y-1 text-base"}>
                      {itens.split(";").map((x) => x.trim()).filter(Boolean).map((item, j) => (
                        <li key={j} className="flex gap-2"><span className="font-mono font-bold text-arcade" aria-hidden="true">›</span><span>{item}</span></li>
                      ))}
                    </ul>
                  </div>
                );
              }
              if (paragraph.startsWith("## ")) return <h2 key={i} className="font-display text-xl text-arcade pt-3">{paragraph.slice(3)}</h2>;
              if (paragraph.startsWith("img:")) {
                const [url, credito] = paragraph.slice(4).split("|").map((s) => s.trim());
                if (!url || (!url.startsWith("http") && !url.startsWith("/"))) return null;
                return <figure key={i}><img {...imgOtimizada(url, "(min-width: 1024px) 760px, 100vw")} alt={altDaLegenda(credito, post.title)} loading="lazy" decoding="async" className="w-full border border-edge" />{credito && <figcaption className="mt-1 font-mono text-[10px] uppercase tracking-widest text-dim">📷 {credito}</figcaption>}</figure>;
              }
              if (paragraph.startsWith("gallery:")) {
                const items = paragraph
                  .slice(8)
                  .split(";;")
                  .map((item) => {
                    const [url, credito, alt] = item.split("|").map((s) => s.trim());
                    return { url, credito, alt };
                  })
                  .filter((item) => item.url && (item.url.startsWith("http") || item.url.startsWith("/")));
                return <ArticleGallery key={i} items={items} />;
              }
              if (paragraph.startsWith("embed:")) {
                const src = paragraph.slice(6).trim();
                if (src.startsWith("https://www.rockstargames.com/VI/music/embed/")) {
                  return <div key={i} className="w-full"><iframe className="h-[220px] w-full border border-edge" src={src} title="Prévia da estação de rádio de GTA VI" loading="lazy" allow="autoplay; encrypted-media" /></div>;
                }
                if (!src || !src.startsWith("https://www.cbsnews.com/")) return null;
                return <div key={i} className="aspect-video"><iframe className="h-full w-full border border-edge" src={src} title="Vídeo da CBS News" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen /></div>;
              }
              if (paragraph.startsWith("video:")) {
                const id = youTubeId(paragraph.slice(6).trim());
                if (!id) return null;
                return <div key={i} className="aspect-video"><iframe className="h-full w-full border border-edge" src={`https://www.youtube.com/embed/${id}`} title="Vídeo do YouTube" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /></div>;
              }
              if (paragraph.startsWith("link:")) {
                const [texto, url] = paragraph.slice(5).split("|").map((s) => s.trim());
                if (!url || !url.startsWith("http")) return null;
                return <p key={i}><a href={url} className="text-arcade underline" target="_blank" rel="noopener noreferrer">{texto || url}</a></p>;
              }
              if (paragraph.startsWith("instagram:")) {
                const [igUrl, igCapa, igLegenda] = paragraph.slice(10).split("|").map((x) => x.trim());
                const m = (igUrl || "").match(/instagram\.com\/(reel|p|tv)\/([A-Za-z0-9_-]+)/);
                if (!m) return null;
                const linkIg = `https://www.instagram.com/${m[1]}/${m[2]}/`;
                // Com imagem: cartão 16:9 clicável (o player do Instagram força formato vertical
                // e deixa vídeos horizontais minúsculos). Sem imagem: player oficial do Instagram.
                if (igCapa && igCapa.startsWith("/")) {
                  return (
                    <figure key={i}>
                      <a href={linkIg} target="_blank" rel="noopener noreferrer" className="group relative block aspect-video overflow-hidden border border-edge bg-black">
                        <img {...imgOtimizada(igCapa, "(min-width: 1024px) 760px, 100vw")} alt={altDaLegenda(igLegenda, post.title)} loading="lazy" decoding="async" className="h-full w-full object-cover opacity-90 transition duration-300 group-hover:scale-[1.02] group-hover:opacity-100" />
                        <span className="absolute inset-0 flex items-center justify-center">
                          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/70 ring-2 ring-white/80 transition group-hover:scale-110" aria-hidden="true">
                            <svg viewBox="0 0 24 24" className="ml-1 h-7 w-7 fill-white"><path d="M8 5v14l11-7z" /></svg>
                          </span>
                        </span>
                        <span className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent px-4 pb-3 pt-8 font-mono text-xs uppercase tracking-widest text-paper">
                          ▶ Assistir no Instagram
                        </span>
                      </a>
                      {igLegenda && <figcaption className="mt-1 font-mono text-[10px] uppercase tracking-widest text-dim">🎬 {igLegenda}</figcaption>}
                    </figure>
                  );
                }
                return (
                  <div key={i} className="flex justify-center">
                    <iframe
                      src={`https://www.instagram.com/${m[1]}/${m[2]}/embed/captioned/`}
                      title="Publicação do Instagram"
                      loading="lazy"
                      scrolling="no"
                      allowFullScreen
                      className="h-[640px] w-full max-w-[420px] rounded-lg border border-edge bg-white"
                    />
                  </div>
                );
              }
              if (paragraph.startsWith("reddit:")) {
                const rid = redditId(paragraph.slice(7).trim());
                if (!rid) return null;
                return <RedditEmbed key={i} postId={rid} />;
              }
              if (paragraph.startsWith("tweet:")) {
                const tid = tweetId(paragraph.slice(6).trim());
                if (!tid) return null;
                return <TweetEmbed key={i} tweetId={tid} />;
              }
              if (paragraph.startsWith("mp4:")) {
                const [src, legenda] = paragraph.slice(4).split("|").map((s) => s.trim());
                if (!src) return null;
                return <figure key={i} className="my-6"><video src={src} controls playsInline preload="metadata" className="w-full rounded-lg border border-edge bg-black">Seu navegador não suporta a reprodução de vídeo.</video>{legenda && <figcaption className="mt-2 font-mono text-xs uppercase tracking-widest text-dim">{legenda}</figcaption>}</figure>;
              }
              return <p key={i}>{paragraph}</p>;
            })}
          </div>

          {(!post.author || post.author === "Bruno Vazquez") && (
          <section className="mt-10 border border-edge bg-surface p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-arcade">Sobre o autor</p>
            <p className="mt-2 font-display text-lg uppercase">Bruno Vazquez</p>
            <p className="mt-2 text-sm leading-relaxed text-dim">
              Jornalista formado em 2008 e editor do Acerto Games, com 18 anos de experiência profissional.
              A cobertura combina apuração jornalística, experiência de jogador e análise da indústria.
            </p>
            <Link href="/autor/bruno-vazquez" className="mt-3 inline-block text-sm text-arcade underline">Ver perfil e matérias →</Link>
          </section>
          )}

          {comentariosAtivos(post.slug) && <Comentarios slug={post.slug} />}

          <NewsletterBox origem="materia" />

          <GrupoWhatsApp />

          <ShareButtons slug={post.slug} titulo={post.title} />
          <QRCode url={urlCompleta} />
        </article>

        {materiasLaterais.length > 0 && (
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <div className="mb-5 flex items-center gap-3 border-b border-edge pb-3">
                <span className="h-7 w-1 bg-arcade" />
                <h2 className="font-display text-lg uppercase">Mais recentes</h2>
              </div>

              <div className="divide-y divide-edge">
                {materiasLaterais.map((p) => (
                  <Link key={p.slug} href={`/noticia/${p.slug}`} className="group flex gap-3 py-4 first:pt-0">
                    <Cover colors={p.cover} image={p.image} position={p.imagePos} fit="cover" sizes="112px" className="aspect-video w-28 shrink-0 overflow-hidden" />
                    <div className="min-w-0">
                      <p className="line-clamp-3 font-display text-sm leading-snug transition-colors group-hover:text-arcade">{p.title}</p>
                      <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-dim">{p.date}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        )}
      </div>

      {leiaTambem.length > 0 && (
        <section className="mt-12 border-t border-edge pt-8">
          <h2 className="mb-4 font-display text-lg uppercase"><span className="text-arcade">▸</span> Leia também</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {leiaTambem.map((p) => <NewsCard key={p.slug} post={p} />)}
          </div>
        </section>
      )}
    </main>
  );
}
