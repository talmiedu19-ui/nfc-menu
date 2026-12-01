"use client";

import { useEffect, useRef, useState } from "react";
import { trackView } from "@/lib/track-client";

interface Props {
  slug: string;
  categories: { id: string; name: string }[];
}

/** ניווט קטגוריות דביק בראש המסך, מסמן את הקטגוריה הנראית כרגע. */
export function CategoryNav({ slug, categories }: Props) {
  const [activeId, setActiveId] = useState(categories[0]?.id ?? "");
  const navRef = useRef<HTMLElement>(null);
  const lockRef = useRef(false);

  useEffect(() => {
    const sections = categories
      .map((c) => document.getElementById(`cat-${c.id}`))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (lockRef.current) return;
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          setActiveId(visible[0].target.id.replace("cat-", ""));
        }
      },
      { rootMargin: "-20% 0px -65% 0px", threshold: 0 },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [categories]);

  // שומר שהכפתור הפעיל יהיה גלוי בתוך הפס הנגלל
  useEffect(() => {
    const btn = navRef.current?.querySelector<HTMLElement>(
      `[data-id="${activeId}"]`,
    );
    btn?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [activeId]);

  function jumpTo(id: string) {
    const el = document.getElementById(`cat-${id}`);
    if (!el) return;
    setActiveId(id);
    trackView(slug, id);
    lockRef.current = true;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => {
      lockRef.current = false;
    }, 700);
  }

  if (categories.length === 0) return null;

  return (
    <nav ref={navRef} className="category-nav" aria-label="קטגוריות התפריט">
      <ul>
        {categories.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              data-id={c.id}
              className={c.id === activeId ? "is-active" : undefined}
              aria-current={c.id === activeId ? "true" : undefined}
              onClick={() => jumpTo(c.id)}
            >
              {c.name}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
