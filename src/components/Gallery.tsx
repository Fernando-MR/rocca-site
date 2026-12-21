import { T } from "@/site";

const base = import.meta.env.BASE_URL;

export function Gallery() {
  const g = T.gallery;
  return (
    <section id="trabalhos" className="bg-marinho text-white">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <p className="eyebrow">{g.eyebrow}</p>
        <h2 className="mt-2 text-3xl font-bold md:text-4xl">{g.title}</h2>
        <p className="mt-3 max-w-2xl text-white/75">{g.intro}</p>

        <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          {g.items.map((it) => (
            <li key={it.file} className="group overflow-hidden rounded-2xl border border-white/10 bg-marinho-2">
              <img
                src={`${base}fotos/${it.file}.webp`}
                alt={it.caption}
                width={900}
                height={900}
                loading="lazy"
                decoding="async"
                className="aspect-square w-full object-cover transition duration-300 group-hover:scale-105"
              />
              <p className="px-3 py-2 text-xs text-white/80 md:text-sm">{it.caption}</p>
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-col items-center gap-5 rounded-3xl border border-laranja/40 bg-marinho-2 p-6 text-center sm:flex-row sm:text-left">
          <img
            src={`${base}fernando-redondo.webp`}
            alt={T.owner}
            width={112}
            height={112}
            loading="lazy"
            className="size-28 shrink-0 rounded-full border-2 border-laranja object-cover"
          />
          <div>
            <h3 className="text-xl font-bold">{g.aboutTitle}</h3>
            <p className="mt-2 max-w-2xl text-white/80">{g.about}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
